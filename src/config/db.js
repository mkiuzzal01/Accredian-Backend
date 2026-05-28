const mysql = require("mysql2/promise");

/**
 * Create a MySQL connection pool using environment configuration.
 */
function createDbPool() {
  return mysql.createPool({
    host: process.env.DB_HOST || "localhost",
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "refer_info_db",
    port: Number(process.env.DB_PORT) || 3306,
    waitForConnections: true,
    connectionLimit: 10,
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

const pool = createDbPool();

module.exports = {
  pool,
  createDbPool,
  testDatabaseConnection,
};
