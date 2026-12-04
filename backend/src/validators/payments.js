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
