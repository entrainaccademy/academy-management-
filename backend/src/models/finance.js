import mongoose from "mongoose";
import { objectId, positivePaise, trimmedRequired } from "./shared.js";

const paymentSchema = new mongoose.Schema({
  paymentId: trimmedRequired,
  student: { type: objectId, ref: "Student", required: true },
  enrollment: { type: objectId, ref: "Enrollment", required: true },
  amountPaise: positivePaise(),
  type: { type: String, enum: ["payment", "refund", "correction"], required: true },
  method: { type: String, enum: ["cash", "upi", "bank_transfer", "card", "other"], required: true },
  paymentDate: { type: Date, required: true },
  referenceNumber: { type: String, trim: true },
  notes: { type: String, trim: true },
  recordedBy: { type: objectId, ref: "User", required: true },
  correctsPayment: { type: objectId, ref: "Payment" },
  idempotencyKey: { type: String, trim: true },
  editedAt: { type: Date },
  editedBy: { type: objectId, ref: "User" },
  editHistory: [{
    at: { type: Date, required: true },
    by: { type: objectId, ref: "User", required: true },
    byName: { type: String, trim: true },
    reason: { type: String, trim: true },
    changes: [{ field: String, from: mongoose.Schema.Types.Mixed, to: mongoose.Schema.Types.Mixed }],
  }],
}, { timestamps: true });
paymentSchema.index({ paymentId: 1 }, { unique: true });
paymentSchema.index({ enrollment: 1, paymentDate: -1 });
paymentSchema.index({ recordedBy: 1, paymentDate: -1 });
paymentSchema.index({ idempotencyKey: 1 }, { unique: true, partialFilterExpression: { idempotencyKey: { $type: "string" } } });
paymentSchema.index({ correctsPayment: 1 }, { unique: true, partialFilterExpression: { correctsPayment: { $type: "objectId" } } });

const counterSchema = new mongoose.Schema({
  key: trimmedRequired,
  value: { type: Number, required: true, default: 0, min: 0, validate: Number.isSafeInteger },
}, { timestamps: true });
counterSchema.index({ key: 1 }, { unique: true });

export const Payment = mongoose.model("Payment", paymentSchema);
export const Counter = mongoose.model("Counter", counterSchema);
