import mongoose from "mongoose";
import { env } from "./env.js";

export async function connectDatabase() {
  if (!env.mongoUri) { console.warn("MongoDB unavailable: MONGODB_URI is not configured"); return false; }
  try { await mongoose.connect(env.mongoUri, { serverSelectionTimeoutMS: 5000 }); console.info("MongoDB connected"); return true; }
  catch (error) { console.error("MongoDB connection failed:", error.name, error.code || ""); return false; }
}

export function databaseStatus() { return mongoose.connection.readyState === 1 ? "connected" : "unavailable"; }
export async function disconnectDatabase() { if (mongoose.connection.readyState !== 0) await mongoose.disconnect(); }
