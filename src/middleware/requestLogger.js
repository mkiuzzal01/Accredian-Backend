/**
 * Log completed HTTP requests with status code and latency in milliseconds.
 * @param {{ logger?: Pick<Console, "log"> }} [options]
 */
function createRequestLogger({ logger = console } = {}) {
  return (req, res, next) => {
    const startedAt = process.hrtime.bigint();
    res.on("finish", () => {
      const elapsedMs = Number(process.hrtime.bigint() - startedAt) / 1e6;
      logger.log(`${req.method} ${req.originalUrl} ${res.statusCode} ${elapsedMs.toFixed(1)}ms`);
    });
    next();
  };
}

module.exports = { createRequestLogger };
