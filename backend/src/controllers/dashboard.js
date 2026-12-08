import { Enrollment } from "../models/students.js";
import { Batch } from "../models/academic.js";
import { Payment } from "../models/finance.js";
import { RegistrationDevice } from "../models/access.js";

const IST = "Asia/Kolkata";
const monthKey = (date) => new Intl.DateTimeFormat("en-CA", { timeZone: IST, year: "numeric", month: "2-digit" }).format(date);
const can = (req, permission) => req.staffUser.roles.some((role) => role?.permissions.includes("*") || role?.permissions.includes(permission));

function signed(payment, originals) {
  if (payment.type === "payment") return payment.amountPaise;
  if (payment.type === "refund") return -payment.amountPaise;
  return originals.get(String(payment.correctsPayment))?.type === "payment" ? -payment.amountPaise : payment.amountPaise;
}

export async function getDashboardSummary(req, res) {
  const now = new Date();
  const showMoney = can(req, "payments.read");
  const [enrollments, batches, payments, devices] = await Promise.all([
    Enrollment.find().sort({ admissionDate: -1, _id: -1 })
      .select("enrollmentId student course batch admissionDate status registrationStatus feedbackStatus feeBeforeDiscountPaise approvedDiscountPaise accommodation")
      .populate("student", "studentId fullName primaryPhone").populate("course", "name").populate("batch", "name startDate").lean(),
    Batch.find({ status: { $in: ["upcoming", "ongoing"] } }).sort({ startDate: 1 }).select("name startDate capacity status course").populate("course", "name").lean(),
    showMoney ? Payment.find().select("enrollment type amountPaise correctsPayment paymentDate").lean() : [],
    RegistrationDevice.find({ revokedAt: null }).select("lastSeenAt").lean(),
  ]);

  const live = enrollments.filter((entry) => entry.status !== "cancelled");
  const thisMonth = monthKey(now);
  const originals = new Map(payments.filter((payment) => payment.type !== "correction").map((payment) => [String(payment._id), payment]));
  const paidBy = new Map();
  let collectedThisMonth = 0;
  for (const payment of payments) {
    const amount = signed(payment, originals);
    paidBy.set(String(payment.enrollment), (paidBy.get(String(payment.enrollment)) || 0) + amount);
    if (monthKey(payment.paymentDate) === thisMonth) collectedThisMonth += amount;
  }
  const balanceOf = (entry) => entry.feeBeforeDiscountPaise - entry.approvedDiscountPaise - (paidBy.get(String(entry._id)) || 0);
  const owing = showMoney ? live.map((entry) => ({ entry, balance: balanceOf(entry) })).filter((row) => row.balance > 0).sort((a, b) => b.balance - a.balance) : [];

  const enrolledIn = (batch) => live.filter((entry) => String(entry.batch?._id) === String(batch._id)).length;

  const months = [];
  for (let back = 5; back >= 0; back -= 1) { const date = new Date(now); date.setUTCMonth(date.getUTCMonth() - back, 1); months.push(monthKey(date)); }
  const trend = months.map((month) => ({ month, admissions: live.filter((entry) => monthKey(entry.admissionDate) === month).length }));

  const pendingRegistration = live.filter((entry) => ["pending", "in_progress"].includes(entry.registrationStatus));
  const awaitingFeedback = live.filter((entry) => entry.status === "completed" && entry.feedbackStatus !== "submitted");

  res.json({ data: {
    asOf: now.toISOString(),
    showMoney,
    metrics: {
      admissionsThisMonth: live.filter((entry) => monthKey(entry.admissionDate) === thisMonth).length,
      activeStudents: live.filter((entry) => ["confirmed", "ongoing"].includes(entry.status)).length,
      pendingRegistrations: pendingRegistration.length,
      registrationsToReview: live.filter((entry) => ["submitted", "under_review", "correction_required"].includes(entry.registrationStatus)).length,
      awaitingFeedback: awaitingFeedback.length,
      collectedThisMonthPaise: showMoney ? collectedThisMonth : null,
      outstandingPaise: showMoney ? owing.reduce((sum, row) => sum + row.balance, 0) : null,
      studentsWithBalance: showMoney ? owing.length : null,
      devicesOnline: devices.filter((device) => device.lastSeenAt && now - new Date(device.lastSeenAt) < 120000).length,
      fillingNow: live.filter((entry) => entry.registrationStatus === "in_progress").length,
    },
    trend,
    batches: batches.slice(0, 3).map((batch) => ({ id: String(batch._id), name: batch.name, courseName: batch.course?.name || "", startDate: batch.startDate, status: batch.status, capacity: batch.capacity, enrolled: enrolledIn(batch) })),
  }, error: null });
}
