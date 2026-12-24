import { z } from "zod";

const id = z.string().regex(/^[a-f\d]{24}$/i);
import { phone } from "./phone.js";
const optional = (max) => z.string().trim().max(max).optional();

export const createStudentSchema = z.strictObject({
  fullName: z.string().trim().min(2).max(120), primaryPhone: phone,
  alternativePhone: phone.optional(), email: z.union([z.email(), z.literal("")]).optional(),
  address: optional(300), district: optional(100), state: optional(100), country: optional(100), notes: optional(2000),
});
export const updateStudentSchema = createStudentSchema.partial().refine((value) => Object.keys(value).length > 0);

export const createAdmissionSchema = z.strictObject({
  existingStudentId: id.optional(), student: createStudentSchema.optional(), courseId: id, batchId: id,
  admissionDate: z.iso.datetime({ offset: true }), feeBeforeDiscountPaise: z.number().int().nonnegative().safe(),
  approvedDiscountPaise: z.number().int().nonnegative().safe().default(0), accommodation: z.boolean().default(false), notes: optional(2000),
  advancePaymentPaise: z.number().int().nonnegative().safe().default(0),
  advancePaymentMethod: z.enum(["cash", "upi", "bank_transfer", "card", "other"]).optional(),
  idempotencyKey: z.uuid(),
}).refine((value) => !!value.existingStudentId !== !!value.student && value.approvedDiscountPaise <= value.feeBeforeDiscountPaise)
  .refine((value) => value.advancePaymentPaise <= value.feeBeforeDiscountPaise - value.approvedDiscountPaise, { message: "Advance payment cannot exceed the final fee", path: ["advancePaymentPaise"] })
  .refine((value) => !value.advancePaymentPaise || !!value.advancePaymentMethod, { message: "Select an advance payment method", path: ["advancePaymentMethod"] });

export const updateAdmissionSchema = z.strictObject({
  courseId: id.optional(), batchId: id.optional(), admissionDate: z.iso.datetime({ offset: true }).optional(), status: z.enum(["confirmed", "ongoing", "completed", "cancelled"]).optional(), notes: optional(2000), accommodation: z.boolean().optional(), feeBeforeDiscountPaise: z.number().int().nonnegative().safe().optional(), approvedDiscountPaise: z.number().int().nonnegative().safe().optional(),
}).refine((value) => Object.keys(value).length > 0)
  .refine((value) => !value.courseId || !!value.batchId, { message: "Select a batch for the new course", path: ["batchId"] });
