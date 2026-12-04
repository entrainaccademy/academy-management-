import mongoose from "mongoose";
import { objectId, trimmedRequired } from "./shared.js";

const roleSchema = new mongoose.Schema({
  key: { ...trimmedRequired, lowercase: true },
  name: trimmedRequired,
  permissions: [{ type: String, trim: true }],
  configurable: { type: Boolean, default: true },
}, { timestamps: true });
roleSchema.index({ key: 1 }, { unique: true });

const userSchema = new mongoose.Schema({
  fullName: trimmedRequired,
  email: { ...trimmedRequired, lowercase: true },
  passwordHash: { type: String, required: true, select: false },
  roles: [{ type: objectId, ref: "Role" }],
  isActive: { type: Boolean, default: true },
  mustChangePassword: { type: Boolean, default: true },
  tokenVersion: { type: Number, default: 0, min: 0, validate: Number.isSafeInteger },
  lastLoginAt: Date,
}, { timestamps: true });
userSchema.index({ email: 1 }, { unique: true });
userSchema.index({ isActive: 1 });

const auditLogSchema = new mongoose.Schema({
  actor: { type: objectId, ref: "User" },
  action: trimmedRequired,
  entityType: trimmedRequired,
  entityId: { type: objectId, required: true },
  summary: { type: String, trim: true },
  occurredAt: { type: Date, default: Date.now },
}, { timestamps: false });
auditLogSchema.index({ entityType: 1, entityId: 1, occurredAt: -1 });
auditLogSchema.index({ actor: 1, occurredAt: -1 });
auditLogSchema.index({ action: 1, occurredAt: -1 });

export const Role = mongoose.model("Role", roleSchema);
export const User = mongoose.model("User", userSchema);
export const AuditLog = mongoose.model("AuditLog", auditLogSchema);
