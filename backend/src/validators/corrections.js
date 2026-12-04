import { z } from "zod";
export const correctPaymentSchema = z.strictObject({ notes: z.string().trim().min(5).max(2000), idempotencyKey: z.uuid() });
