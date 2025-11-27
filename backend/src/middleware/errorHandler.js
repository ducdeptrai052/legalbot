function errorHandler(err, req, res, next) {
  // Basic centralized error handler to avoid leaking stack traces to clients
  const status = err.status || 500;
  const message = err.message || "Internal server error";
  // eslint-disable-next-line no-console
  console.error("Request failed", { path: req.path, error: message, stack: err.stack });
  res.status(status).json({ error: message });
}

module.exports = errorHandler;
