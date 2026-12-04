import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { HttpError } from "../utils/http-error.js";

export const COOKIE_NAME = "staff_session";
const ISSUER = "entrain-academy-api";
const AUDIENCE = "entrain-academy-staff";
const MAX_AGE_MS = 8 * 60 * 60 * 1000;
const DUMMY_HASH = bcrypt.hashSync("not-a-real-staff-password", 12);

export function assertJwtConfigured() {
  if (env.jwtSecret.length < 32) throw new HttpError(503, "AUTH_UNAVAILABLE", "Staff authentication is not configured");
}

export function signStaffToken(user) {
  assertJwtConfigured();
  return jwt.sign({ ver: user.tokenVersion }, env.jwtSecret, { algorithm: "HS256", subject: String(user._id), issuer: ISSUER, audience: AUDIENCE, expiresIn: "8h" });
}

export function verifyStaffToken(token) {
  assertJwtConfigured();
  return jwt.verify(token, env.jwtSecret, { algorithms: ["HS256"], issuer: ISSUER, audience: AUDIENCE });
}

export function setSessionCookie(res, user) {
  res.cookie(COOKIE_NAME, signStaffToken(user), { httpOnly: true, secure: env.nodeEnv === "production", sameSite: "lax", path: "/", maxAge: MAX_AGE_MS });
}

export function clearSessionCookie(res) {
  res.clearCookie(COOKIE_NAME, { httpOnly: true, secure: env.nodeEnv === "production", sameSite: "lax", path: "/" });
}

export async function hashPassword(password) { return bcrypt.hash(password, 12); }
export async function passwordMatches(password, hash) { return bcrypt.compare(password, hash || DUMMY_HASH); }

export function publicUser(user) {
  const roles = user.roles.filter((role) => role && role.key);
  return {
    id: String(user._id), fullName: user.fullName, email: user.email,
    roles: roles.map((role) => ({ id: String(role._id), key: role.key, name: role.name })),
    permissions: [...new Set(roles.flatMap((role) => role.permissions))],
    mustChangePassword: user.mustChangePassword,
  };
}
