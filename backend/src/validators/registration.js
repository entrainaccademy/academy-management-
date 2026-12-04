import { z } from "zod";
export const saveRegistrationSchema = z.strictObject({ answers: z.record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.array(z.string())])), submit: z.boolean() });
