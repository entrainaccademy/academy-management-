import { randomBytes } from "node:crypto";
import mongoose from "mongoose";
import { Enquiry } from "../models/enquiries.js";
import { Enrollment } from "../models/students.js";
import { AuditLog } from "../models/identity.js";
import { HttpError } from "../utils/http-error.js";

const populate = [{ path: "interests.course", select: "name" }, { path: "interests.batch", select: "name startDate endDate" }];
const mask = (value) => (value ? `XXXX XXXX ${value.slice(-4)}` : "");
const validId = (id) => { if (!mongoose.isValidObjectId(id)) throw new HttpError(400, "VALIDATION_ERROR", "Invalid ID"); };
const escapeRegex = (value) => value.replace(/[.*+?^$(){}|[\]\\]/g, (char) => `\\${char}`);
const can = (user, permission) => user.roles.some((role) => role?.permissions.includes("*") || role?.permissions.includes(permission));

function data(item) {
  return {
    id: String(item._id), enquiryId: item.enquiryId, fullName: item.fullName, primaryPhone: item.primaryPhone, place: item.place || "",
    idMasked: mask(item.idNumber), hasIdNumber: Boolean(item.idNumber),
    interests: item.interests.map((entry) => ({ course: entry.course?._id ? { id: String(entry.course._id), name: entry.course.name } : { id: String(entry.course), name: "" }, batch: entry.batch?._id ? { id: String(entry.batch._id), name: entry.batch.name, startDate: entry.batch.startDate, endDate: entry.batch.endDate } : null })),
    stay: item.stay, notes: item.notes || "", status: item.status, student: item.student ? String(item.student) : null,
    convertedCourses: item.converted.map((entry) => String(entry.course)), createdAt: item.createdAt,
  };
}

export async function listEnquiries(req, res) {
  const filter = {};
  if (["new", "converted", "dropped"].includes(req.query.status)) filter.status = req.query.status;
  const q = String(req.query.q || "").trim().slice(0, 60);
  if (q) { const safe = escapeRegex(q); filter.$or = [{ fullName: { $regex: safe, $options: "i" } }, { primaryPhone: { $regex: safe } }, { enquiryId: { $regex: safe, $options: "i" } }, { place: { $regex: safe, $options: "i" } }]; }
  const items = await Enquiry.find(filter).select("+idNumber").populate(populate).sort({ createdAt: -1 }).limit(100).lean();
  res.json({ data: { items: items.map((item) => data(item)) }, error: null });
}

export async function getEnquiry(req, res) {
  validId(req.params.id);
  const item = await Enquiry.findById(req.params.id).select("+idNumber").populate(populate).lean();
  if (!item) throw new HttpError(404, "NOT_FOUND", "Enquiry not found");
  res.json({ data: { enquiry: data(item) }, error: null });
}

export async function createEnquiry(req, res) {
  const input = req.validatedBody;
  const item = await Enquiry.create({ ...input, idNumber: input.idNumber || undefined, enquiryId: `EA-ENQ-${randomBytes(3).toString("hex").toUpperCase()}`, createdBy: req.staffUser._id });
  await AuditLog.create({ actor: req.staffUser._id, action: "enquiry.created", entityType: "Enquiry", entityId: item._id });
  const saved = await Enquiry.findById(item._id).select("+idNumber").populate(populate).lean();
  res.status(201).json({ data: { enquiry: data(saved) }, error: null });
}

export async function updateEnquiry(req, res) {
  validId(req.params.id);
  const input = { ...req.validatedBody };
  const unset = {};
  if (input.idNumber === "") { delete input.idNumber; unset.idNumber = 1; }
  const item = await Enquiry.findByIdAndUpdate(req.params.id, { $set: input, ...(Object.keys(unset).length ? { $unset: unset } : {}) }, { new: true, runValidators: true }).select("+idNumber").populate(populate).lean();
  if (!item) throw new HttpError(404, "NOT_FOUND", "Enquiry not found");
  if (input.interests && item.status !== "dropped" && item.converted?.length) {
    const wanted = new Set(item.interests.map((entry) => String(entry.course?._id || entry.course)));
    const admitted = new Set(item.converted.map((entry) => String(entry.course)));
    const status = [...wanted].every((course) => admitted.has(course)) ? "converted" : "new";
    if (status !== item.status) { await Enquiry.updateOne({ _id: item._id }, { $set: { status } }); item.status = status; }
  }
  await AuditLog.create({ actor: req.staffUser._id, action: "enquiry.updated", entityType: "Enquiry", entityId: item._id, summary: Object.keys(req.validatedBody).join(", ") });
  res.json({ data: { enquiry: data(item) }, error: null });
}

export async function revealIdNumber(req, res) {
  validId(req.params.id);
  const item = await Enquiry.findById(req.params.id).select("+idNumber").lean();
  if (!item) throw new HttpError(404, "NOT_FOUND", "Enquiry not found");
  await AuditLog.create({ actor: req.staffUser._id, action: "enquiry.id_viewed", entityType: "Enquiry", entityId: item._id });
  res.json({ data: { idNumber: item.idNumber || "" }, error: null });
}

export async function convertEnquiry(req, res) {
  validId(req.params.id);
  const { studentId, enrollmentId } = req.validatedBody;
  const [item, enrollment] = await Promise.all([Enquiry.findById(req.params.id), Enrollment.findById(enrollmentId).lean()]);
  if (!item) throw new HttpError(404, "NOT_FOUND", "Enquiry not found");
  if (!enrollment || String(enrollment.student) !== studentId) throw new HttpError(400, "VALIDATION_ERROR", "Admission does not match this student");
  if (!item.converted.some((entry) => String(entry.enrollment) === enrollmentId)) item.converted.push({ enrollment: enrollment._id, course: enrollment.course });
  item.student = enrollment.student;
  const wanted = new Set(item.interests.map((entry) => String(entry.course)));
  const done = new Set(item.converted.map((entry) => String(entry.course)));
  item.status = !wanted.size || [...wanted].every((course) => done.has(course)) ? "converted" : "new";
  await item.save();
  await AuditLog.create({ actor: req.staffUser._id, action: "enquiry.converted", entityType: "Enquiry", entityId: item._id, summary: enrollmentId });
  res.json({ data: { status: item.status }, error: null });
}

export async function agreementData(req, res) {
  validId(req.params.enrollmentId);
  const item = await Enquiry.findOne({ "converted.enrollment": req.params.enrollmentId }).select("+idNumber").lean();
  let idNumber = "";
  if (item?.idNumber) {
    if (can(req.staffUser, "enquiries.view_id")) { idNumber = item.idNumber; await AuditLog.create({ actor: req.staffUser._id, action: "enquiry.id_viewed", entityType: "Enquiry", entityId: item._id, summary: "agreement" }); } else idNumber = mask(item.idNumber);
  }
  res.json({ data: { place: item?.place || "", stay: item?.stay ?? null, idNumber }, error: null });
}
