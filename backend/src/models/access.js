import mongoose from "mongoose";
import { objectId, trimmedRequired } from "./shared.js";

const deviceSchema = new mongoose.Schema({
  deviceId: trimmedRequired,
  name: trimmedRequired,
  credentialHash: { type: String, select: false },
  pairingHash: { type: String, select: false },
  pairingExpiresAt: Date,
  status: { type: String, enum: ["available", "registration_in_progress", "feedback_in_progress", "offline", "disabled"], default: "offline" },
  lastSeenAt: Date,
  revokedAt: Date,
}, { timestamps: true });
deviceSchema.index({ deviceId: 1 }, { unique: true });
deviceSchema.index({ status: 1, lastSeenAt: -1 });

const sessionSchema = new mongoose.Schema({
  enrollment: { type: objectId, ref: "Enrollment", required: true },
  device: { type: objectId, ref: "RegistrationDevice" },
  startedBy: { type: objectId, ref: "User", required: true },
  type: { type: String, enum: ["registration", "feedback"], required: true },
  formVersion: { type: objectId, ref: "FormVersion" },
  status: { type: String, enum: ["active", "submitted", "terminated", "expired"], default: "active" },
  startedAt: { type: Date, default: Date.now },
  endedAt: Date,
  draftRevision: { type: Number, default: 0, min: 0, validate: Number.isSafeInteger },
}, { timestamps: true });
sessionSchema.index({ enrollment: 1, status: 1 });
sessionSchema.index({ device: 1 }, { unique: true, partialFilterExpression: { device: { $type: "objectId" }, status: "active" } });

const tokenSchema = new mongoose.Schema({
  enrollment: { type: objectId, ref: "Enrollment", required: true },
  purpose: { type: String, enum: ["registration", "feedback"], required: true },
  formVersion: { type: objectId, ref: "FormVersion" },
  tokenHash: { type: String, required: true, select: false },
  expiresAt: { type: Date, required: true },
  revokedAt: Date,
  consumedAt: Date,
}, { timestamps: true });
tokenSchema.index({ tokenHash: 1 }, { unique: true });
tokenSchema.index({ enrollment: 1, purpose: 1 });
// Retention is undecided, so no TTL index is created.

export const RegistrationDevice = mongoose.model("RegistrationDevice", deviceSchema);
export const RegistrationSession = mongoose.model("RegistrationSession", sessionSchema);
export const AccessToken = mongoose.model("AccessToken", tokenSchema);
