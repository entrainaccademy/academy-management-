import mongoose from "mongoose";
import { objectId, trimmedRequired } from "./shared.js";
const matchField = new mongoose.Schema({ source: trimmedRequired, label: trimmedRequired, value: trimmedRequired }, { _id: false });
const searchRecordSchema = new mongoose.Schema({
  student: { type: objectId, ref: "Student", required: true },
  studentId: trimmedRequired, studentName: trimmedRequired,
  primaryPhone: String, alternativePhone: String, email: String,
  courses: [{ type: objectId, ref: "Course" }], batches: [{ type: objectId, ref: "Batch" }],
  admissionCount: { type: Number, default: 0 },
  fields: { type: [matchField], default: [] },
  content: String, tokens: [String],
}, { timestamps: true });
searchRecordSchema.index({ student: 1 }, { unique: true });
searchRecordSchema.index({ tokens: 1 });
searchRecordSchema.index({ courses: 1, batches: 1 });
searchRecordSchema.index({ content: "text", studentName: "text", studentId: "text" });
export const SearchRecord = mongoose.model("SearchRecord", searchRecordSchema);
