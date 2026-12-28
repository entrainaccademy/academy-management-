import mongoose from "mongoose";
import { Payment, Counter } from "../models/finance.js";
import { Enrollment } from "../models/students.js";
import { AuditLog } from "../models/identity.js";
import { HttpError } from "../utils/http-error.js";
import { refreshSearch } from "../services/search-index.js";
import { sendPaymentReceipt, deliverPaymentReceipt } from "../services/mail.js";

function validId(id) { if (!mongoose.isValidObjectId(id)) throw new HttpError(400, "VALIDATION_ERROR", "Invalid ID"); }
function paymentData(item) { return { id: String(item._id), paymentId: item.paymentId, enrollmentId: String(item.enrollment), studentId: String(item.student), amountPaise: item.amountPaise, type: item.type, method: item.method, paymentDate: item.paymentDate, referenceNumber: item.referenceNumber || "", notes: item.notes || "", correctsPayment: item.correctsPayment ? String(item.correctsPayment) : null, recordedBy: String(item.recordedBy), edited: !!item.editedAt, editedAt: item.editedAt || null, editHistory: (item.editHistory || []).map((entry) => ({ at: entry.at, byName: entry.byName || "", reason: entry.reason || "", changes: entry.changes || [] })) }; }
async function nextPaymentId(year, session) { const counter = await Counter.findOneAndUpdate({ key: `PAY:${year}` }, { $inc: { value: 1 } }, { upsert: true, returnDocument: "after", session }); return `EA-${year}-PAY-${String(counter.value).padStart(4, "0")}`; }
export function ledger(enrollment, payments) { const finalFeePaise = enrollment.feeBeforeDiscountPaise - enrollment.approvedDiscountPaise; const originals = new Map(payments.filter((item) => item.type !== "correction").map((item) => [String(item._id), item])); const netPaidPaise = payments.reduce((sum, item) => { if (item.type === "payment") return sum + item.amountPaise; if (item.type === "refund") return sum - item.amountPaise; const original = originals.get(String(item.correctsPayment)); return sum + (original?.type === "payment" ? -item.amountPaise : item.amountPaise); }, 0); const outstandingPaise = Math.max(0, finalFeePaise - netPaidPaise); const status = netPaidPaise <= 0 ? "unpaid" : netPaidPaise < finalFeePaise ? "partially_paid" : netPaidPaise === finalFeePaise ? "fully_paid" : "overpaid"; return { finalFeePaise, netPaidPaise, outstandingPaise, status }; }
export async function listPayments(req, res) { const filter = {}; if (req.query.enrollmentId) { validId(req.query.enrollmentId); filter.enrollment = req.query.enrollmentId; } const items = await Payment.find(filter).sort({ paymentDate: -1, _id: -1 }).limit(100).lean(); res.json({ data: { items: items.map(paymentData) }, error: null }); }
export async function listDailyPayments(req, res) {
  const date = String(req.query.date || "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new HttpError(400, "VALIDATION_ERROR", "Provide a date as YYYY-MM-DD");
  const start = new Date(`${date}T00:00:00+05:30`);
  const end = new Date(`${date}T23:59:59.999+05:30`);
  const items = await Payment.find({ paymentDate: { $gte: start, $lte: end }, type: { $ne: "correction" } })
    .populate("student", "fullName studentId primaryPhone")
    .populate({ path: "enrollment", select: "enrollmentId course", populate: { path: "course", select: "name" } })
    .sort({ paymentDate: 1, _id: 1 })
    .lean();
  const data = items.map((item) => ({
    id: String(item._id), paymentId: item.paymentId, paymentDate: item.paymentDate, type: item.type, amountPaise: item.amountPaise, method: item.method, referenceNumber: item.referenceNumber || "", notes: item.notes || "",
    student: item.student ? { fullName: item.student.fullName, studentId: item.student.studentId, primaryPhone: item.student.primaryPhone } : null,
    enrollment: item.enrollment ? { enrollmentId: item.enrollment.enrollmentId, courseName: item.enrollment.course?.name || "" } : null,
  }));
  const totalsByMethod = {};
  let netTotalPaise = 0;
  for (const item of data) {
    const signed = item.type === "refund" ? -item.amountPaise : item.amountPaise;
    totalsByMethod[item.method] = (totalsByMethod[item.method] || 0) + signed;
    netTotalPaise += signed;
  }
  res.json({ data: { date, items: data, totalsByMethod, netTotalPaise }, error: null });
}
export async function getLedger(req, res) { validId(req.params.id); const enrollment = await Enrollment.findById(req.params.id).select("enrollmentId feeBeforeDiscountPaise approvedDiscountPaise").lean(); if (!enrollment) throw new HttpError(404, "NOT_FOUND", "Admission not found"); const payments = await Payment.find({ enrollment: enrollment._id }).sort({ paymentDate: -1, _id: -1 }).lean(); res.json({ data: { enrollmentId: enrollment.enrollmentId, ...ledger(enrollment, payments), payments: payments.map(paymentData) }, error: null }); }
export async function createPayment(req, res) { const input = req.validatedBody; if (input.type === "refund" && !req.staffUser.roles.some((role) => role?.permissions.includes("*") || role?.permissions.includes("payments.refund"))) throw new HttpError(403, "FORBIDDEN", "Refund permission required"); const repeated = await Payment.findOne({ idempotencyKey: input.idempotencyKey }).lean(); if (repeated) return res.json({ data: { payment: paymentData(repeated), repeated: true }, error: null }); const session = await mongoose.startSession(); let payment; try { await session.withTransaction(async () => { const enrollment = await Enrollment.findById(input.enrollmentId).session(session); if (!enrollment) throw new HttpError(404, "NOT_FOUND", "Admission not found"); await Enrollment.updateOne({ _id: enrollment._id }, { $inc: { financeVersion: 1 } }, { session }); const previous = await Payment.find({ enrollment: enrollment._id }).session(session); const current = ledger(enrollment, previous); if (input.type === "refund" && input.amountPaise > current.netPaidPaise) throw new HttpError(409, "CONFLICT", "Refund exceeds net payments"); const year = new Date(input.paymentDate).getUTCFullYear(); [payment] = await Payment.create([{ paymentId: await nextPaymentId(year, session), student: enrollment.student, enrollment: enrollment._id, amountPaise: input.amountPaise, type: input.type, method: input.method, paymentDate: new Date(input.paymentDate), referenceNumber: input.referenceNumber || "", notes: input.notes || "", recordedBy: req.staffUser._id, idempotencyKey: input.idempotencyKey }], { session }); await AuditLog.create([{ actor: req.staffUser._id, action: input.type === "refund" ? "payment.refunded" : "payment.recorded", entityType: "Payment", entityId: payment._id, summary: payment.paymentId }], { session }); }); } catch (error) { if (error.code === 11000) { const existing = await Payment.findOne({ idempotencyKey: input.idempotencyKey }).lean(); if (existing) return res.json({ data: { payment: paymentData(existing), repeated: true }, error: null }); } throw error; } finally { await session.endSession(); } await refreshSearch(payment.student); sendPaymentReceipt(payment._id); res.status(201).json({ data: { payment: paymentData(payment), repeated: false }, error: null }); }

export async function correctPayment(req, res) {
  validId(req.params.id);
  const { notes, idempotencyKey } = req.validatedBody;
  const repeated = await Payment.findOne({ idempotencyKey }).lean();
  if (repeated) return res.json({ data: { payment: paymentData(repeated), repeated: true }, error: null });
  const session = await mongoose.startSession(); let correction;
  try { await session.withTransaction(async () => {
    const original = await Payment.findById(req.params.id).session(session);
    if (!original) throw new HttpError(404, "NOT_FOUND", "Payment not found");
    if (original.type === "correction") throw new HttpError(400, "VALIDATION_ERROR", "A correction cannot be corrected");
    if (await Payment.exists({ correctsPayment: original._id }).session(session)) throw new HttpError(409, "CONFLICT", "This transaction is already corrected");
    if (original.type === "payment" && !req.staffUser.roles.some((role) => role?.permissions.includes("*") || role?.permissions.includes("payments.refund"))) throw new HttpError(403, "FORBIDDEN", "Refund permission required to reverse a payment");
    const enrollment = await Enrollment.findById(original.enrollment).session(session);
    await Enrollment.updateOne({ _id: enrollment._id }, { $inc: { financeVersion: 1 } }, { session });
    const previous = await Payment.find({ enrollment: enrollment._id }).session(session);
    if (original.type === "payment" && ledger(enrollment, previous).netPaidPaise < original.amountPaise) throw new HttpError(409, "CONFLICT", "Refund later payments before reversing this entry");
    const now = new Date();
    [correction] = await Payment.create([{ paymentId: await nextPaymentId(now.getUTCFullYear(), session), student: original.student, enrollment: original.enrollment, amountPaise: original.amountPaise, type: "correction", method: original.method, paymentDate: now, referenceNumber: original.paymentId, notes, recordedBy: req.staffUser._id, correctsPayment: original._id, idempotencyKey }], { session });
    await AuditLog.create([{ actor: req.staffUser._id, action: "payment.corrected", entityType: "Payment", entityId: correction._id, summary: original.paymentId }], { session });
  }); } catch (error) { if (error.code === 11000) { const existing = await Payment.findOne({ idempotencyKey }).lean(); if (existing) return res.json({ data: { payment: paymentData(existing), repeated: true }, error: null }); throw new HttpError(409, "CONFLICT", "This transaction is already corrected"); } throw error; } finally { await session.endSession(); }
  await refreshSearch(correction.student); res.status(201).json({ data: { payment: paymentData(correction), repeated: false }, error: null });
}

export async function resendPaymentReceipt(req, res) { validId(req.params.id); const email = await deliverPaymentReceipt(req.params.id); await AuditLog.create({ actor: req.staffUser._id, action: "payment.receipt_resent", entityType: "Payment", entityId: req.params.id, summary: email }); res.json({ data: { sentTo: email }, error: null }); }

const EDITABLE_FIELDS = ["amountPaise", "method", "paymentDate", "referenceNumber", "notes"];
export async function editPayment(req, res) {
  validId(req.params.id);
  const input = req.validatedBody;
  const session = await mongoose.startSession(); let updated;
  try { await session.withTransaction(async () => {
    const original = await Payment.findById(req.params.id).session(session);
    if (!original) throw new HttpError(404, "NOT_FOUND", "Payment not found");
    if (original.type === "correction") throw new HttpError(400, "VALIDATION_ERROR", "A correction cannot be edited");
    if (await Payment.exists({ correctsPayment: original._id }).session(session)) throw new HttpError(409, "CONFLICT", "This transaction has already been reversed; it can no longer be edited");
    if (original.type === "refund" && !req.staffUser.roles.some((role) => role?.permissions.includes("*") || role?.permissions.includes("payments.refund"))) throw new HttpError(403, "FORBIDDEN", "Refund permission required to edit a refund");
    const enrollment = await Enrollment.findById(original.enrollment).session(session);
    const changes = [];
    for (const field of EDITABLE_FIELDS) {
      if (input[field] === undefined) continue;
      const nextValue = field === "paymentDate" ? new Date(input[field]) : field === "referenceNumber" || field === "notes" ? input[field] : input[field];
      const currentValue = original[field];
      const isDate = field === "paymentDate";
      const changed = isDate ? new Date(currentValue).getTime() !== nextValue.getTime() : currentValue !== nextValue;
      if (!changed) continue;
      changes.push({ field, from: isDate ? currentValue : (currentValue ?? ""), to: nextValue });
      original[field] = nextValue;
    }
    if (!changes.length) throw new HttpError(400, "VALIDATION_ERROR", "No changes to apply");
    const others = await Payment.find({ enrollment: enrollment._id, _id: { $ne: original._id } }).session(session);
    if (ledger(enrollment, [...others, original]).netPaidPaise < 0) throw new HttpError(409, "CONFLICT", "This edit would make the net amount paid negative");
    await Enrollment.updateOne({ _id: enrollment._id }, { $inc: { financeVersion: 1 } }, { session });
    original.editedAt = new Date();
    original.editedBy = req.staffUser._id;
    original.editHistory = [...(original.editHistory || []), { at: original.editedAt, by: req.staffUser._id, byName: req.staffUser.fullName, reason: input.reason, changes }];
    await original.save({ session });
    await AuditLog.create([{ actor: req.staffUser._id, action: "payment.edited", entityType: "Payment", entityId: original._id, summary: `${original.paymentId}: ${changes.map((change) => change.field).join(", ")}` }], { session });
    updated = original;
  }); } finally { await session.endSession(); }
  await refreshSearch(updated.student);
  res.json({ data: { payment: paymentData(updated) }, error: null });
}
