export function notFound(req, res) { res.status(404).json({ data: null, error: { code: "NOT_FOUND", message: "Route not found" } }); }

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  if (error instanceof SyntaxError && "body" in error) return res.status(400).json({ data: null, error: { code: "INVALID_JSON", message: "Invalid JSON request body" } });
  if (error.status && error.code) return res.status(error.status).json({ data: null, error: { code: error.code, message: error.message } });
  if (error.code === 11000) return res.status(409).json({ data: null, error: { code: "CONFLICT", message: "A record with this value already exists" } });
  console.error("Request failed:", error.name, error.code || "");
  res.status(500).json({ data: null, error: { code: "INTERNAL_ERROR", message: "Internal server error" } });
}
