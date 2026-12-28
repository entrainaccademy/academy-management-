import mongoose from "mongoose";
import { randomBytes } from "node:crypto";
import { User, Role, AuditLog } from "../models/identity.js";
import { hashPassword, publicUser } from "../services/auth.js";
import { HttpError } from "../utils/http-error.js";

async function approvedRoles(ids, session) {
  const uniqueIds = [...new Set(ids)];
  const roles = await Role.find({ _id: { $in: uniqueIds }, key: { $ne: "super_admin" } }).session(session);
  if (roles.length !== uniqueIds.length) throw new HttpError(400, "VALIDATION_ERROR", "Invalid role selection");
  return uniqueIds;
}

export async function listUsers(req, res) {
  const page = Number(req.query.page || 1);
  const limit = Number(req.query.limit || 25);
  if (!Number.isInteger(page) || page < 1 || !Number.isInteger(limit) || limit < 1 || limit > 100) throw new HttpError(400, "VALIDATION_ERROR", "Invalid pagination");
  const [users, total] = await Promise.all([
    User.find().sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).populate("roles", "key name permissions"),
    User.countDocuments(),
  ]);
  res.json({ data: { items: users.map((user) => ({ ...publicUser(user), isActive: user.isActive, createdAt: user.createdAt })), page, limit, total }, error: null });
}

export async function listStaffDirectory(req, res) {
  const users = await User.find({ isActive: true }).select("fullName").sort({ fullName: 1 }).lean();
  res.json({ data: { items: users.map((user) => ({ id: String(user._id), fullName: user.fullName })) }, error: null });
}

export async function createUser(req, res) {
  const { fullName, email, initialPassword, roles: roleIds } = req.validatedBody;
  const passwordHash = await hashPassword(initialPassword);
  const session = await mongoose.startSession();
  let created;
  try {
    await session.withTransaction(async () => {
      const roles = await approvedRoles(roleIds, session);
      [created] = await User.create([{ fullName, email, passwordHash, roles, mustChangePassword: true }], { session });
      await AuditLog.create([{ actor: req.staffUser._id, action: "staff.created", entityType: "User", entityId: created._id }], { session });
    });
  } finally { await session.endSession(); }
  await created.populate("roles", "key name permissions");
  res.status(201).json({ data: { user: publicUser(created) }, error: null });
}

export async function updateUser(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(400, "VALIDATION_ERROR", "Invalid user ID");
  const session = await mongoose.startSession();
  let updated;
  try {
    await session.withTransaction(async () => {
      const user = await User.findById(req.params.id).populate("roles", "key name permissions").session(session);
      if (!user) throw new HttpError(404, "NOT_FOUND", "User not found");
      if (user.roles.some((role) => role?.key === "super_admin")) throw new HttpError(403, "FORBIDDEN", "Super Admin account cannot be modified here");
      if (req.validatedBody.fullName !== undefined) user.fullName = req.validatedBody.fullName;
      if (req.validatedBody.isActive !== undefined) user.isActive = req.validatedBody.isActive;
      if (req.validatedBody.roles !== undefined) user.roles = await approvedRoles(req.validatedBody.roles, session);
      if (req.validatedBody.isActive !== undefined || req.validatedBody.roles !== undefined) user.tokenVersion += 1;
      await user.save({ session });
      await AuditLog.create([{ actor: req.staffUser._id, action: "staff.updated", entityType: "User", entityId: user._id, summary: Object.keys(req.validatedBody).join(",") }], { session });
      updated = user;
    });
  } finally { await session.endSession(); }
  await updated.populate("roles", "key name permissions");
  res.json({ data: { user: { ...publicUser(updated), isActive: updated.isActive } }, error: null });
}

export async function resetUserPassword(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(400, "VALIDATION_ERROR", "Invalid user ID");
  const temporaryPassword = randomBytes(24).toString("base64url");
  const passwordHash = await hashPassword(temporaryPassword);
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const user = await User.findById(req.params.id).populate("roles", "key").session(session);
      if (!user) throw new HttpError(404, "NOT_FOUND", "User not found");
      if (user.roles.some((role) => role?.key === "super_admin")) throw new HttpError(403, "FORBIDDEN", "Super Admin password cannot be reset here");
      user.passwordHash = passwordHash;
      user.mustChangePassword = true;
      user.tokenVersion += 1;
      await user.save({ session });
      await AuditLog.create([{ actor: req.staffUser._id, action: "staff.password_reset", entityType: "User", entityId: user._id }], { session });
    });
  } finally { await session.endSession(); }
  res.json({ data: { temporaryPassword }, error: null });
}
