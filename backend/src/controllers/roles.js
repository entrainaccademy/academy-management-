import mongoose from "mongoose";
import { Role, AuditLog } from "../models/identity.js";
import { HttpError } from "../utils/http-error.js";

function publicRole(role) { return { id: String(role._id), key: role.key, name: role.name, permissions: role.permissions, configurable: role.configurable }; }

export async function listRoles(req, res) {
  const roles = await Role.find().sort({ name: 1 });
  res.json({ data: { items: roles.map(publicRole) }, error: null });
}

export async function createRole(req, res) {
  const { key, name, permissions } = req.validatedBody;
  if (key === "super_admin") throw new HttpError(400, "VALIDATION_ERROR", "Reserved role key");
  const session = await mongoose.startSession();
  let role;
  try {
    await session.withTransaction(async () => {
      [role] = await Role.create([{ key, name, permissions: [...new Set(permissions)] }], { session });
      await AuditLog.create([{ actor: req.staffUser._id, action: "role.created", entityType: "Role", entityId: role._id }], { session });
    });
  } finally { await session.endSession(); }
  res.status(201).json({ data: { role: publicRole(role) }, error: null });
}

export async function updateRole(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(400, "VALIDATION_ERROR", "Invalid role ID");
  const session = await mongoose.startSession();
  let updated;
  try {
    await session.withTransaction(async () => {
      const role = await Role.findById(req.params.id).session(session);
      if (!role) throw new HttpError(404, "NOT_FOUND", "Role not found");
      if (!role.configurable || role.key === "super_admin") throw new HttpError(403, "FORBIDDEN", "This role cannot be modified");
      if (req.validatedBody.name !== undefined) role.name = req.validatedBody.name;
      if (req.validatedBody.permissions !== undefined) role.permissions = [...new Set(req.validatedBody.permissions)];
      await role.save({ session });
      await AuditLog.create([{ actor: req.staffUser._id, action: "role.updated", entityType: "Role", entityId: role._id, summary: Object.keys(req.validatedBody).join(",") }], { session });
      updated = role;
    });
  } finally { await session.endSession(); }
  res.json({ data: { role: publicRole(updated) }, error: null });
}
