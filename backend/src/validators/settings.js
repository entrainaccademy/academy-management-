import { z } from "zod";
const optional = (max) => z.string().trim().max(max).default("");
export const academyProfileSchema = z.strictObject({
  academyName: z.string().trim().min(2).max(120),
  address: optional(300),
  phone: optional(40),
  email: z.union([z.literal(""), z.email().max(120)]).default(""),
  receiptFooter: optional(300),
});
