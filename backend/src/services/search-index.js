import { SearchRecord } from "../models/search.js";
import { Student, Enrollment } from "../models/students.js";
import { FormResponse } from "../models/forms.js";
import { Payment } from "../models/finance.js";

function tokensFor(text) { const tokens = new Set(); for (const word of text.toLowerCase().match(/[\p{L}\p{N}]+/gu) || []) for (let length = 2; length <= Math.min(word.length, 20); length++) tokens.add(word.slice(0, length)); return [...tokens].slice(0, 3000); }
export async function syncStudentSearch(studentId) {
  const student = await Student.findById(studentId).lean();
  if (!student || student.archivedAt) { await SearchRecord.deleteOne({ student: studentId }); return; }
  const enrollments = await Enrollment.find({ student: studentId }).populate("course", "name category").populate("batch", "name").lean();
  const fields = [{ source: "student", label: "Student name", value: student.fullName }, { source: "student", label: "Student ID", value: student.studentId }, { source: "student", label: "Primary phone", value: student.primaryPhone }];
  for (const [label, value] of [["Alternative phone", student.alternativePhone], ["Email", student.email], ["Address", student.address], ["District", student.district], ["State", student.state], ["Country", student.country], ["Student notes", student.notes]]) if (value) fields.push({ source: "student", label, value: String(value) });
  for (const enrollment of enrollments) {
    fields.push({ source: "admission", label: "Course", value: enrollment.course?.name || "" }, { source: "admission", label: "Batch", value: enrollment.batch?.name || "" }, { source: "admission", label: "Admission ID", value: enrollment.enrollmentId });
    if (enrollment.notes) fields.push({ source: "admission", label: "Admission notes", value: enrollment.notes });
    const responses = await FormResponse.find({ enrollment: enrollment._id, status: { $in: ["submitted", "verified"] } }).populate("formVersion", "fields").lean();
    for (const response of responses) {
      if (response.kind === "feedback" && enrollment.feedbackStatus !== "submitted") continue;
      const answers = response.answers instanceof Map ? Object.fromEntries(response.answers) : response.answers;
      for (const field of response.formVersion?.fields || []) if (field.searchable && answers[field.fieldId] !== undefined) fields.push({ source: response.kind, label: field.label, value: Array.isArray(answers[field.fieldId]) ? answers[field.fieldId].join(", ") : String(answers[field.fieldId]) });
    }
    const payments = await Payment.find({ enrollment: enrollment._id }).lean();
    const originals = new Map(payments.filter((payment) => payment.type !== "correction").map((payment) => [String(payment._id), payment]));
    const paid = payments.reduce((sum, payment) => sum + (payment.type === "payment" ? payment.amountPaise : payment.type === "refund" ? -payment.amountPaise : originals.get(String(payment.correctsPayment))?.type === "payment" ? -payment.amountPaise : payment.amountPaise), 0);
    const due = enrollment.feeBeforeDiscountPaise - enrollment.approvedDiscountPaise;
    fields.push({ source: "payment", label: "Payment status", value: paid <= 0 ? "Unpaid" : paid < due ? "Partially paid" : paid === due ? "Fully paid" : "Overpaid" });
  }
  const content = fields.map((field) => field.value).join(" ");
  await SearchRecord.updateOne({ student: studentId }, { $set: { studentId: student.studentId, studentName: student.fullName, primaryPhone: student.primaryPhone, alternativePhone: student.alternativePhone || "", email: student.email || "", courses: [...new Set(enrollments.map((item) => String(item.course?._id)).filter(Boolean))], batches: [...new Set(enrollments.map((item) => String(item.batch?._id)).filter(Boolean))], admissionCount: enrollments.length, fields: fields.filter((field) => field.value), content, tokens: tokensFor(content) } }, { upsert: true });
}

export async function refreshSearch(studentId) { try { await syncStudentSearch(studentId); } catch (error) { console.error("Search index update failed:", error.name); } }
