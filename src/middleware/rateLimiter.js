/**
 * Create an in-memory sliding-window rate limiter middleware.
 * @param {{ windowMs?: number, maxRequests?: number, now?: () => number }} [options]
 */
function createRateLimiter({ windowMs = 60_000, maxRequests = 30, now = () => Date.now() } = {}) {
  const hitsByClient = new Map();

  return (req, res, next) => {
    const clientKey = req.ip || req.socket?.remoteAddress || "unknown";
    const currentTime = now();
    const windowStart = currentTime - windowMs;

    const existing = hitsByClient.get(clientKey) || [];
    const activeHits = existing.filter((timestamp) => timestamp > windowStart);

    if (activeHits.length >= maxRequests) {
      const oldestActive = activeHits[0];
      const retryAfterSeconds = Math.max(1, Math.ceil((oldestActive + windowMs - currentTime) / 1000));
      res.setHeader("Retry-After", String(retryAfterSeconds));
      res.setHeader("X-RateLimit-Limit", String(maxRequests));
      res.setHeader("X-RateLimit-Remaining", "0");
      hitsByClient.set(clientKey, activeHits);
      return res.status(429).json({
        error: "Too many requests, please try again later",
      });
    }

    activeHits.push(currentTime);
    hitsByClient.set(clientKey, activeHits);

    // Prune stale client entries periodically to bound memory growth
    if (hitsByClient.size > 1000) {
      for (const [key, timestamps] of hitsByClient.entries()) {
        if (timestamps.every((ts) => ts <= windowStart)) {
          hitsByClient.delete(key);
        }
      }
    }

    res.setHeader("X-RateLimit-Limit", String(maxRequests));
    res.setHeader("X-RateLimit-Remaining", String(Math.max(0, maxRequests - activeHits.length)));
    return next();
  };
}

module.exports = { createRateLimiter };
