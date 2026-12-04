import { randomBytes } from "node:crypto";
import { writeFile, unlink } from "node:fs/promises";
import mongoose from "mongoose";
import { z } from "zod";
import { env } from "../config/env.js";
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { Counter } from "../models/finance.js";
import { AuditLog, Role, User } from "../models/identity.js";
import { assertJwtConfigured, hashPassword } from "../services/auth.js";

const emailResult = z.email().safeParse(process.argv[2]);
if (!emailResult.success) throw new Error("Usage: npm run bootstrap:admin -- admin@example.com [Display Name]");
const email = emailResult.data.toLowerCase();
const fullName = process.argv[3]?.trim() || "Super Admin";
const passwordFile = process.env.BOOTSTRAP_PASSWORD_FILE;
if (fullName.length < 2 || fullName.length > 120) throw new Error("Display name must be 2–120 characters");
assertJwtConfigured();
if (!env.mongoUri || !await connectDatabase()) throw new Error("A working MongoDB connection is required");

try {
  await Promise.all([Counter.init(), Role.init(), User.init()]);
  const password = randomBytes(24).toString("base64url");
  const passwordHash = await hashPassword(password);
  if (passwordFile) await writeFile(passwordFile, password, { encoding: "utf8", mode: 0o600, flag: "wx" });
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      if (await User.countDocuments().session(session)) throw new Error("Bootstrap is only allowed before the first staff user exists");
      await Counter.create([{ key: "bootstrap:super_admin", value: 1 }], { session });
      const [role] = await Role.create([{ key: "super_admin", name: "Super Admin", permissions: ["*"], configurable: false }], { session });
      const [user] = await User.create([{ fullName, email, passwordHash, roles: [role._id], mustChangePassword: true }], { session });
      await AuditLog.create([{ actor: user._id, action: "staff.bootstrap", entityType: "User", entityId: user._id }], { session });
    });
  } catch (error) { if (passwordFile) await unlink(passwordFile); throw error; }
  finally { await session.endSession(); }
  if (passwordFile) process.stdout.write(`Super Admin created for ${email}. Temporary password saved locally; change it at first sign-in.\n`);
  else process.stdout.write(`Super Admin created for ${email}.\nTemporary password (shown once): ${password}\nSign in and change it immediately.\n`);
} finally { await disconnectDatabase(); }
