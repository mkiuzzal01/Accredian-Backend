const express = require("express");

const noopMiddleware = (req, res, next) => next();

/**
 * Build Express router for referral endpoints.
 * @param {{ controller: ReturnType<typeof import("../controllers/referralController").createReferralController>, writeRateLimiter?: import("express").RequestHandler }} deps
 */
function createReferralRouter({ controller, writeRateLimiter = noopMiddleware }) {
  const router = express.Router();

  router.post("/", writeRateLimiter, controller.createReferral);
  router.get("/", controller.listReferrals);
  router.get("/stats", controller.getReferralStats);
  router.get("/:id", controller.getReferralById);
  router.patch("/:id", writeRateLimiter, controller.updateReferral);
  router.delete("/:id", writeRateLimiter, controller.deleteReferral);

  return router;
}

module.exports = { createReferralRouter };
