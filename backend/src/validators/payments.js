import { z } from "zod";
const id = z.string().regex(/^[a-f\d]{24}$/i);
export const createPaymentSchema = z.strictObject({
  enrollmentId: id, amountPaise: z.number().int().positive().safe(),
  type: z.enum(["payment", "refund"]),
  method: z.enum(["cash", "upi", "bank_transfer", "card", "other"]),
  paymentDate: z.iso.datetime({ offset: true }),
  referenceNumber: z.string().trim().max(120).optional(), notes: z.string().trim().max(2000).optional(),
  idempotencyKey: z.uuid(),
});
export const editPaymentSchema = z.strictObject({
  amountPaise: z.number().int().positive().safe().optional(),
  method: z.enum(["cash", "upi", "bank_transfer", "card", "other"]).optional(),
  paymentDate: z.iso.datetime({ offset: true }).optional(),
  referenceNumber: z.string().trim().max(120).optional(),
  notes: z.string().trim().max(2000).optional(),
  reason: z.string().trim().min(5).max(2000),
}).refine((value) => ["amountPaise", "method", "paymentDate", "referenceNumber", "notes"].some((key) => value[key] !== undefined), { message: "Change at least one field." });
