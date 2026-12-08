import mongoose from "mongoose";
import { Course, Batch } from "../models/academic.js";
import { Student, Enrollment } from "../models/students.js";
import { Payment } from "../models/finance.js";
import { Form, FormResponse } from "../models/forms.js";
import { AccessToken, RegistrationSession } from "../models/access.js";
import { Enquiry } from "../models/enquiries.js";
import { SearchRecord } from "../models/search.js";
import { AuditLog } from "../models/identity.js";
import { HttpError } from "../utils/http-error.js";

const validId = (id) => { if (!mongoose.isValidObjectId(id)) throw new HttpError(400, "VALIDATION_ERROR", "Invalid ID"); };
const audit = (req, action, entityType, entityId, summary) => AuditLog.create({ actor: req.staffUser._id, action, entityType, entityId, summary });
const done = (res) => res.json({ data: { deleted: true }, error: null });

export async function deleteCourse(req, res) {
  validId(req.params.id);
  const course = await Course.findById(req.params.id);
  if (!course) throw new HttpError(404, "NOT_FOUND", "Course not found");
  if (await Batch.exists({ course: course._id })) throw new HttpError(409, "CONFLICT", "This course has batches. Delete those first, or mark the course Inactive instead.");
  if (await Enrollment.exists({ course: course._id })) throw new HttpError(409, "CONFLICT", "This course has admissions, so it is kept for history. Mark it Inactive instead.");
  await Form.updateMany({ courses: course._id }, { $pull: { courses: course._id } });
  await Enquiry.updateMany({ "interests.course": course._id }, { $pull: { interests: { course: course._id } } });
  await Course.deleteOne({ _id: course._id });
  await audit(req, "course.deleted", "Course", course._id, course.name);
  done(res);
}

export async function deleteBatch(req, res) {
  validId(req.params.id);
  const batch = await Batch.findById(req.params.id);
  if (!batch) throw new HttpError(404, "NOT_FOUND", "Batch not found");
  if (await Enrollment.exists({ batch: batch._id })) throw new HttpError(409, "CONFLICT", "This batch has admissions. Move or delete them first, or set the batch to Cancelled.");
  await Form.updateMany({ batches: batch._id }, { $pull: { batches: batch._id } });
  await Enquiry.updateMany({ "interests.batch": batch._id }, { $unset: { "interests.$[item].batch": 1 } }, { arrayFilters: [{ "item.batch": batch._id }] });
  await Batch.deleteOne({ _id: batch._id });
  await audit(req, "batch.deleted", "Batch", batch._id, batch.name);
  done(res);
}

export async function deleteStudent(req, res) {
  validId(req.params.id);
  const student = await Student.findById(req.params.id);
  if (!student) throw new HttpError(404, "NOT_FOUND", "Student not found");
  if (await Enrollment.exists({ student: student._id })) throw new HttpError(409, "CONFLICT", "This student has admissions. Delete those first (only possible if they have no payments or answers).");
  await Enquiry.updateMany({ student: student._id }, { $unset: { student: 1 } });
  await SearchRecord.deleteMany({ student: student._id });
  await Student.deleteOne({ _id: student._id });
  await audit(req, "student.deleted", "Student", student._id, student.fullName);
  done(res);
}

export async function deleteAdmission(req, res) {
  validId(req.params.id);
  const enrollment = await Enrollment.findById(req.params.id);
  if (!enrollment) throw new HttpError(404, "NOT_FOUND", "Admission not found");
  if (await Payment.exists({ enrollment: enrollment._id })) throw new HttpError(409, "CONFLICT", "This admission has payments recorded, so it cannot be deleted. Cancel it instead.");
  if (await FormResponse.exists({ enrollment: enrollment._id })) throw new HttpError(409, "CONFLICT", "The student has already started the forms, so it cannot be deleted. Cancel it instead.");
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      if (enrollment.status !== "cancelled") await Batch.updateOne({ _id: enrollment.batch, enrolledCount: { $gt: 0 } }, { $inc: { enrolledCount: -1 } }, { session });
      await AccessToken.deleteMany({ enrollment: enrollment._id }, { session });
      await RegistrationSession.deleteMany({ enrollment: enrollment._id }, { session });
      await Enquiry.updateMany({ "converted.enrollment": enrollment._id }, { $pull: { converted: { enrollment: enrollment._id } }, $set: { status: "new" } }, { session });
      await Enrollment.deleteOne({ _id: enrollment._id }, { session });
      await AuditLog.create([{ actor: req.staffUser._id, action: "admission.deleted", entityType: "Enrollment", entityId: enrollment._id, summary: enrollment.enrollmentId }], { session });
    });
  } finally { await session.endSession(); }
  const { refreshSearch } = await import("../services/search-index.js");
  await refreshSearch(enrollment.student);
  done(res);
}

export async function deleteEnquiry(req, res) {
  validId(req.params.id);
  const enquiry = await Enquiry.findById(req.params.id);
  if (!enquiry) throw new HttpError(404, "NOT_FOUND", "Enquiry not found");
  await Enquiry.deleteOne({ _id: enquiry._id });
  await audit(req, "enquiry.deleted", "Enquiry", enquiry._id, enquiry.enquiryId);
  done(res);
}

export async function mergeStudent(req, res) {
  validId(req.params.id); validId(req.body?.intoStudentId);
  if (req.params.id === req.body.intoStudentId) throw new HttpError(400, "VALIDATION_ERROR", "Choose a different student to keep");
  const [duplicate, keep] = await Promise.all([Student.findById(req.params.id), Student.findById(req.body.intoStudentId)]);
  if (!duplicate || !keep) throw new HttpError(404, "NOT_FOUND", "Student not found");
  try { await Enrollment.updateMany({ student: duplicate._id }, { $set: { student: keep._id } }); } catch (error) {
    if (error?.code === 11000) throw new HttpError(409, "CONFLICT", "Both students are admitted to the same batch. Delete or cancel one of those admissions first.");
    throw error;
  }
  await Payment.updateMany({ student: duplicate._id }, { $set: { student: keep._id } });
  await Enquiry.updateMany({ student: duplicate._id }, { $set: { student: keep._id } });
  await SearchRecord.deleteMany({ student: duplicate._id });
  await Student.deleteOne({ _id: duplicate._id });
  await audit(req, "student.merged", "Student", keep._id, `${duplicate.studentId} merged into ${keep.studentId}`);
  done(res);
}
