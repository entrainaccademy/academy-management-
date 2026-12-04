import { User, AuditLog } from "../models/identity.js";
import { clearSessionCookie, hashPassword, passwordMatches, publicUser, setSessionCookie, assertJwtConfigured } from "../services/auth.js";
import { HttpError } from "../utils/http-error.js";

export async function login(req, res) {
  assertJwtConfigured();
  const { email, password } = req.validatedBody;
  const user = await User.findOne({ email, isActive: true }).select("+passwordHash").populate("roles", "key name permissions");
  const matches = await passwordMatches(password, user?.passwordHash);
  if (!user || !matches) throw new HttpError(401, "INVALID_CREDENTIALS", "Invalid email or password");
  user.lastLoginAt = new Date();
  await user.save();
  await AuditLog.create({ actor: user._id, action: "staff.login", entityType: "User", entityId: user._id });
  setSessionCookie(res, user);
  res.json({ data: { user: publicUser(user) }, error: null });
}

export function me(req, res) { res.json({ data: { user: publicUser(req.staffUser) }, error: null }); }

export async function logout(req, res) {
  await User.updateOne({ _id: req.staffUser._id, tokenVersion: req.staffUser.tokenVersion }, { $inc: { tokenVersion: 1 } });
  await AuditLog.create({ actor: req.staffUser._id, action: "staff.logout", entityType: "User", entityId: req.staffUser._id });
  clearSessionCookie(res);
  res.json({ data: { signedOut: true }, error: null });
}

export async function changePassword(req, res) {
  const { currentPassword, newPassword } = req.validatedBody;
  const user = await User.findById(req.staffUser._id).select("+passwordHash").populate("roles", "key name permissions");
  if (!await passwordMatches(currentPassword, user.passwordHash)) throw new HttpError(401, "INVALID_CREDENTIALS", "Current password is incorrect");
  if (await passwordMatches(newPassword, user.passwordHash)) throw new HttpError(400, "VALIDATION_ERROR", "New password must be different");
  user.passwordHash = await hashPassword(newPassword);
  user.mustChangePassword = false;
  user.tokenVersion += 1;
  await user.save();
  await AuditLog.create({ actor: user._id, action: "staff.password_changed", entityType: "User", entityId: user._id });
  setSessionCookie(res, user);
  res.json({ data: { user: publicUser(user) }, error: null });
}
