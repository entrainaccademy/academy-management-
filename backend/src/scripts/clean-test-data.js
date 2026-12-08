/**
 * Removes test data so the academy can start fresh.
 *
 *   node src/scripts/clean-test-data.js                 -> DRY RUN: only prints what would be deleted
 *   node src/scripts/clean-test-data.js --confirm       -> deletes students, admissions, payments, registration/feedback answers, enquiries, logs
 *   node src/scripts/clean-test-data.js --confirm --academic   -> also deletes courses and batches
 *
 * Always kept: staff users, roles, academy settings, registration/feedback forms, paired devices
 * (only their active registration sessions are cleared). Back up the database first (Atlas -> Backup / Export).
 */
import { connectDatabase, disconnectDatabase } from "../config/database.js";
import { Course, Batch, Student, Enrollment, Payment, Counter, FormResponse, RegistrationSession, AccessToken, AuditLog, Document, ImportJob, SearchRecord, Enquiry } from "../models/index.js";

const confirm = process.argv.includes("--confirm");
const academic = process.argv.includes("--academic");

const targets = [
  ["Students", Student, {}], ["Admissions", Enrollment, {}], ["Payments", Payment, {}], ["Registration / feedback answers", FormResponse, {}],
  ["Registration sessions", RegistrationSession, {}], ["Access links", AccessToken, {}], ["Enquiries", Enquiry, {}], ["Search index", SearchRecord, {}],
  ["Documents", Document, {}], ["Import jobs", ImportJob, {}], ["Audit logs", AuditLog, {}],
  ["ID counters (admission/student/payment numbers restart)", Counter, { key: { $regex: /^(ADM|STU|PAY):/ } }],
  ...(academic ? [["Batches", Batch, {}], ["Courses", Course, {}], ["Course/batch code counters", Counter, { key: { $regex: /^(COURSE|BATCH):/ } }]] : []),
];

if (!await connectDatabase()) { console.error("Could not connect to MongoDB. Check MONGODB_URI."); process.exit(1); }
try {
  console.info(confirm ? "DELETING:" : "DRY RUN (nothing is deleted). Add --confirm to delete:");
  for (const [label, model, filter] of targets) {
    const count = await model.countDocuments(filter);
    if (confirm && count) await model.deleteMany(filter);
    console.info(`  ${label}: ${count}${confirm ? " deleted" : ""}`);
  }
  console.info("Kept: staff users, roles, settings, forms, devices" + (academic ? "" : ", courses, batches") + ".");
} finally { await disconnectDatabase(); }
