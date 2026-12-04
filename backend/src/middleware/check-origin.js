import { env } from "../config/env.js";
import { HttpError } from "../utils/http-error.js";

export function checkOrigin(req, res, next) {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
  if (!req.get("origin") || !env.allowedOrigins.includes(req.get("origin"))) return next(new HttpError(403, "ORIGIN_FORBIDDEN", "Request origin is not allowed"));
  next();
}
