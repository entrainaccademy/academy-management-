import { z } from "zod";
const id = z.string().regex(/^[a-f\d]{24}$/i);
import { phone } from "./phone.js";
const aadhaar = z.string().transform((value) => value.replace(/[\s-]/g, "")).pipe(z.string().regex(/^\d{12}$/, "Aadhaar must be 12 digits"));
const interest = z.strictObject({ course: id, batch: id.optional() });

export const createEnquirySchema = z.strictObject({
  fullName: z.string().trim().min(2).max(120),
  primaryPhone: phone,
  place: z.string().trim().max(120).optional(),
  idNumber: z.union([aadhaar, z.literal("")]).optional(),
  interests: z.array(interest).max(6).default([]),
  stay: z.boolean().default(false),
  notes: z.string().trim().max(2000).optional(),
});
export const updateEnquirySchema = createEnquirySchema.partial().extend({ status: z.enum(["new", "dropped"]).optional() }).refine((value) => Object.keys(value).length > 0);
export const convertEnquirySchema = z.strictObject({ studentId: id, enrollmentId: id });
