import test from "node:test";
import assert from "node:assert/strict";
import { createEnquirySchema, updateEnquirySchema, convertEnquirySchema } from "../src/validators/enquiries.js";

const id = "a".repeat(24);

test("enquiry accepts details taken by staff, with several courses", () => {
  const result = createEnquirySchema.safeParse({ fullName: "Amina K", primaryPhone: "+91 98765 43210", place: "Kannur", idNumber: "1234 5678 9012", stay: true, interests: [{ course: id, batch: id }, { course: "b".repeat(24) }] });
  assert.equal(result.success, true);
  assert.equal(result.data.idNumber, "123456789012");
  assert.equal(result.data.interests.length, 2);
});

test("enquiry rejects a malformed Aadhaar, bad phone and unknown fields", () => {
  assert.equal(createEnquirySchema.safeParse({ fullName: "Amina", primaryPhone: "98765 43210", idNumber: "1234" }).success, false);
  assert.equal(createEnquirySchema.safeParse({ fullName: "Amina", primaryPhone: "abc" }).success, false);
  assert.equal(createEnquirySchema.safeParse({ fullName: "Amina", primaryPhone: "9876543210", status: "converted" }).success, false);
});

test("enquiries can be dropped or reopened but never marked converted by hand", () => {
  assert.equal(updateEnquirySchema.safeParse({ status: "dropped" }).success, true);
  assert.equal(updateEnquirySchema.safeParse({ status: "converted" }).success, false);
  assert.equal(convertEnquirySchema.safeParse({ studentId: id, enrollmentId: id }).success, true);
});
