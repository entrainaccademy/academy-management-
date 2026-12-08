import { z } from "zod";
const id = z.string().regex(/^[a-f\d]{24}$/i);
const fieldSchema = z.strictObject({
  fieldId: z.string().trim().regex(/^[a-z][a-z0-9_]{0,59}$/),
  label: z.string().trim().min(1).max(160),
  description: z.string().trim().max(500).default(""), placeholder: z.string().trim().max(160).default(""),
  type: z.enum(["short_text", "long_text", "number", "email", "phone", "date", "dropdown", "radio", "checkbox", "multi_select", "rating", "section"]),
  required: z.boolean().default(false), order: z.number().int().nonnegative(),
  options: z.array(z.string().trim().min(1).max(120)).max(100).default([]),
  searchable: z.boolean().default(false),
  active: z.boolean().default(true),
}).refine((value) => !["dropdown", "radio", "multi_select"].includes(value.type) || value.options.length > 0);
const fields = z.array(fieldSchema).max(100).refine((items) => new Set(items.map((item) => item.fieldId)).size === items.length && new Set(items.map((item) => item.order)).size === items.length);
export const createFormSchema = z.strictObject({ type: z.enum(["registration", "feedback"]), title: z.string().trim().min(2).max(160), fields: fields.default([]), allCourses: z.boolean().default(false), courses: z.array(id).max(100).default([]), batches: z.array(id).max(100).default([]) });
export const updateFormSchema = z.strictObject({ title: z.string().trim().min(2).max(160).optional(), fields: fields.optional(), allCourses: z.boolean().optional(), courses: z.array(id).max(100).optional(), batches: z.array(id).max(100).optional(), status: z.enum(["draft", "archived"]).optional() }).refine((value) => Object.keys(value).length > 0);
