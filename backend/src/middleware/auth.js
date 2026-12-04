import { User } from "../models/identity.js";
import { COOKIE_NAME, verifyStaffToken } from "../services/auth.js";
import { HttpError } from "../utils/http-error.js";

export async function requireAuth(req, res, next) {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) return next(new HttpError(401, "UNAUTHENTICATED", "Sign in required"));
  let claims;
  try { claims = verifyStaffToken(token); }
  catch (error) {
    if (error.status === 503) return next(error);
    return next(new HttpError(401, "UNAUTHENTICATED", "Session expired or invalid"));
  }
  if (typeof claims.sub !== "string" || !Number.isSafeInteger(claims.ver)) return next(new HttpError(401, "UNAUTHENTICATED", "Session invalid"));
  const user = await User.findById(claims.sub).populate("roles", "key name permissions");
  if (!user?.isActive || user.tokenVersion !== claims.ver) return next(new HttpError(401, "UNAUTHENTICATED", "Session expired or invalid"));
  req.staffUser = user;
  next();
}

export function requirePermission(permission) {
  return (req, res, next) => {
    if (!req.staffUser) return next(new HttpError(401, "UNAUTHENTICATED", "Sign in required"));
    if (req.staffUser.mustChangePassword) return next(new HttpError(403, "PASSWORD_CHANGE_REQUIRED", "Change your password first"));
    const allowed = req.staffUser.roles.some((role) => role?.permissions.includes("*") || role?.permissions.includes(permission));
    if (!allowed) return next(new HttpError(403, "FORBIDDEN", "Insufficient permission"));
    next();
  };
}
