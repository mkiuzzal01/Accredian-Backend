const express = require("express");
const asyncHandler = require("../utils/asyncHandler");

/**
 * Build health-check router verifying API uptime and database reachability.
 * @param {{ pool: import("mysql2/promise").Pool }} deps
 */
function createHealthRouter({ pool }) {
  const router = express.Router();

  router.get(
    "/",
    asyncHandler(async (req, res) => {
      try {
        await pool.query("SELECT 1 AS ok");
        return res.json({
          status: "ok",
          database: "connected",
          uptimeSeconds: Math.floor(process.uptime()),
          timestamp: new Date().toISOString(),
        });
      } catch (err) {
        return res.status(503).json({
          status: "degraded",
          database: "disconnected",
          error: err.message,
          uptimeSeconds: Math.floor(process.uptime()),
          timestamp: new Date().toISOString(),
        });
      }
    })
  );

  return router;
}

module.exports = { createHealthRouter };
