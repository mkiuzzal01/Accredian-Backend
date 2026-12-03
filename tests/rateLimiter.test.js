const test = require("node:test");
const assert = require("node:assert/strict");
const { createRateLimiter } = require("../src/middleware/rateLimiter");

function createMockRes() {
  return {
    statusCode: 200,
    headers: {},
    body: null,
    setHeader(name, value) {
      this.headers[name] = value;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

test("createRateLimiter allows requests within limit and blocks excess requests until window expires", () => {
  let currentTime = 1_000;
  const limiter = createRateLimiter({
    windowMs: 10_000,
    maxRequests: 2,
    now: () => currentTime,
  });

  const req = { ip: "127.0.0.1" };
  let nextCount = 0;

  const res1 = createMockRes();
  limiter(req, res1, () => {
    nextCount += 1;
  });
  assert.equal(nextCount, 1);
  assert.equal(res1.headers["X-RateLimit-Remaining"], "1");

  const res2 = createMockRes();
  limiter(req, res2, () => {
    nextCount += 1;
  });
  assert.equal(nextCount, 2);
  assert.equal(res2.headers["X-RateLimit-Remaining"], "0");

  const res3 = createMockRes();
  limiter(req, res3, () => {
    nextCount += 1;
  });
  assert.equal(nextCount, 2);
  assert.equal(res3.statusCode, 429);
  assert.equal(res3.headers["Retry-After"], "10");

  // Advance clock past sliding window
  currentTime += 10_001;
  const res4 = createMockRes();
  limiter(req, res4, () => {
    nextCount += 1;
  });
  assert.equal(nextCount, 3);
  assert.equal(res4.headers["X-RateLimit-Remaining"], "1");
});
