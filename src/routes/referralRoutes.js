const express = require("express");

/**
 * Build Express router for referral endpoints.
 * @param {{ controller: ReturnType<typeof import("../controllers/referralController").createReferralController> }} deps
 */
function createReferralRouter({ controller }) {
  const router = express.Router();

  router.post("/", controller.createReferral);
  router.get("/", controller.listReferrals);

  return router;
}

module.exports = { createReferralRouter };
