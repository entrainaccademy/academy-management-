import mongoose from "mongoose";
import { Course, Batch } from "../models/academic.js";
import { Counter } from "../models/finance.js";
import { Enrollment } from "../models/students.js";
import { AuditLog } from "../models/identity.js";
import { HttpError } from "../utils/http-error.js";

async function nextSequence(key, session) { const counter = await Counter.findOneAndUpdate({ key }, { $inc: { value: 1 } }, { upsert: true, returnDocument: "after", session }); return counter.value; }
async function generateCourseCode(name, session) { const prefix = (name.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4) || "CRS").padEnd(3, "X"); return `${prefix}-${String(await nextSequence(`COURSE:${prefix}`, session)).padStart(3, "0")}`; }
async function generateBatchId(courseCode, startDate, session) { const year = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric" }).format(startDate); return `${courseCode}-${year}-${String(await nextSequence(`BATCH:${courseCode}:${year}`, session)).padStart(2, "0")}`; }

function validId(id) { if (!mongoose.isValidObjectId(id)) throw new HttpError(400, "VALIDATION_ERROR", "Invalid ID"); }
function courseData(course) { return { id: String(course._id), code: course.code, name: course.name, category: course.category || "", description: course.description || "", duration: course.duration || "", durationDays: course.durationDays || null, standardFeePaise: course.standardFeePaise, stayFeePaise: course.stayFeePaise ?? null, isActive: course.isActive, createdAt: course.createdAt, updatedAt: course.updatedAt }; }
function batchData(batch, enrolled = 0) { return { id: String(batch._id), batchId: batch.batchId, name: batch.name, course: batch.course?._id ? { id: String(batch.course._id), name: batch.course.name, code: batch.course.code } : { id: String(batch.course) }, startDate: batch.startDate, endDate: batch.endDate, sessionTiming: batch.sessionTiming || "", capacity: batch.capacity, enrolled, availableCapacity: Math.max(0, batch.capacity - enrolled), trainerName: batch.trainerName || "", location: batch.location || "", status: batch.status, notes: batch.notes || "", createdAt: batch.createdAt, updatedAt: batch.updatedAt }; }
async function audit(actor, action, entityType, entityId, summary, session) { await AuditLog.create([{ actor, action, entityType, entityId, summary }], { session }); }

export async function listCourses(req, res) {
  const filter = req.query.status === "active" ? { isActive: true } : req.query.status === "inactive" ? { isActive: false } : {};
  const items = await Course.find(filter).sort({ name: 1 }).lean();
  res.json({ data: { items: items.map(courseData) }, error: null });
}
export async function getCourse(req, res) {
  validId(req.params.id);
  const course = await Course.findById(req.params.id).lean();
  if (!course) throw new HttpError(404, "NOT_FOUND", "Course not found");
  res.json({ data: { course: courseData(course) }, error: null });
}
export async function createCourse(req, res) {
  const session = await mongoose.startSession(); let course;
  try { await session.withTransaction(async () => { [course] = await Course.create([{ ...req.validatedBody, code: await generateCourseCode(req.validatedBody.name, session) }], { session }); await audit(req.staffUser._id, "course.created", "Course", course._id, course.code, session); }); }
  finally { await session.endSession(); }
  res.status(201).json({ data: { course: courseData(course) }, error: null });
}
export async function updateCourse(req, res) {
  validId(req.params.id); const session = await mongoose.startSession(); let course;
  try { await session.withTransaction(async () => { course = await Course.findById(req.params.id).session(session); if (!course) throw new HttpError(404, "NOT_FOUND", "Course not found"); Object.assign(course, req.validatedBody); await course.save({ session }); await audit(req.staffUser._id, "course.updated", "Course", course._id, Object.keys(req.validatedBody).join(","), session); }); }
  finally { await session.endSession(); }
  res.json({ data: { course: courseData(course) }, error: null });
}

async function withOccupancy(batches) {
  if (!batches.length) return [];
  const counts = await Enrollment.aggregate([{ $match: { batch: { $in: batches.map((batch) => batch._id) }, status: { $ne: "cancelled" } } }, { $group: { _id: "$batch", count: { $sum: 1 } } }]);
  const byId = new Map(counts.map((item) => [String(item._id), item.count]));
  return batches.map((batch) => batchData(batch, byId.get(String(batch._id)) || 0));
}
export async function listBatches(req, res) {
  const filter = {};
  if (req.query.status && ["upcoming", "ongoing", "completed", "cancelled"].includes(req.query.status)) filter.status = req.query.status;
  if (req.query.course) { validId(req.query.course); filter.course = req.query.course; }
  const batches = await Batch.find(filter).populate("course", "name code").sort({ startDate: -1 }).lean();
  res.json({ data: { items: await withOccupancy(batches) }, error: null });
}
export async function getBatch(req, res) {
  validId(req.params.id); const batch = await Batch.findById(req.params.id).populate("course", "name code").lean();
  if (!batch) throw new HttpError(404, "NOT_FOUND", "Batch not found");
  const enrollments = await Enrollment.find({ batch: batch._id, status: { $ne: "cancelled" } }).select("enrollmentId student status registrationStatus feedbackStatus").populate("student", "studentId fullName").sort({ admissionDate: -1 }).lean();
  res.json({ data: { batch: batchData(batch, enrollments.length), enrollments: enrollments.map((item) => ({ id: String(item._id), enrollmentId: item.enrollmentId, studentName: item.student?.fullName || "Student unavailable", studentId: item.student?.studentId || "", status: item.status, registrationStatus: item.registrationStatus, feedbackStatus: item.feedbackStatus })) }, error: null });
}
export async function createBatch(req, res) {
  const input = req.validatedBody;
  const parent = await Course.findOne({ _id: input.course, isActive: true }).select("code").lean(); if (!parent) throw new HttpError(400, "VALIDATION_ERROR", "Select an active course");
  const session = await mongoose.startSession(); let batch;
  try { await session.withTransaction(async () => { const startDate = new Date(input.startDate); [batch] = await Batch.create([{ ...input, batchId: await generateBatchId(parent.code, startDate, session), startDate, endDate: new Date(input.endDate) }], { session }); await audit(req.staffUser._id, "batch.created", "Batch", batch._id, batch.batchId, session); }); }
  finally { await session.endSession(); }
  await batch.populate("course", "name code");
  res.status(201).json({ data: { batch: batchData(batch) }, error: null });
}
export async function updateBatch(req, res) {
  validId(req.params.id); const input = req.validatedBody; const session = await mongoose.startSession(); let batch;
  try { await session.withTransaction(async () => {
    batch = await Batch.findById(req.params.id).session(session);
    if (!batch) throw new HttpError(404, "NOT_FOUND", "Batch not found");
    const enrollmentCount = await Enrollment.countDocuments({ batch: batch._id, status: { $ne: "cancelled" } }).session(session);
    if (input.course && String(batch.course) !== input.course && enrollmentCount) throw new HttpError(409, "CONFLICT", "Cannot change the course of a batch with enrollments");
    if (input.status === "cancelled" && enrollmentCount) throw new HttpError(409, "CONFLICT", "Transfer or cancel enrollments before cancelling this batch");
    if (input.capacity !== undefined && input.capacity < enrollmentCount) throw new HttpError(409, "CONFLICT", "Capacity cannot be below current enrollment");
    if (input.course && !(await Course.exists({ _id: input.course, isActive: true }).session(session))) throw new HttpError(400, "VALIDATION_ERROR", "Select an active course");
    Object.assign(batch, input);
    if (new Date(batch.endDate) < new Date(batch.startDate)) throw new HttpError(400, "VALIDATION_ERROR", "End date must follow start date");
    await batch.save({ session }); await audit(req.staffUser._id, "batch.updated", "Batch", batch._id, Object.keys(input).join(","), session);
  }); } finally { await session.endSession(); }
  await batch.populate("course", "name code");
  res.json({ data: { batch: batchData(batch, await Enrollment.countDocuments({ batch: batch._id, status: { $ne: "cancelled" } })) }, error: null });
}
