const express = require("express");
const cors = require("cors");
const { loadEnv } = require("./config/env");
const { createReferralRepository } = require("./repositories/referralRepository");
const { createReferralController } = require("./controllers/referralController");
const { createReferralRouter } = require("./routes/referralRoutes");
const { createHealthRouter } = require("./routes/healthRoutes");
const { createRequestLogger } = require("./middleware/requestLogger");
const securityHeaders = require("./middleware/securityHeaders");
const { notFoundHandler, errorHandler } = require("./middleware/errorHandler");

/**
 * Create a configured Express application without binding a network port.
 * @param {{ pool: import("mysql2/promise").Pool, env?: ReturnType<typeof loadEnv>, enableLogging?: boolean }} deps
 */
function createApp({ pool, env = loadEnv(), enableLogging = env.nodeEnv !== "test" }) {
  const app = express();
  app.disable("x-powered-by");

  app.use(cors());
  app.use(securityHeaders);
  app.use(express.json());

  if (enableLogging) {
    app.use(createRequestLogger());
  }

  app.get("/", (req, res) => {
    res.send("Learn and Earn Server is running");
  });

  app.use("/health", createHealthRouter({ pool }));

  const referralRepo = createReferralRepository(pool);
  const referralController = createReferralController(referralRepo);
  const referralRouter = createReferralRouter({ controller: referralController });

  app.use(["/refer_info", "/refer-info"], referralRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
