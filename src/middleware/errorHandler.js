const ApiError = require("../utils/ApiError");

/**
 * Forward unmatched routes to the centralized error handler.
 */
function notFoundHandler(req, res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

/**
 * Centralized Express error handler returning structured JSON error payloads.
 */
function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  if (err instanceof ApiError) {
    const payload = { error: err.message };
    if (err.details !== undefined) {
      payload.details = err.details;
    }
    return res.status(err.statusCode).json(payload);
  }

  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({ error: "Invalid JSON request body" });
  }

  console.error("Unhandled request error:", err.message);
  return res.status(500).json({ error: "Database query failed" });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
