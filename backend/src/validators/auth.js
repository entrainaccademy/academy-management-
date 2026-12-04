import { z } from "zod";

export const loginSchema = z.strictObject({
  email: z.email().max(254).transform((value) => value.trim().toLowerCase()),
  password: z.string().min(1).max(128),
});

export const changePasswordSchema = z.strictObject({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(12).max(128).regex(/[A-Za-z]/).regex(/[0-9]/),
});
