const test = require("node:test");
const assert = require("node:assert/strict");
const { loadEnv, parsePositiveInt, parseCorsOrigins } = require("../src/config/env");
const {
  normalizeEmail,
  isValidEmail,
  parsePositiveId,
  validateReferralFields,
  parseListQuery,
} = require("../src/utils/validators");

test("validateReferralFields normalizes emails to lowercase and trims outer whitespace", () => {
  const result = validateReferralFields({
    name: "  Alice Doe  ",
    email: "  Alice@Example.com ",
    refereeName: " Bob Smith ",
    refereeEmail: "BOB@Example.COM",
  });

  assert.equal(result.errors.length, 0);
  assert.deepEqual(result.data, {
    name: "Alice Doe",
    email: "alice@example.com",
    refereeName: "Bob Smith",
    refereeEmail: "bob@example.com",
  });
  assert.equal(normalizeEmail("  Test@Mail.COM "), "test@mail.com");
});

test("validateReferralFields rejects missing, invalid email, and self-referral payloads", () => {
  const missing = validateReferralFields({ name: "Alice" });
  assert.ok(missing.errors.includes("email is required"));
  assert.ok(missing.errors.includes("refereeName is required"));
  assert.ok(missing.errors.includes("refereeEmail is required"));

  const selfRefer = validateReferralFields({
    name: "Alice",
    email: "alice@example.com",
    refereeName: "Alice Again",
    refereeEmail: "ALICE@EXAMPLE.COM",
  });
  assert.ok(selfRefer.errors.includes("Referrer email and referee email cannot be the same"));

  assert.equal(isValidEmail("bad-email"), false);
  assert.equal(isValidEmail("user@domain.co"), true);
});

test("validateReferralFields supports partial updates and rejects empty patch bodies", () => {
  const emptyPatch = validateReferralFields({}, { partial: true });
  assert.equal(emptyPatch.errors.length, 1);

  const validPatch = validateReferralFields({ refereeName: "  Updated Bob  " }, { partial: true });
  assert.equal(validPatch.errors.length, 0);
  assert.deepEqual(validPatch.data, { refereeName: "Updated Bob" });
});

test("parsePositiveId and parseListQuery validate numeric parameters", () => {
  assert.equal(parsePositiveId("42"), 42);
  assert.equal(parsePositiveId("0"), null);
  assert.equal(parsePositiveId("-3"), null);
  assert.equal(parsePositiveId("abc"), null);

  assert.equal(parseListQuery({}).paginated, false);
  assert.deepEqual(parseListQuery({ page: "2", limit: "10", search: "alice" }), {
    paginated: true,
    search: "alice",
    page: 2,
    limit: 10,
    offset: 10,
    error: null,
  });
  assert.ok(parseListQuery({ limit: "500" }).error);
});

test("loadEnv parses numbers and CORS origins with safe fallbacks", () => {
  assert.equal(parsePositiveInt("abc", 5000), 5000);
  assert.deepEqual(parseCorsOrigins("https://a.com, https://b.com"), ["https://a.com", "https://b.com"]);
  assert.equal(parseCorsOrigins("*"), "*");

  const env = loadEnv({ PORT: "8080", DB_PORT: "3307", RATE_LIMIT_MAX_REQUESTS: "15" });
  assert.equal(env.port, 8080);
  assert.equal(env.db.port, 3307);
  assert.equal(env.rateLimit.maxRequests, 15);
});
