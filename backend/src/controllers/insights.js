import { AuditLog } from "../models/identity.js";
import { Enrollment, Student } from "../models/students.js";
import { Course, Batch } from "../models/academic.js";
import { Payment } from "../models/finance.js";

function escapeRegex(value) { return value.replace(/[.*+?^$(){}|[\]\\]/g, (char) => `\\${char}`); }

export async function listAuditLogs(req, res) {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 30));
  const filter = {};
  if (req.query.action) filter.action = new RegExp(`^${escapeRegex(String(req.query.action).slice(0, 60))}`, "i");
  if (req.query.entityType) filter.entityType = String(req.query.entityType).slice(0, 60);
  const [items, total] = await Promise.all([
    AuditLog.find(filter).sort({ occurredAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).populate("actor", "fullName email").lean(),
    AuditLog.countDocuments(filter),
  ]);
  res.json({ data: { page, limit, total, items: items.map((entry) => ({ id: String(entry._id), action: entry.action, entityType: entry.entityType, entityId: String(entry.entityId), summary: entry.summary || "", occurredAt: entry.occurredAt, actor: entry.actor ? { name: entry.actor.fullName, email: entry.actor.email } : null })) }, error: null });
}

function netPaid(payments) {
  const originals = new Map(payments.filter((p) => p.type !== "correction").map((p) => [String(p._id), p]));
  return payments.reduce((sum, p) => sum + (p.type === "payment" ? p.amountPaise : p.type === "refund" ? -p.amountPaise : originals.get(String(p.correctsPayment))?.type === "payment" ? -p.amountPaise : p.amountPaise), 0);
}

export async function getReportsSummary(req, res) {
  const [students, courses, batches, enrollments, payments] = await Promise.all([
    Student.countDocuments({ archivedAt: null }),
    Course.find().select("name isActive").lean(),
    Batch.find().select("name course capacity status").lean(),
    Enrollment.find().select("course batch status registrationStatus feeBeforeDiscountPaise approvedDiscountPaise admissionDate").lean(),
    Payment.find().select("enrollment type amountPaise correctsPayment paymentDate method").lean(),
  ]);
  const live = enrollments.filter((e) => e.status !== "cancelled");
  const byEnrollment = new Map();
  for (const p of payments) { const key = String(p.enrollment); if (!byEnrollment.has(key)) byEnrollment.set(key, []); byEnrollment.get(key).push(p); }
  const due = live.reduce((s, e) => s + e.feeBeforeDiscountPaise - e.approvedDiscountPaise, 0);
  const collected = live.reduce((s, e) => s + netPaid(byEnrollment.get(String(e._id)) || []), 0);
  const courseRows = courses.map((course) => {
    const rows = live.filter((e) => String(e.course) === String(course._id));
    return { id: String(course._id), name: course.name, isActive: course.isActive, admissions: rows.length, revenuePaise: rows.reduce((s, e) => s + netPaid(byEnrollment.get(String(e._id)) || []), 0) };
  }).sort((a, b) => b.admissions - a.admissions);
  const batchRows = batches.map((batch) => {
    const enrolled = live.filter((e) => String(e.batch) === String(batch._id)).length;
    return { id: String(batch._id), name: batch.name, status: batch.status, capacity: batch.capacity, enrolled };
  }).sort((a, b) => b.enrolled - a.enrolled);
  const months = new Map();
  for (const e of live) { const key = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit" }).format(e.admissionDate); months.set(key, (months.get(key) || 0) + 1); }
  const monthly = [...months.entries()].sort(([a], [b]) => a.localeCompare(b)).slice(-12).map(([month, admissions]) => ({ month, admissions }));
  const count = (field) => live.reduce((acc, e) => { acc[e[field]] = (acc[e[field]] || 0) + 1; return acc; }, {});
  res.json({ data: { totals: { students, admissions: live.length, cancelled: enrollments.length - live.length, duePaise: due, collectedPaise: collected, outstandingPaise: Math.max(0, due - collected) }, byCourse: courseRows, byBatch: batchRows, monthlyAdmissions: monthly, registrationStatus: count("registrationStatus") }, error: null });
}

