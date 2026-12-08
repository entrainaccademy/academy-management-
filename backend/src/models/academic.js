import mongoose from "mongoose";
import { nonnegativePaise, objectId, trimmedRequired } from "./shared.js";

const courseSchema = new mongoose.Schema({
  code: { ...trimmedRequired, uppercase: true },
  name: trimmedRequired,
  category: { type: String, trim: true },
  description: { type: String, trim: true },
  duration: { type: String, trim: true },
  durationDays: { type: Number, min: 1, max: 365, validate: Number.isInteger },
  standardFeePaise: nonnegativePaise(),
  stayFeePaise: nonnegativePaise(false),
  isActive: { type: Boolean, default: true },
  registrationForm: { type: objectId, ref: "Form" },
  feedbackForm: { type: objectId, ref: "Form" },
}, { timestamps: true });
courseSchema.index({ code: 1 }, { unique: true });
courseSchema.index({ isActive: 1, name: 1 });

const batchSchema = new mongoose.Schema({
  batchId: trimmedRequired,
  name: trimmedRequired,
  course: { type: objectId, ref: "Course", required: true },
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  sessionTiming: { type: String, trim: true },
  capacity: { type: Number, required: true, min: 1, validate: Number.isSafeInteger },
  enrolledCount: { type: Number, default: 0, min: 0, validate: Number.isSafeInteger },
  trainerName: { type: String, trim: true },
  location: { type: String, trim: true },
  status: { type: String, enum: ["upcoming", "ongoing", "completed", "cancelled"], default: "upcoming" },
  notes: { type: String, trim: true },
}, { timestamps: true });
batchSchema.path("endDate").validate(function (value) { return !this.startDate || !value || value >= this.startDate; }, "End date must not precede start date");
batchSchema.index({ batchId: 1 }, { unique: true });
batchSchema.index({ course: 1, startDate: 1 });
batchSchema.index({ status: 1, startDate: 1 });

export const Course = mongoose.model("Course", courseSchema);
export const Batch = mongoose.model("Batch", batchSchema);
