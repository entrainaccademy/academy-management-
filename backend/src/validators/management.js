import { z } from "zod";
import { PERMISSIONS } from "../constants/permissions.js";

const objectId = z.string().regex(/^[a-fA-F0-9]{24}$/);
const password = z.string().min(12).max(128).regex(/[A-Za-z]/).regex(/[0-9]/);

export const createUserSchema = z.strictObject({
  fullName: z.string().trim().min(2).max(120),
  email: z.email().max(254).transform((value) => value.trim().toLowerCase()),
  initialPassword: password,
  roles: z.array(objectId).min(1).max(10),
});

export const updateUserSchema = z.strictObject({
  fullName: z.string().trim().min(2).max(120).optional(),
  isActive: z.boolean().optional(),
  roles: z.array(objectId).min(1).max(10).optional(),
}).refine((value) => Object.keys(value).length > 0);

export const createRoleSchema = z.strictObject({
  key: z.string().trim().toLowerCase().regex(/^[a-z][a-z0-9_]{2,39}$/),
  name: z.string().trim().min(2).max(80),
  permissions: z.array(z.enum(PERMISSIONS)).max(PERMISSIONS.length),
});

export const updateRoleSchema = z.strictObject({
  name: z.string().trim().min(2).max(80).optional(),
  permissions: z.array(z.enum(PERMISSIONS)).max(PERMISSIONS.length).optional(),
}).refine((value) => Object.keys(value).length > 0);
