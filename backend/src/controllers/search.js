import mongoose from "mongoose";
import { SearchRecord } from "../models/search.js";
import { Student } from "../models/students.js";
import { syncStudentSearch } from "../services/search-index.js";
import { HttpError } from "../utils/http-error.js";

export async function search(req, res) {
  const q = String(req.query.q || "").trim().slice(0, 80);
  if (q.length < 2) throw new HttpError(400, "VALIDATION_ERROR", "Enter at least two characters");
  const page = Math.min(100, Math.max(1, Number(req.query.page) || 1)); const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
  const filter = {}; if (req.query.course) { if (!mongoose.isValidObjectId(req.query.course)) throw new HttpError(400, "VALIDATION_ERROR", "Invalid course"); filter.courses = req.query.course; } if (req.query.batch) { if (!mongoose.isValidObjectId(req.query.batch)) throw new HttpError(400, "VALIDATION_ERROR", "Invalid batch"); filter.batches = req.query.batch; }
  const words = q.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
  if (!words.length) throw new HttpError(400, "VALIDATION_ERROR", "Enter a search term");
  if (words.length === 1) filter.tokens = words[0]; else filter.$text = { $search: words.join(" ") };
  const [items, total] = await Promise.all([SearchRecord.find(filter).sort({ updatedAt: -1 }).skip((page - 1) * limit).limit(limit).lean(), SearchRecord.countDocuments(filter)]);
  res.json({ data: { page, limit, total, items: items.map((item) => ({ studentId: String(item.student), studentCode: item.studentId, studentName: item.studentName, primaryPhone: item.primaryPhone, admissionCount: item.admissionCount, matches: item.fields.filter((field) => field.value.toLowerCase().includes(q.toLowerCase()) || words.some((word) => field.value.toLowerCase().includes(word))).slice(0, 5) })) }, error: null });
}
export async function reindex(req, res) { const students = await Student.find({ archivedAt: null }).select("_id").lean(); for (const student of students) await syncStudentSearch(student._id); res.json({ data: { indexed: students.length }, error: null }); }
