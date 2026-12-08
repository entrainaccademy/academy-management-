import mongoose from "mongoose";
import { objectId, trimmedRequired } from "./shared.js";

const fieldSchema = new mongoose.Schema({
  fieldId: trimmedRequired,
  label: trimmedRequired,
  description: { type: String, trim: true },
  placeholder: { type: String, trim: true },
  type: { type: String, enum: ["short_text", "long_text", "number", "email", "phone", "date", "dropdown", "radio", "checkbox", "multi_select", "rating", "section", "file", "signature"], required: true },
  required: { type: Boolean, default: false },
  order: { type: Number, required: true, min: 0, validate: Number.isSafeInteger },
  options: [{ type: String, trim: true }],
  searchable: { type: Boolean, default: false },
  active: { type: Boolean, default: true },
  validation: { type: mongoose.Schema.Types.Mixed },
}, { _id: false });

const formSchema = new mongoose.Schema({
  type: { type: String, enum: ["registration", "feedback"], required: true },
  title: trimmedRequired,
  status: { type: String, enum: ["draft", "published", "archived"], default: "draft" },
  draftFields: { type: [fieldSchema], default: [] },
  currentVersion: { type: objectId, ref: "FormVersion" },
  allCourses: { type: Boolean, default: false },
  courses: [{ type: objectId, ref: "Course" }],
  batches: [{ type: objectId, ref: "Batch" }],
}, { timestamps: true });
formSchema.index({ type: 1, status: 1 });
formSchema.index({ courses: 1 });
formSchema.index({ batches: 1 });

const formVersionSchema = new mongoose.Schema({
  form: { type: objectId, ref: "Form", required: true },
  version: { type: Number, required: true, min: 1, validate: Number.isSafeInteger },
  fields: { type: [fieldSchema], default: [] },
  publishedAt: { type: Date, required: true },
}, { timestamps: true });
formVersionSchema.path("fields").validate((fields) => new Set(fields.map((field) => field.fieldId)).size === fields.length, "Field IDs must be unique within a form version");
formVersionSchema.pre("save", function () {
  if (!this.isNew) throw new Error("Published form versions cannot be changed");
});
for (const operation of ["updateOne", "updateMany", "findOneAndUpdate", "replaceOne", "deleteOne", "deleteMany", "findOneAndDelete"]) {
  formVersionSchema.pre(operation, function () { throw new Error("Published form versions cannot be changed"); });
}
formVersionSchema.index({ form: 1, version: 1 }, { unique: true });

const formResponseSchema = new mongoose.Schema({
  enrollment: { type: objectId, ref: "Enrollment", required: true },
  formVersion: { type: objectId, ref: "FormVersion", required: true },
  kind: { type: String, enum: ["registration", "feedback"], required: true },
  revision: { type: Number, required: true, min: 1, validate: Number.isSafeInteger },
  previousRevision: { type: objectId, ref: "FormResponse" },
  answers: { type: Map, of: mongoose.Schema.Types.Mixed, default: {} },
  status: { type: String, enum: ["draft", "submitted", "under_review", "verified", "correction_required"], default: "draft" },
  submittedAt: Date,
}, { timestamps: true });
formResponseSchema.index({ enrollment: 1, kind: 1, revision: 1 }, { unique: true });
formResponseSchema.index({ formVersion: 1 });

export const Form = mongoose.model("Form", formSchema);
export const FormVersion = mongoose.model("FormVersion", formVersionSchema);
export const FormResponse = mongoose.model("FormResponse", formResponseSchema);
