const express = require("express");
const cors = require("cors");
const { createReferralRepository } = require("./repositories/referralRepository");
const { createReferralController } = require("./controllers/referralController");
const { createReferralRouter } = require("./routes/referralRoutes");
const { createHealthRouter } = require("./routes/healthRoutes");
const { notFoundHandler, errorHandler } = require("./middleware/errorHandler");

/**
 * Create a configured Express application without binding a network port.
 * @param {{ pool: import("mysql2/promise").Pool }} deps
 */
function createApp({ pool }) {
  const app = express();

  app.use(cors());
  app.use(express.json());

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
