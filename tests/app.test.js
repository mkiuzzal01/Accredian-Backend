const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const { createApp } = require("../src/app");

function createMockPool({ failHealth = false } = {}) {
  let nextId = 1;
  const rows = [];

  return {
    rows,
    async query(sql, params = []) {
      const normalized = sql.trim().toUpperCase();

      if (normalized === "SELECT 1 AS OK") {
        if (failHealth) {
          throw new Error("Connection refused");
        }
        return [[{ ok: 1 }]];
      }

      if (normalized.startsWith("INSERT INTO REFER_INFO")) {
        const [Name, Email, refereeName, refereeEmail] = params;
        const id = nextId++;
        rows.push({ id, Name, Email, refereeName, refereeEmail });
        return [{ insertId: id }];
      }

      if (normalized.includes("AS TOTALREFERRALS")) {
        const uniqueReferrers = new Set(rows.map((r) => r.Email.toLowerCase())).size;
        const uniqueReferees = new Set(rows.map((r) => r.refereeEmail.toLowerCase())).size;
        return [[{
          totalReferrals: rows.length,
          uniqueReferrers,
          uniqueReferees,
        }]];
      }

      if (normalized.startsWith("SELECT ID FROM REFER_INFO WHERE LOWER(EMAIL)")) {
        const [email, refereeEmail, excludeId] = params;
        const match = rows.find(
          (r) =>
            r.Email.toLowerCase() === email &&
            r.refereeEmail.toLowerCase() === refereeEmail &&
            (excludeId === undefined || r.id !== excludeId)
        );
        return [match ? [{ id: match.id }] : []];
      }

      if (normalized.startsWith("SELECT * FROM REFER_INFO WHERE ID = ?")) {
        const match = rows.find((r) => r.id === params[0]);
        return [match ? [match] : []];
      }

      if (normalized.startsWith("SELECT COUNT(*) AS TOTAL FROM REFER_INFO")) {
        const hasWhere = normalized.includes("WHERE");
        const filtered = hasWhere
          ? rows.filter((r) => {
              const needle = String(params[0]).replace(/%/g, "").toLowerCase();
              return [r.Name, r.Email, r.refereeName, r.refereeEmail].some((v) =>
                v.toLowerCase().includes(needle)
              );
            })
          : rows;
        return [[{ total: filtered.length }]];
      }

      if (normalized.startsWith("SELECT * FROM REFER_INFO")) {
        const hasWhere = normalized.includes("WHERE");
        let result = hasWhere
          ? rows.filter((r) => {
              const needle = String(params[0]).replace(/%/g, "").toLowerCase();
              return [r.Name, r.Email, r.refereeName, r.refereeEmail].some((v) =>
                v.toLowerCase().includes(needle)
              );
            })
          : [...rows];

        if (normalized.includes("ORDER BY ID DESC LIMIT ? OFFSET ?")) {
          const limit = params[params.length - 2];
          const offset = params[params.length - 1];
          result = [...result].sort((a, b) => b.id - a.id).slice(offset, offset + limit);
        }
        return [result];
      }

      if (normalized.startsWith("UPDATE REFER_INFO SET")) {
        const id = params[params.length - 1];
        const target = rows.find((r) => r.id === id);
        if (!target) {
          return [{ affectedRows: 0 }];
        }
        const setPart = sql.slice(sql.indexOf("SET ") + 4, sql.indexOf(" WHERE"));
        const cols = setPart.split(",").map((part) => part.trim().split(" = ")[0]);
        cols.forEach((col, index) => {
          target[col] = params[index];
        });
        return [{ affectedRows: 1 }];
      }

      if (normalized.startsWith("DELETE FROM REFER_INFO WHERE ID = ?")) {
        const index = rows.findIndex((r) => r.id === params[0]);
        if (index === -1) {
          return [{ affectedRows: 0 }];
        }
        rows.splice(index, 1);
        return [{ affectedRows: 1 }];
      }

      throw new Error(`Unsupported mock query: ${sql}`);
    },
  };
}

async function withServer(app, fn) {
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  try {
    await fn(baseUrl);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test("referral lifecycle, stats, search pagination, and edge-case guards", async () => {
  const pool = createMockPool();
  const app = createApp({ pool, enableLogging: false, rateLimit: { windowMs: 60_000, maxRequests: 20 } });

  await withServer(app, async (baseUrl) => {
    const rootRes = await fetch(`${baseUrl}/`);
    assert.equal(rootRes.status, 200);
    assert.equal(await rootRes.text(), "Learn and Earn Server is running");
    assert.equal(rootRes.headers.get("x-content-type-options"), "nosniff");

    const healthRes = await fetch(`${baseUrl}/health`);
    assert.equal(healthRes.status, 200);
    const healthBody = await healthRes.json();
    assert.equal(healthBody.status, "ok");
    assert.equal(healthBody.database, "connected");

    const createRes = await fetch(`${baseUrl}/refer_info`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Alice",
        email: "Alice@Example.com",
        refereeName: "Bob",
        refereeEmail: "Bob@Example.com",
      }),
    });
    assert.equal(createRes.status, 201);
    assert.deepEqual(await createRes.json(), { message: "Data inserted successfully", id: 1 });

    // Mixed-case duplicate returns 409
    const dupRes = await fetch(`${baseUrl}/refer_info`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Alice",
        email: "alice@example.com",
        refereeName: "Bob",
        refereeEmail: "BOB@example.com",
      }),
    });
    assert.equal(dupRes.status, 409);

    const secondRes = await fetch(`${baseUrl}/api/referrals`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Charlie",
        email: "charlie@example.com",
        refereeName: "Dana",
        refereeEmail: "dana@example.com",
      }),
    });
    assert.equal(secondRes.status, 201);

    const listRes = await fetch(`${baseUrl}/refer-info`);
    assert.equal(listRes.status, 200);
    const listBody = await listRes.json();
    assert.equal(Array.isArray(listBody), true);
    assert.equal(listBody.length, 2);
    assert.equal(listBody[0].Email, "alice@example.com");

    const pagedRes = await fetch(`${baseUrl}/refer-info?page=1&limit=1&search=dana`);
    assert.equal(pagedRes.status, 200);
    const pagedBody = await pagedRes.json();
    assert.equal(pagedBody.data.length, 1);
    assert.equal(pagedBody.pagination.total, 1);
    assert.equal(pagedBody.pagination.totalPages, 1);

    const statsRes = await fetch(`${baseUrl}/refer-info/stats`);
    assert.equal(statsRes.status, 200);
    assert.deepEqual(await statsRes.json(), {
      totalReferrals: 2,
      uniqueReferrers: 2,
      uniqueReferees: 2,
    });

    const invalidIdRes = await fetch(`${baseUrl}/refer-info/not-a-number`);
    assert.equal(invalidIdRes.status, 400);

    const getRes = await fetch(`${baseUrl}/refer-info/1`);
    assert.equal(getRes.status, 200);
    assert.equal((await getRes.json()).Name, "Alice");

    // Partial update cannot introduce self-referral
    const selfPatchRes = await fetch(`${baseUrl}/refer-info/1`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refereeEmail: "alice@example.com" }),
    });
    assert.equal(selfPatchRes.status, 400);

    // Partial update cannot collide with another existing referral
    const dupPatchRes = await fetch(`${baseUrl}/refer-info/1`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "charlie@example.com", refereeEmail: "dana@example.com" }),
    });
    assert.equal(dupPatchRes.status, 409);

    const patchRes = await fetch(`${baseUrl}/refer-info/1`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refereeName: "Robert" }),
    });
    assert.equal(patchRes.status, 200);
    assert.equal((await patchRes.json()).data.refereeName, "Robert");

    const delRes = await fetch(`${baseUrl}/refer-info/1`, { method: "DELETE" });
    assert.equal(delRes.status, 200);

    const afterDelRes = await fetch(`${baseUrl}/refer-info/1`);
    assert.equal(afterDelRes.status, 404);
  });
});

test("health returns 503 when DB is unreachable and invalid JSON returns 400", async () => {
  const pool = createMockPool({ failHealth: true });
  const app = createApp({ pool, enableLogging: false });

  await withServer(app, async (baseUrl) => {
    const healthRes = await fetch(`${baseUrl}/health`);
    assert.equal(healthRes.status, 503);
    assert.equal((await healthRes.json()).status, "degraded");

    const badJsonRes = await fetch(`${baseUrl}/refer_info`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{bad-json",
    });
    assert.equal(badJsonRes.status, 400);
    assert.deepEqual(await badJsonRes.json(), { error: "Invalid JSON request body" });

    const missingRouteRes = await fetch(`${baseUrl}/unknown-route`);
    assert.equal(missingRouteRes.status, 404);
  });
});
