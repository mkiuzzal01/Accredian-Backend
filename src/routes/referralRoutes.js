const express = require("express");

/**
 * Build Express router for referral endpoints.
 * @param {{ controller: ReturnType<typeof import("../controllers/referralController").createReferralController> }} deps
 */
function createReferralRouter({ controller }) {
  const router = express.Router();

  router.post("/", controller.createReferral);
  router.get("/", controller.listReferrals);
  router.get("/stats", controller.getReferralStats);
  router.get("/:id", controller.getReferralById);
  router.patch("/:id", controller.updateReferral);
  router.delete("/:id", controller.deleteReferral);

  return router;
}

module.exports = { createReferralRouter };
