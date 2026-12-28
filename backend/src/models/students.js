import mongoose from "mongoose";
import { nonnegativePaise, normalizePhone, objectId, trimmedRequired } from "./shared.js";

const studentSchema = new mongoose.Schema({
  studentId: trimmedRequired,
  fullName: trimmedRequired,
  primaryPhone: { type: String, required: true, set: normalizePhone, match: /^\d{7,15}$/ },
  alternativePhone: { type: String, set: normalizePhone, match: /^\d{7,15}$/ },
  email: { type: String, trim: true, lowercase: true },
  address: { type: String, trim: true },
  district: { type: String, trim: true },
  state: { type: String, trim: true },
  country: { type: String, trim: true },
  notes: { type: String, trim: true },
  archivedAt: Date,
}, { timestamps: true });
studentSchema.index({ studentId: 1 }, { unique: true });
studentSchema.index({ primaryPhone: 1 });
studentSchema.index({ fullName: 1 });

const enrollmentSchema = new mongoose.Schema({
  enrollmentId: trimmedRequired,
  student: { type: objectId, ref: "Student", required: true },
  course: { type: objectId, ref: "Course", required: true },
  batch: { type: objectId, ref: "Batch", required: true },
  admissionDate: { type: Date, required: true },
  accommodation: { type: Boolean, default: false },
  feeBeforeDiscountPaise: nonnegativePaise(),
  approvedDiscountPaise: { ...nonnegativePaise(), default: 0 },
  status: { type: String, enum: ["confirmed", "ongoing", "postponed", "completed", "cancelled"], default: "confirmed" },
  registrationStatus: { type: String, enum: ["pending", "in_progress", "submitted", "under_review", "verified", "correction_required"], default: "pending" },
  feedbackStatus: { type: String, enum: ["pending", "in_progress", "submitted"], default: "pending" },
  admittedBy: { type: objectId, ref: "User" },
  salesperson: { type: objectId, ref: "User" },
  idempotencyKey: { type: String, trim: true },
  financeVersion: { type: Number, default: 0, min: 0, validate: Number.isSafeInteger },
  registrationRevision: { type: Number, default: 0, min: 0, validate: Number.isSafeInteger },
  feedbackRevision: { type: Number, default: 0, min: 0, validate: Number.isSafeInteger },
  notes: { type: String, trim: true },
  cancelledAt: Date,
  postponedAt: Date,
  resumeDate: Date,
  statusBeforePostpone: { type: String, enum: ["confirmed", "ongoing"] },
}, { timestamps: true });
enrollmentSchema.path("approvedDiscountPaise").validate(function (value) { return value <= this.feeBeforeDiscountPaise; }, "Discount exceeds fee");
enrollmentSchema.virtual("finalFeePaise").get(function () { return this.feeBeforeDiscountPaise - this.approvedDiscountPaise; });
enrollmentSchema.index({ enrollmentId: 1 }, { unique: true });
enrollmentSchema.index({ student: 1, admissionDate: -1 });
enrollmentSchema.index({ course: 1, batch: 1 });
enrollmentSchema.index({ batch: 1, status: 1 });
enrollmentSchema.index({ student: 1, batch: 1 }, { unique: true, partialFilterExpression: { status: { $in: ["confirmed", "ongoing", "postponed"] } } });
enrollmentSchema.index({ idempotencyKey: 1 }, { unique: true, partialFilterExpression: { idempotencyKey: { $type: "string" } } });

export const Student = mongoose.model("Student", studentSchema);
export const Enrollment = mongoose.model("Enrollment", enrollmentSchema);
