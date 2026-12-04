import { databaseStatus } from "../config/database.js";
import { HttpError } from "../utils/http-error.js";

export function requireDatabase(req, res, next) {
  if (databaseStatus() !== "connected") return next(new HttpError(503, "DATABASE_UNAVAILABLE", "Database unavailable"));
  next();
}
