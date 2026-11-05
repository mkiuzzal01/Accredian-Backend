require("dotenv").config();
const { loadEnv } = require("./src/config/env");
const { pool, testDatabaseConnection, closeDbPool } = require("./src/config/db");
const { createApp } = require("./src/app");

const env = loadEnv();
const app = createApp({ pool, env });

if (require.main === module) {
  testDatabaseConnection(pool);

  const server = app.listen(env.port, () => {
    console.log(`Server is running on port ${env.port}`);
  });

  let shuttingDown = false;
  const shutdown = async (signal) => {
    if (shuttingDown) {
      return;
    }
    shuttingDown = true;
    console.log(`Received ${signal}, closing server gracefully...`);
    server.close(async () => {
      await closeDbPool(pool);
      process.exit(0);
    });
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

module.exports = pool;
