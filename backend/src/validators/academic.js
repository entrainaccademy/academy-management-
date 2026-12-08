import { z } from "zod";

const id = z.string().regex(/^[a-f\d]{24}$/i);
const text = (max) => z.string().trim().min(1).max(max);
const optionalText = (max) => z.string().trim().max(max);
const date = z.iso.datetime({ offset: true });

export const createCourseSchema = z.strictObject({
  name: text(120), category: optionalText(80).optional(), description: optionalText(2000).optional(),
  duration: optionalText(80).optional(), durationDays: z.number().int().min(1).max(365).optional(), standardFeePaise: z.number().int().nonnegative().safe(), stayFeePaise: z.number().int().nonnegative().safe().optional(),
  isActive: z.boolean().optional(),
});
export const updateCourseSchema = createCourseSchema.partial().refine((value) => Object.keys(value).length > 0);

export const createBatchSchema = z.strictObject({
  name: text(120), course: id,
  startDate: date, endDate: date, sessionTiming: optionalText(120).optional(),
  capacity: z.number().int().positive().max(10000), trainerName: optionalText(120).optional(),
  location: optionalText(160).optional(), status: z.enum(["upcoming", "ongoing", "completed", "cancelled"]).optional(),
  notes: optionalText(2000).optional(),
}).refine((value) => new Date(value.endDate) >= new Date(value.startDate));
export const updateBatchSchema = z.strictObject({
  name: text(120).optional(), course: id.optional(), startDate: date.optional(), endDate: date.optional(),
  sessionTiming: optionalText(120).optional(), capacity: z.number().int().positive().max(10000).optional(),
  trainerName: optionalText(120).optional(), location: optionalText(160).optional(),
  status: z.enum(["upcoming", "ongoing", "completed", "cancelled"]).optional(), notes: optionalText(2000).optional(),
}).refine((value) => Object.keys(value).length > 0);
