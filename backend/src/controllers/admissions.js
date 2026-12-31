import mongoose from "mongoose";
import { Student, Enrollment } from "../models/students.js";
import { Course, Batch } from "../models/academic.js";
import { Counter, Payment } from "../models/finance.js";
import { ledger } from "./payments.js";
import { AuditLog } from "../models/identity.js";
import { HttpError } from "../utils/http-error.js";
import { refreshSearch } from "../services/search-index.js";
import { sendAdmissionConfirmation, deliverAdmissionConfirmation } from "../services/mail.js";
import { sendPaymentReceipt } from "../services/mail.js";

function checkId(id) { if (!mongoose.isValidObjectId(id)) throw new HttpError(400, "VALIDATION_ERROR", "Invalid ID"); }
async function nextId(prefix, year, session) { const key = `${prefix}:${year}`; const counter = await Counter.findOneAndUpdate({ key }, { $inc: { value: 1 } }, { upsert: true, returnDocument: "after", session }); return `EA-${year}-${prefix}-${String(counter.value).padStart(4, "0")}`; }
function studentData(item) { return { id: String(item._id), studentId: item.studentId, fullName: item.fullName, primaryPhone: item.primaryPhone, alternativePhone: item.alternativePhone || "", email: item.email || "", address: item.address || "", district: item.district || "", state: item.state || "", country: item.country || "", notes: item.notes || "", archivedAt: item.archivedAt || null, createdAt: item.createdAt }; }
function admissionData(item) { return { id: String(item._id), enrollmentId: item.enrollmentId, student: item.student?._id ? { id: String(item.student._id), studentId: item.student.studentId, fullName: item.student.fullName, primaryPhone: item.student.primaryPhone } : { id: String(item.student) }, course: item.course?._id ? { id: String(item.course._id), name: item.course.name } : { id: String(item.course) }, batch: item.batch?._id ? { id: String(item.batch._id), name: item.batch.name } : { id: String(item.batch) }, admissionDate: item.admissionDate, feeBeforeDiscountPaise: item.feeBeforeDiscountPaise, approvedDiscountPaise: item.approvedDiscountPaise, accommodation: !!item.accommodation, finalFeePaise: item.feeBeforeDiscountPaise - item.approvedDiscountPaise, status: item.status, registrationStatus: item.registrationStatus, feedbackStatus: item.feedbackStatus, notes: item.notes || "", postponedAt: item.postponedAt || null, resumeDate: item.resumeDate || null, statusBeforePostpone: item.statusBeforePostpone || null, salesperson: item.salesperson?._id ? { id: String(item.salesperson._id), fullName: item.salesperson.fullName } : null }; }
const populate = [{ path: "student", select: "studentId fullName primaryPhone" }, { path: "course", select: "name" }, { path: "batch", select: "name" }, { path: "salesperson", select: "fullName" }];

export async function listStudents(req, res) { const q = String(req.query.q || "").trim(); const filter = { archivedAt: null }; if (q) { const safe = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); filter.$or = [{ fullName: { $regex: safe, $options: "i" } }, { primaryPhone: { $regex: safe } }, { studentId: { $regex: safe, $options: "i" } }]; } const items = await Student.find(filter).sort({ createdAt: -1 }).limit(50).lean(); res.json({ data: { items: items.map(studentData) }, error: null }); }
export async function getStudent(req, res) { checkId(req.params.id); const item = await Student.findById(req.params.id).lean(); if (!item) throw new HttpError(404, "NOT_FOUND", "Student not found"); const enrollments = await Enrollment.find({ student: item._id }).populate(populate.slice(1)).sort({ admissionDate: -1 }).lean(); res.json({ data: { student: studentData(item), admissions: enrollments.map(admissionData) }, error: null }); }
export async function createStudent(req, res) { const session = await mongoose.startSession(); let student; try { await session.withTransaction(async () => { const year = new Date().getUTCFullYear(); [student] = await Student.create([{ ...req.validatedBody, studentId: await nextId("STU", year, session) }], { session }); await AuditLog.create([{ actor: req.staffUser._id, action: "student.created", entityType: "Student", entityId: student._id }], { session }); }); } finally { await session.endSession(); } await refreshSearch(student._id); res.status(201).json({ data: { student: studentData(student) }, error: null }); }
export async function updateStudent(req, res) { checkId(req.params.id); const session = await mongoose.startSession(); let student; try { await session.withTransaction(async () => { student = await Student.findById(req.params.id).session(session); if (!student) throw new HttpError(404, "NOT_FOUND", "Student not found"); Object.assign(student, req.validatedBody); await student.save({ session }); await AuditLog.create([{ actor: req.staffUser._id, action: "student.updated", entityType: "Student", entityId: student._id, summary: Object.keys(req.validatedBody).join(",") }], { session }); }); } finally { await session.endSession(); } await refreshSearch(student._id); res.json({ data: { student: studentData(student) }, error: null }); }

export async function listAdmissions(req, res) {
  const batchId = req.query.batchId;
  if (batchId) checkId(batchId);
  const page = batchId ? Math.max(1, Math.min(100000, Number.parseInt(req.query.page, 10) || 1)) : 1;
  const filter = batchId ? { batch: batchId } : {};
  if (batchId && req.query.active === "true") filter.status = { $ne: "cancelled" };
  const q = batchId ? String(req.query.q || "").trim().slice(0, 100) : "";
  if (q) {
    const safe = q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const students = await Student.find({ $or: [{ fullName: { $regex: safe, $options: "i" } }, { studentId: { $regex: safe, $options: "i" } }, { primaryPhone: { $regex: safe } }] }).select("_id").lean();
    filter.$or = [{ student: { $in: students.map((student) => student._id) } }, { enrollmentId: { $regex: safe, $options: "i" } }];
  }
  if (batchId && ["unpaid", "partially_paid", "fully_paid", "overpaid"].includes(req.query.paymentStatus)) {
    const candidates = await Enrollment.find(filter).select("_id feeBeforeDiscountPaise approvedDiscountPaise").lean();
    const candidatePayments = await Payment.find({ enrollment: { $in: candidates.map((item) => item._id) } }).select("enrollment type amountPaise correctsPayment").lean();
    const grouped = new Map();
    for (const payment of candidatePayments) { const key = String(payment.enrollment); grouped.set(key, [...(grouped.get(key) || []), payment]); }
    filter._id = { $in: candidates.filter((item) => ledger(item, grouped.get(String(item._id)) || []).status === req.query.paymentStatus).map((item) => item._id) };
  }
  const total = batchId ? await Enrollment.countDocuments(filter) : undefined;
  const items = await Enrollment.find(filter).populate(populate).sort({ admissionDate: -1, _id: -1 }).skip(batchId ? (page - 1) * 15 : 0).limit(batchId ? 15 : 100).lean();
  const payments = await Payment.find({ enrollment: { $in: items.map((item) => item._id) } }).select("enrollment type amountPaise correctsPayment method").lean();
  const byEnrollment = new Map();
  for (const payment of payments) { const key = String(payment.enrollment); byEnrollment.set(key, [...(byEnrollment.get(key) || []), payment]); }
  res.json({ data: { items: items.map((item) => { const enrollmentPayments = byEnrollment.get(String(item._id)) || []; const money = ledger(item, enrollmentPayments); const paymentMethods = [...new Set(enrollmentPayments.filter((payment) => payment.type === "payment").map((payment) => payment.method))]; return { ...admissionData(item), paidPaise: money.netPaidPaise, balancePaise: money.outstandingPaise, paymentStatus: money.status, paymentMethods }; }), ...(batchId ? { total, page } : {}) }, error: null });
}
export async function listRegistrationBatches(req, res) {
  const [batches, counts] = await Promise.all([
    Batch.find().populate("course", "name").sort({ startDate: -1 }).lean(),
    Enrollment.aggregate([{ $group: { _id: "$batch", total: { $sum: 1 }, pending: { $sum: { $cond: [{ $and: [{ $ne: ["$status", "cancelled"] }, { $not: [{ $in: ["$registrationStatus", ["submitted", "under_review", "verified"]] }] }] }, 1, 0] } } } }]),
  ]);
  const byBatch = new Map(counts.map((entry) => [String(entry._id), entry]));
  res.json({ data: { items: batches.filter((batch) => byBatch.has(String(batch._id))).map((batch) => ({ id: String(batch._id), name: batch.name, courseName: batch.course?.name || "Course", startDate: batch.startDate, total: byBatch.get(String(batch._id)).total, pending: byBatch.get(String(batch._id)).pending })) }, error: null });
}
export async function listFeedbackBatches(req, res) {
  const [batches, counts] = await Promise.all([
    Batch.find().populate("course", "name").sort({ startDate: -1 }).lean(),
    Enrollment.aggregate([{ $group: { _id: "$batch", total: { $sum: 1 }, pending: { $sum: { $cond: [{ $and: [{ $ne: ["$status", "cancelled"] }, { $ne: ["$feedbackStatus", "submitted"] }] }, 1, 0] } } } }]),
  ]);
  const byBatch = new Map(counts.map((entry) => [String(entry._id), entry]));
  res.json({ data: { items: batches.filter((batch) => byBatch.has(String(batch._id))).map((batch) => ({ id: String(batch._id), name: batch.name, courseName: batch.course?.name || "Course", startDate: batch.startDate, total: byBatch.get(String(batch._id)).total, pending: byBatch.get(String(batch._id)).pending })) }, error: null });
}
export async function listPaymentBatches(req, res) {
  const [batches, counts] = await Promise.all([
    Batch.find().populate("course", "name").sort({ startDate: -1 }).lean(),
    Enrollment.aggregate([{ $match: { status: { $ne: "cancelled" } } }, { $group: { _id: "$batch", total: { $sum: 1 } } }]),
  ]);
  const byBatch = new Map(counts.map((entry) => [String(entry._id), entry.total]));
  res.json({ data: { items: batches.filter((batch) => byBatch.has(String(batch._id))).map((batch) => ({ id: String(batch._id), name: batch.name, courseName: batch.course?.name || "Course", startDate: batch.startDate, total: byBatch.get(String(batch._id)) })) }, error: null });
}
export async function getAdmission(req, res) { checkId(req.params.id); const item = await Enrollment.findById(req.params.id).populate(populate).lean(); if (!item) throw new HttpError(404, "NOT_FOUND", "Admission not found"); res.json({ data: { admission: admissionData(item) }, error: null }); }

export async function createAdmission(req, res) {
  const input = req.validatedBody; const existing = await Enrollment.findOne({ idempotencyKey: input.idempotencyKey }).populate(populate).lean(); if (existing) return res.json({ data: { admission: admissionData(existing), repeated: true }, error: null });
  const session = await mongoose.startSession(); let enrollment; let advancePayments = [];
  try { await session.withTransaction(async () => {
    const course = await Course.findOne({ _id: input.courseId, isActive: true }).session(session);
    if (!course) throw new HttpError(400, "VALIDATION_ERROR", "Select an active course");
    const batch = await Batch.findOne({ _id: input.batchId, course: course._id, status: { $in: ["upcoming", "ongoing"] } }).session(session);
    if (!batch) throw new HttpError(400, "VALIDATION_ERROR", "Select an available batch for this course");
    let student;
    if (input.existingStudentId) { student = await Student.findOne({ _id: input.existingStudentId, archivedAt: null }).session(session); if (!student) throw new HttpError(404, "NOT_FOUND", "Student not found"); }
    else { const year = new Date(input.admissionDate).getUTCFullYear(); [student] = await Student.create([{ ...input.student, studentId: await nextId("STU", year, session) }], { session }); }
    if (await Enrollment.exists({ student: student._id, batch: batch._id, status: { $in: ["confirmed", "ongoing", "postponed"] } }).session(session)) throw new HttpError(409, "CONFLICT", "Student is already enrolled in this batch");
    const reserved = await Batch.updateOne({ _id: batch._id, enrolledCount: { $lt: batch.capacity } }, { $inc: { enrolledCount: 1 } }, { session });
    if (!reserved.modifiedCount) throw new HttpError(409, "CONFLICT", "Batch is full");
    const year = new Date(input.admissionDate).getUTCFullYear();
    [enrollment] = await Enrollment.create([{ enrollmentId: await nextId("ADM", year, session), student: student._id, course: course._id, batch: batch._id, admissionDate: new Date(input.admissionDate), feeBeforeDiscountPaise: input.feeBeforeDiscountPaise, approvedDiscountPaise: input.approvedDiscountPaise, accommodation: input.accommodation, admittedBy: req.staffUser._id, salesperson: input.salespersonId || undefined, notes: input.notes || "", idempotencyKey: input.idempotencyKey }], { session });
    if (input.advancePaymentPaise > 0) {
      const splits = input.advancePaymentSplits || [{ amountPaise: input.advancePaymentPaise, method: input.advancePaymentMethod }];
      for (const [index, split] of splits.entries()) {
        const paymentId = await nextId("PAY", year, session);
        const [payment] = await Payment.create([{ paymentId, student: student._id, enrollment: enrollment._id, amountPaise: split.amountPaise, type: "payment", method: split.method, paymentDate: new Date(input.admissionDate), notes: "Advance payment at admission", recordedBy: req.staffUser._id, idempotencyKey: `${input.idempotencyKey}:advance:${index}` }], { session });
        advancePayments.push(payment);
        await AuditLog.create([{ actor: req.staffUser._id, action: "payment.recorded", entityType: "Payment", entityId: payment._id, summary: paymentId }], { session });
      }
      enrollment.financeVersion += 1;
      await enrollment.save({ session });
    }
    await AuditLog.create([{ actor: req.staffUser._id, action: "admission.created", entityType: "Enrollment", entityId: enrollment._id, summary: enrollment.enrollmentId }], { session });
  }); } catch (error) { if (error.code === 11000) { const repeated = await Enrollment.findOne({ idempotencyKey: input.idempotencyKey }).populate(populate).lean(); if (repeated) return res.json({ data: { admission: admissionData(repeated), repeated: true }, error: null }); } throw error; } finally { await session.endSession(); }
  await enrollment.populate(populate); await refreshSearch(enrollment.student._id); sendAdmissionConfirmation(enrollment._id); for (const payment of advancePayments) sendPaymentReceipt(payment._id); res.status(201).json({ data: { admission: admissionData(enrollment), repeated: false }, error: null });
}

export async function updateAdmission(req, res) { checkId(req.params.id); const input = req.validatedBody; const session = await mongoose.startSession(); let enrollment; try { await session.withTransaction(async () => { enrollment = await Enrollment.findById(req.params.id).session(session); if (!enrollment) throw new HttpError(404, "NOT_FOUND", "Admission not found"); if (enrollment.status === "cancelled") throw new HttpError(409, "CONFLICT", "Cancelled admissions cannot be changed"); if (input.batchId) { const targetCourseId = input.courseId || String(enrollment.course); if (String(enrollment.batch) !== input.batchId || (input.courseId && input.courseId !== String(enrollment.course))) { const target = await Batch.findOne({ _id: input.batchId, course: targetCourseId, status: { $in: ["upcoming", "ongoing"] } }).session(session); if (!target) throw new HttpError(400, "VALIDATION_ERROR", "Select a batch for the selected course"); const reserved = await Batch.updateOne({ _id: target._id, enrolledCount: { $lt: target.capacity } }, { $inc: { enrolledCount: 1 } }, { session }); if (!reserved.modifiedCount) throw new HttpError(409, "CONFLICT", "Target batch is full"); await Batch.updateOne({ _id: enrollment.batch }, { $inc: { enrolledCount: -1 } }, { session }); enrollment.batch = target._id; } } if (input.courseId) enrollment.course = input.courseId; if (input.status === "cancelled") { await Batch.updateOne({ _id: enrollment.batch }, { $inc: { enrolledCount: -1 } }, { session }); enrollment.cancelledAt = new Date(); } if (input.status === "postponed" && enrollment.status !== "postponed") { await Batch.updateOne({ _id: enrollment.batch }, { $inc: { enrolledCount: -1 } }, { session }); enrollment.postponedAt = new Date(); enrollment.statusBeforePostpone = enrollment.status; } if (enrollment.status === "postponed" && input.status && input.status !== "postponed") { const reserved = await Batch.updateOne({ _id: enrollment.batch, enrolledCount: { $lt: (await Batch.findById(enrollment.batch).session(session)).capacity } }, { $inc: { enrolledCount: 1 } }, { session }); if (!reserved.modifiedCount) throw new HttpError(409, "CONFLICT", "Batch is full"); enrollment.postponedAt = null; enrollment.resumeDate = null; enrollment.statusBeforePostpone = undefined; } if (input.status) enrollment.status = input.status; if (input.status === "postponed" && input.resumeDate) enrollment.resumeDate = new Date(input.resumeDate); else if (enrollment.status === "postponed" && input.resumeDate) enrollment.resumeDate = new Date(input.resumeDate); if (input.admissionDate) enrollment.admissionDate = new Date(input.admissionDate); if (input.notes !== undefined) enrollment.notes = input.notes; if (input.accommodation !== undefined) enrollment.accommodation = input.accommodation; if (input.salespersonId !== undefined) enrollment.salesperson = input.salespersonId || undefined; if (input.feeBeforeDiscountPaise !== undefined) enrollment.feeBeforeDiscountPaise = input.feeBeforeDiscountPaise; if (input.approvedDiscountPaise !== undefined) enrollment.approvedDiscountPaise = input.approvedDiscountPaise; if (enrollment.approvedDiscountPaise > enrollment.feeBeforeDiscountPaise) throw new HttpError(400, "VALIDATION_ERROR", "Discount cannot be more than the fee"); if (input.feeBeforeDiscountPaise !== undefined || input.approvedDiscountPaise !== undefined) enrollment.financeVersion += 1; await enrollment.save({ session }); await AuditLog.create([{ actor: req.staffUser._id, action: "admission.updated", entityType: "Enrollment", entityId: enrollment._id, summary: Object.keys(input).join(",") }], { session }); }); } finally { await session.endSession(); } await enrollment.populate(populate); await refreshSearch(enrollment.student._id); res.json({ data: { admission: admissionData(enrollment) }, error: null }); }

export async function resendAdmissionEmail(req, res) { checkId(req.params.id); const email = await deliverAdmissionConfirmation(req.params.id); await AuditLog.create({ actor: req.staffUser._id, action: "admission.email_resent", entityType: "Enrollment", entityId: req.params.id, summary: email }); res.json({ data: { sentTo: email }, error: null }); }
