import mongoose from "mongoose";

export const objectId = mongoose.Schema.Types.ObjectId;

export function nonnegativePaise(required = true) {
  return { type: Number, required, min: 0, validate: { validator: Number.isSafeInteger, message: "Amount must be an integer number of paise" } };
}

export function positivePaise() {
  return { ...nonnegativePaise(), min: 1 };
}

export const trimmedRequired = { type: String, required: true, trim: true, minlength: 1 };

export function normalizePhone(value) {
  if (value == null) return value;
  return String(value).replace(/\D/g, "");
}
