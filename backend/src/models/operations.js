import mongoose from "mongoose";
import { objectId, trimmedRequired } from "./shared.js";

const documentSchema = new mongoose.Schema({
  student: { type: objectId, ref: "Student" },
  enrollment: { type: objectId, ref: "Enrollment" },
  objectKey: trimmedRequired,
  mimeType: trimmedRequired,
  sizeBytes: { type: Number, required: true, min: 1, validate: Number.isSafeInteger },
  uploadedBy: { type: objectId, ref: "User", required: true },
  archivedAt: Date,
}, { timestamps: true });
documentSchema.pre("validate", function () {
  if (!this.student && !this.enrollment) this.invalidate("student", "A student or enrollment owner is required");
});
documentSchema.index({ objectKey: 1 }, { unique: true });
documentSchema.index({ student: 1, createdAt: -1 });
documentSchema.index({ enrollment: 1, createdAt: -1 });

const settingSchema = new mongoose.Schema({
  scope: { ...trimmedRequired, default: "global" },
  key: trimmedRequired,
  value: { type: mongoose.Schema.Types.Mixed, required: true },
  version: { type: Number, default: 1, min: 1, validate: Number.isSafeInteger },
}, { timestamps: true });
settingSchema.index({ scope: 1, key: 1 }, { unique: true });

const importJobSchema = new mongoose.Schema({
  source: trimmedRequired,
  status: { type: String, enum: ["pending", "validating", "ready", "importing", "completed", "failed"], default: "pending" },
  mapping: { type: Map, of: String, default: {} },
  totalRows: { type: Number, default: 0, min: 0, validate: Number.isSafeInteger },
  importedRows: { type: Number, default: 0, min: 0, validate: Number.isSafeInteger },
  errorCount: { type: Number, default: 0, min: 0, validate: Number.isSafeInteger },
  createdBy: { type: objectId, ref: "User", required: true },
  completedAt: Date,
}, { timestamps: true });
importJobSchema.index({ status: 1, createdAt: -1 });
importJobSchema.index({ createdBy: 1, createdAt: -1 });

export const Document = mongoose.model("Document", documentSchema);
export const Setting = mongoose.model("Setting", settingSchema);
export const ImportJob = mongoose.model("ImportJob", importJobSchema);
