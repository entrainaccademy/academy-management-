import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { AccessToken, Batch, Course, Counter, Document, Enrollment, FormResponse, FormVersion, Payment, Student } from "../src/models/index.js";

const id = () => new mongoose.Types.ObjectId();
const validStudent = (overrides = {}) => ({ studentId: "EA-2026-0001", fullName: "Sample Student", primaryPhone: "+91 98765 43210", ...overrides });
const validEnrollment = (overrides = {}) => ({ enrollmentId: "EN-2026-0001", student: id(), course: id(), batch: id(), admissionDate: new Date(), feeBeforeDiscountPaise: 100000, approvedDiscountPaise: 10000, ...overrides });

test("models register without a database connection", () => {
  assert.equal(mongoose.connection.readyState, 0);
  for (const name of ["Student", "Enrollment", "Course", "Batch", "Payment", "Counter", "Form", "FormVersion", "FormResponse", "RegistrationDevice", "RegistrationSession", "AccessToken", "Role", "User", "AuditLog", "Document", "Setting", "ImportJob"]) assert.ok(mongoose.model(name));
});

test("student phones normalize but are deliberately not unique", async () => {
  const first = new Student(validStudent());
  const second = new Student(validStudent({ studentId: "EA-2026-0002" }));
  assert.equal(first.primaryPhone, "919876543210");
  assert.equal(second.primaryPhone, first.primaryPhone);
  await first.validate();
  await second.validate();
  const phoneIndex = Student.schema.indexes().find(([fields]) => fields.primaryPhone === 1);
  assert.equal(phoneIndex[1].unique, undefined);
});

test("enrollment validates paise and discount while keeping separate statuses", async () => {
  const enrollment = new Enrollment(validEnrollment());
  assert.equal(enrollment.finalFeePaise, 90000);
  assert.equal(enrollment.registrationStatus, "pending");
  assert.equal(enrollment.feedbackStatus, "pending");
  await enrollment.validate();
  await assert.rejects(new Enrollment(validEnrollment({ feeBeforeDiscountPaise: 10.5 })).validate());
  await assert.rejects(new Enrollment(validEnrollment({ approvedDiscountPaise: 100001 })).validate());
  const activeIndex = Enrollment.schema.indexes().find(([fields]) => fields.student === 1 && fields.batch === 1);
  assert.equal(activeIndex[1].unique, true);
  assert.deepEqual(activeIndex[1].partialFilterExpression.status.$in, ["confirmed", "ongoing", "postponed"]);
});

test("course, batch, payment and counter reject invalid quantities", async () => {
  await assert.rejects(new Course({ code: "C1", name: "Course", standardFeePaise: 1.5 }).validate());
  await assert.rejects(new Batch({ batchId: "B1", name: "Batch", course: id(), startDate: new Date("2026-06-02"), endDate: new Date("2026-06-01"), capacity: 10 }).validate());
  await assert.rejects(new Payment({ paymentId: "P1", student: id(), enrollment: id(), amountPaise: 0, type: "payment", method: "cash", paymentDate: new Date(), recordedBy: id() }).validate());
  await assert.rejects(new Counter({ key: "student:2026", value: -1 }).validate());
});

test("form versions require unique stable field IDs and response revisions", async () => {
  const field = { fieldId: "purpose", label: "Purpose", type: "short_text", order: 0 };
  const version = new FormVersion({ form: id(), version: 1, publishedAt: new Date(), fields: [field, { ...field, label: "Duplicate", order: 1 }] });
  await assert.rejects(version.validate());
  const response = new FormResponse({ enrollment: id(), formVersion: id(), kind: "registration", revision: 1, answers: { purpose: "Business" } });
  await response.validate();
  assert.equal(response.answers.get("purpose"), "Business");
});

test("tokens cannot omit expiry and documents require an owner", async () => {
  await assert.rejects(new AccessToken({ enrollment: id(), purpose: "registration", tokenHash: "hash" }).validate());
  await assert.rejects(new Document({ objectKey: "private/key", mimeType: "application/pdf", sizeBytes: 12, uploadedBy: id() }).validate());
});
