import { z } from "zod";
export const reviewRegistrationSchema = z.strictObject({ status: z.enum(["under_review", "verified", "correction_required"]), notes: z.string().trim().max(2000).optional() });
