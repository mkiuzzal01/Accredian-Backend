require("dotenv").config();
const { loadEnv } = require("./src/config/env");
const { pool, testDatabaseConnection } = require("./src/config/db");
const { createApp } = require("./src/app");

const env = loadEnv();
const app = createApp({ pool });

if (require.main === module) {
  testDatabaseConnection(pool);

  app.listen(env.port, () => {
    console.log(`Server is running on port ${env.port}`);
  });
}

module.exports = pool;
