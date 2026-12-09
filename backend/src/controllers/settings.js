import { Setting } from "../models/operations.js";
import { AuditLog } from "../models/identity.js";

const DEFAULTS = { academyName: "Entrain Academy", address: "", phone: "", email: "", receiptFooter: "This is a computer-generated record of a manually recorded entry." };
const KEY = "academy_profile";

export async function loadAcademyProfile() {
  const record = await Setting.findOne({ scope: "global", key: KEY }).lean();
  return { ...DEFAULTS, ...(record?.value || {}) };
}

export async function getAcademyProfile(_req, res) { res.json({ data: { profile: await loadAcademyProfile() }, error: null }); }

export async function updateAcademyProfile(req, res) {
  const record = await Setting.findOneAndUpdate({ scope: "global", key: KEY }, { $set: { value: req.validatedBody }, $inc: { version: 1 } }, { upsert: true, new: true });
  await AuditLog.create({ actor: req.staffUser._id, action: "settings.updated", entityType: "Setting", entityId: record._id, summary: "Academy profile" });
  res.json({ data: { profile: { ...DEFAULTS, ...record.value } }, error: null });
}
