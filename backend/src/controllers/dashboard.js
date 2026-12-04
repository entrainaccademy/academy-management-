import { Student, Enrollment } from "../models/students.js";
import { Course, Batch } from "../models/academic.js";

function monthStartInKolkata(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", year: "numeric", month: "numeric" }).formatToParts(date);
  const year = Number(parts.find((part) => part.type === "year").value);
  const month = Number(parts.find((part) => part.type === "month").value);
  return new Date(Date.UTC(year, month - 1, 1) - 330 * 60 * 1000);
}

export async function getDashboardSummary(req, res) {
  const now = new Date();
  const monthStart = monthStartInKolkata(now);
  const [students, admissions, admissionsThisMonth, activeCourses, upcomingBatchCount, pendingRegistrations, registrationsToReview, recentEnrollments, upcomingBatches] = await Promise.all([
    Student.countDocuments({ archivedAt: null }),
    Enrollment.countDocuments(),
    Enrollment.countDocuments({ admissionDate: { $gte: monthStart, $lte: now } }),
    Course.countDocuments({ isActive: true }),
    Batch.countDocuments({ status: "upcoming", startDate: { $gte: now } }),
    Enrollment.countDocuments({ status: { $ne: "cancelled" }, registrationStatus: { $in: ["pending", "in_progress"] } }),
    Enrollment.countDocuments({ status: { $ne: "cancelled" }, registrationStatus: { $in: ["submitted", "under_review", "correction_required"] } }),
    Enrollment.find().sort({ admissionDate: -1, _id: -1 }).limit(5).select("enrollmentId student course batch admissionDate status registrationStatus").populate("student", "studentId fullName").populate("course", "name").populate("batch", "name").lean(),
    Batch.find({ status: "upcoming", startDate: { $gte: now } }).sort({ startDate: 1 }).limit(5).select("batchId name course startDate capacity").populate("course", "name").lean(),
  ]);

  res.json({ data: {
    asOf: now.toISOString(),
    metrics: { students, admissions, admissionsThisMonth, activeCourses, upcomingBatches: upcomingBatchCount, pendingRegistrations, registrationsToReview },
    recentAdmissions: recentEnrollments.map((entry) => ({ id: String(entry._id), enrollmentId: entry.enrollmentId, studentName: entry.student?.fullName || "Student unavailable", studentId: entry.student?.studentId || null, courseName: entry.course?.name || "Course unavailable", batchName: entry.batch?.name || "Batch unavailable", admissionDate: entry.admissionDate, status: entry.status, registrationStatus: entry.registrationStatus })),
    upcomingBatchList: upcomingBatches.map((batch) => ({ id: String(batch._id), batchId: batch.batchId, name: batch.name, courseName: batch.course?.name || "Course unavailable", startDate: batch.startDate, capacity: batch.capacity })),
  }, error: null });
}
