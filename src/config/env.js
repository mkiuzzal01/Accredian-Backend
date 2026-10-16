/**
 * Parse a positive integer from an environment variable with a default fallback.
 * @param {string | undefined} raw
 * @param {number} fallback
 * @returns {number}
 */
function parsePositiveInt(raw, fallback) {
  if (raw === undefined || raw === null || raw === "") {
    return fallback;
  }
  const parsed = Number.parseInt(String(raw), 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

/**
 * Load normalized runtime configuration from environment variables.
 * @param {NodeJS.ProcessEnv} [source]
 */
function loadEnv(source = process.env) {
  return {
    nodeEnv: source.NODE_ENV || "development",
    port: parsePositiveInt(source.PORT, 5000),
    db: {
      host: source.DB_HOST || "localhost",
      port: parsePositiveInt(source.DB_PORT, 3306),
      user: source.DB_USER || "root",
      password: source.DB_PASSWORD || "",
      database: source.DB_NAME || "refer_info_db",
      connectionLimit: parsePositiveInt(source.DB_CONNECTION_LIMIT, 10),
    },
    rateLimit: {
      windowMs: parsePositiveInt(source.RATE_LIMIT_WINDOW_MS, 60_000),
      maxRequests: parsePositiveInt(source.RATE_LIMIT_MAX_REQUESTS, 30),
    },
  };
}

module.exports = {
  loadEnv,
  parsePositiveInt,
};
