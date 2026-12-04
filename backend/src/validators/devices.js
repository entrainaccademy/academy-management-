import { z } from "zod";
const id = z.string().regex(/^[a-f\d]{24}$/i);
export const createDeviceSchema = z.strictObject({ name: z.string().trim().min(2).max(100) });
export const pairDeviceSchema = z.strictObject({ deviceId: z.string().regex(/^EA-DEV-[A-F0-9]{8}$/), pairingCode: z.string().min(10).max(20) });
export const assignDeviceSchema = z.strictObject({ enrollmentId: id });
