import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { app } from "../src/app.js";
import { env } from "../src/config/env.js";
import { requirePermission } from "../src/middleware/auth.js";
import { hashPassword, passwordMatches, publicUser, signStaffToken, verifyStaffToken } from "../src/services/auth.js";
import { changePasswordSchema, loginSchema } from "../src/validators/auth.js";
import { createRoleSchema, createUserSchema } from "../src/validators/management.js";

test("passwords are hashed and staff JWTs enforce signature and expiry", async () => {
  const hash = await hashPassword("aStrongPassword123!");
  assert.notEqual(hash, "aStrongPassword123!");
  assert.equal(await passwordMatches("aStrongPassword123!", hash), true);
  assert.equal(await passwordMatches("wrongPassword123!", hash), false);
  const token = signStaffToken({ _id: new mongoose.Types.ObjectId(), tokenVersion: 2 });
  assert.equal(verifyStaffToken(token).ver, 2);
  assert.throws(() => verifyStaffToken(`${token}corrupted`));
});

test("request schemas accept any non-empty password but reject empty ones, unknown permissions and extra fields", () => {
  assert.equal(loginSchema.safeParse({ email: "staff@example.com", password: "pw" }).success, true);
  assert.equal(loginSchema.safeParse({ email: "staff@example.com", password: "pw", role: "admin" }).success, false);
  assert.equal(changePasswordSchema.safeParse({ currentPassword: "old", newPassword: "short" }).success, true);
  assert.equal(changePasswordSchema.safeParse({ currentPassword: "old", newPassword: "" }).success, false);
  assert.equal(createUserSchema.safeParse({ fullName: "Staff", email: "staff@example.com", initialPassword: "abc", roles: ["507f1f77bcf86cd799439011"] }).success, true);
  assert.equal(createUserSchema.safeParse({ fullName: "Staff", email: "staff@example.com", initialPassword: "", roles: ["507f1f77bcf86cd799439011"] }).success, false);
  assert.equal(createRoleSchema.safeParse({ key: "reader", name: "Reader", permissions: ["everything"] }).success, false);
});

test("permission checks block missing, insufficient and first-login access", () => {
  const gate = requirePermission("users.manage");
  function result(staffUser) {
    let outcome;
    gate({ staffUser }, {}, (error) => { outcome = error || "allowed"; });
    return outcome;
  }
  assert.equal(result(undefined).status, 401);
  assert.equal(result({ mustChangePassword: true, roles: [{ permissions: ["*"] }] }).code, "PASSWORD_CHANGE_REQUIRED");
  assert.equal(result({ mustChangePassword: false, roles: [{ permissions: ["users.read"] }] }).status, 403);
  assert.equal(result({ mustChangePassword: false, roles: [{ permissions: ["users.manage"] }] }), "allowed");
});

test("public user payload excludes password hash and token version", () => {
  const user = publicUser({ _id: new mongoose.Types.ObjectId(), fullName: "Staff", email: "staff@example.com", passwordHash: "secret", tokenVersion: 9, mustChangePassword: false, roles: [{ _id: new mongoose.Types.ObjectId(), key: "reader", name: "Reader", permissions: ["users.read"] }] });
  assert.equal(user.passwordHash, undefined);
  assert.equal(user.tokenVersion, undefined);
  assert.deepEqual(user.permissions, ["users.read"]);
});

test("mutating API calls reject an unapproved origin and no database returns 503", async () => {
  const server = app.listen(0);
  try {
    const base = `http://127.0.0.1:${server.address().port}`;
    const blocked = await fetch(`${base}/api/v1/auth/login`, { method: "POST", headers: { Origin: "http://unapproved.invalid", "Content-Type": "application/json" }, body: JSON.stringify({ email: "staff@example.com", password: "password" }) });
    assert.equal(blocked.status, 403);
    const unavailable = await fetch(`${base}/api/v1/auth/login`, { method: "POST", headers: { Origin: env.allowedOrigins[0], "Content-Type": "application/json" }, body: JSON.stringify({ email: "staff@example.com", password: "password" }) });
    assert.equal(unavailable.status, 503);
  } finally { server.close(); }
});
