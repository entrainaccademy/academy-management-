import mongoose from "mongoose";
import { normalizePhone, objectId, trimmedRequired } from "./shared.js";

const interestSchema = new mongoose.Schema({
  course: { type: objectId, ref: "Course", required: true },
  batch: { type: objectId, ref: "Batch" },
}, { _id: false });

const convertedSchema = new mongoose.Schema({
  enrollment: { type: objectId, ref: "Enrollment", required: true },
  course: { type: objectId, ref: "Course", required: true },
}, { _id: false });

const enquirySchema = new mongoose.Schema({
  enquiryId: trimmedRequired,
  fullName: trimmedRequired,
  primaryPhone: { type: String, required: true, set: normalizePhone, match: /^\d{7,15}$/ },
  place: { type: String, trim: true },
  idNumber: { type: String, match: /^\d{12}$/, select: false },
  interests: { type: [interestSchema], default: [] },
  stay: { type: Boolean, default: false },
  notes: { type: String, trim: true },
  status: { type: String, enum: ["new", "converted", "dropped"], default: "new" },
  student: { type: objectId, ref: "Student" },
  converted: { type: [convertedSchema], default: [] },
  createdBy: { type: objectId, ref: "User" },
}, { timestamps: true });
enquirySchema.index({ enquiryId: 1 }, { unique: true });
enquirySchema.index({ primaryPhone: 1 });
enquirySchema.index({ status: 1, createdAt: -1 });

export const Enquiry = mongoose.model("Enquiry", enquirySchema);
