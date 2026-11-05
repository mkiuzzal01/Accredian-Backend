const mysql = require("mysql2/promise");
const { loadEnv } = require("./env");

/**
 * Create a MySQL connection pool using normalized database settings.
 * @param {ReturnType<typeof loadEnv>["db"]} [dbConfig]
 */
function createDbPool(dbConfig = loadEnv().db) {
  return mysql.createPool({
    host: dbConfig.host,
    user: dbConfig.user,
    password: dbConfig.password,
    database: dbConfig.database,
    port: dbConfig.port,
    waitForConnections: true,
    connectionLimit: dbConfig.connectionLimit || 10,
    queueLimit: 0,
  });
}

/**
 * Verify MySQL connectivity at startup without exiting the server on transient failure.
 * @param {import("mysql2/promise").Pool} pool
 */
async function testDatabaseConnection(pool) {
  try {
    const connection = await pool.getConnection();
    console.log("Connected to the MySQL database.");
    connection.release();
    return true;
  } catch (err) {
    console.error("Error connecting to the database:", err.message);
    return false;
  }
}

/**
 * Gracefully close all pooled MySQL connections.
 * @param {import("mysql2/promise").Pool} pool
 */
async function closeDbPool(pool) {
  if (pool && typeof pool.end === "function") {
    await pool.end();
  }
}

const pool = createDbPool();

module.exports = {
  pool,
  createDbPool,
  testDatabaseConnection,
  closeDbPool,
};
