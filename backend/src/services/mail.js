import { Buffer } from "node:buffer";
import nodemailer from "nodemailer";
import PDFDocument from "pdfkit";
import { env } from "../config/env.js";
import { Student, Enrollment } from "../models/students.js";
import { Payment } from "../models/finance.js";
import { loadAcademyProfile } from "../controllers/settings.js";
import { ledger } from "../controllers/payments.js";
import { HttpError } from "../utils/http-error.js";

let transporter;
export function mailEnabled() { return !!(env.mail.user && env.mail.pass); }
function getTransporter() {
  transporter ||= nodemailer.createTransport({ host: env.mail.host, port: env.mail.port, secure: env.mail.port === 465, auth: { user: env.mail.user, pass: env.mail.pass } });
  return transporter;
}

const rupees = (paise) => `Rs. ${(paise / 100).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const day = (value) => new Date(value).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
const esc = (value) => String(value ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

function buildPdf(profile, title, number, rows, footer) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 50 });
    const chunks = [];
    doc.on("data", (chunk) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
    doc.fontSize(20).text(profile.academyName, { align: "center" });
    doc.fontSize(9).fillColor("#555");
    for (const line of [profile.address, [profile.phone, profile.email].filter(Boolean).join("  |  ")]) if (line) doc.text(line, { align: "center" });
    doc.moveDown(1.5).fillColor("#000").fontSize(16).text(title, { align: "center" });
    doc.fontSize(10).fillColor("#555").text(number, { align: "center" }).moveDown(1.5).fillColor("#000").fontSize(11);
    for (const [label, value] of rows) {
      const y = doc.y;
      doc.font("Helvetica-Bold").text(label, 50, y, { width: 190 });
      doc.font("Helvetica").text(String(value), 250, y, { width: 295 });
      doc.moveDown(0.5);
    }
    if (footer) doc.moveDown(2).fontSize(9).fillColor("#555").text(footer, 50, doc.y, { align: "center", width: 495 });
    doc.end();
  });
}

async function send({ to, subject, html, filename, pdf }) {
  try { await getTransporter().sendMail({ from: env.mail.from, to, subject, html, attachments: [{ filename, content: pdf, contentType: "application/pdf" }] }); } catch (error) { throw new HttpError(502, "MAIL_FAILED", `Could not send the email: ${error.message}`); }
}

/** Never throws: mail problems must not break an admission or payment. */
function safely(label, task) {
  if (!mailEnabled()) return;
  Promise.resolve().then(task).catch((error) => console.error(`[mail] ${label} failed: ${error.message}`));
}

function requireMail() { if (!mailEnabled()) throw new HttpError(503, "MAIL_NOT_CONFIGURED", "Email is not set up on the server"); }

/** Throws on any problem; used by the Resend button so staff see the reason. Returns the address mailed. */
export async function deliverAdmissionConfirmation(enrollmentId) {
  requireMail();
    const enrollment = await Enrollment.findById(enrollmentId).populate("course", "name").populate("batch", "name").lean();
    if (!enrollment) throw new HttpError(404, "NOT_FOUND", "Admission not found");
    const student = await Student.findById(enrollment.student).lean();
    if (!student?.email) throw new HttpError(400, "NO_EMAIL", "This student has no email address on record");
    const profile = await loadAcademyProfile();
    const payments = await Payment.find({ enrollment: enrollment._id }).lean();
    const money = ledger(enrollment, payments);
    const rows = [["Admission No.", enrollment.enrollmentId], ["Student", `${student.fullName} (${student.studentId})`], ["Course", enrollment.course?.name], ["Batch", enrollment.batch?.name], ["Admission date", day(enrollment.admissionDate)], ["Fee", rupees(enrollment.feeBeforeDiscountPaise)], ["Discount", rupees(enrollment.approvedDiscountPaise)], ["Final fee", rupees(money.finalFeePaise)], ["Paid so far", rupees(money.netPaidPaise)], ["Balance", rupees(money.outstandingPaise)]];
    const pdf = await buildPdf(profile, "Admission Confirmation", enrollment.enrollmentId, rows, profile.receiptFooter);
    await send({ to: student.email, subject: `Admission confirmed - ${enrollment.enrollmentId}`, filename: `${enrollment.enrollmentId}.pdf`, pdf, html: `<p>Dear ${esc(student.fullName)},</p><p>Your admission to <b>${esc(enrollment.course?.name)}</b> (${esc(enrollment.batch?.name)}) at ${esc(profile.academyName)} is confirmed. Your admission number is <b>${esc(enrollment.enrollmentId)}</b>.</p><p>The confirmation is attached as a PDF.</p><p>${esc(profile.academyName)}</p>` });
    return student.email;
}
export function sendAdmissionConfirmation(enrollmentId) {
  safely("admission confirmation", async () => { try { await deliverAdmissionConfirmation(enrollmentId); } catch (error) { if (error.code !== "NO_EMAIL") throw error; } });
}

export async function deliverPaymentReceipt(paymentId) {
  requireMail();
    const payment = await Payment.findById(paymentId).lean();
    if (!payment) throw new HttpError(404, "NOT_FOUND", "Payment not found");
    if (payment.type !== "payment") throw new HttpError(400, "VALIDATION_ERROR", "Receipts are only emailed for payments");
    const student = await Student.findById(payment.student).lean();
    if (!student?.email) throw new HttpError(400, "NO_EMAIL", "This student has no email address on record");
    const enrollment = await Enrollment.findById(payment.enrollment).populate("course", "name").populate("batch", "name").lean();
    const profile = await loadAcademyProfile();
    const money = ledger(enrollment, await Payment.find({ enrollment: enrollment._id }).lean());
    const rows = [["Receipt No.", payment.paymentId], ["Date", day(payment.paymentDate)], ["Received from", `${student.fullName} (${student.studentId})`], ["Admission No.", enrollment.enrollmentId], ["Course / Batch", `${enrollment.course?.name} / ${enrollment.batch?.name}`], ["Amount received", rupees(payment.amountPaise)], ["Payment method", payment.method.replace("_", " ")], ...(payment.referenceNumber ? [["Reference", payment.referenceNumber]] : []), ["Total paid", rupees(money.netPaidPaise)], ["Balance due", rupees(money.outstandingPaise)]];
    const pdf = await buildPdf(profile, "Payment Receipt", payment.paymentId, rows, profile.receiptFooter);
    await send({ to: student.email, subject: `Payment receipt - ${payment.paymentId}`, filename: `${payment.paymentId}.pdf`, pdf, html: `<p>Dear ${esc(student.fullName)},</p><p>We received <b>${esc(rupees(payment.amountPaise))}</b> towards admission ${esc(enrollment.enrollmentId)}. Your receipt <b>${esc(payment.paymentId)}</b> is attached as a PDF.</p><p>${esc(profile.academyName)}</p>` });
    return student.email;
}
export function sendPaymentReceipt(paymentId) {
  safely("payment receipt", async () => { try { await deliverPaymentReceipt(paymentId); } catch (error) { if (error.code !== "NO_EMAIL" && error.code !== "VALIDATION_ERROR") throw error; } });
}
