import test from "node:test";
import assert from "node:assert/strict";
import { updateAdmissionSchema, createAdmissionSchema } from "../src/validators/admissions.js";

test("an admission's stay, fee and discount can be edited afterwards", () => {
  const result = updateAdmissionSchema.safeParse({ accommodation: true, feeBeforeDiscountPaise: 750000, approvedDiscountPaise: 50000 });
  assert.equal(result.success, true);
  assert.equal(updateAdmissionSchema.safeParse({}).success, false);
  assert.equal(updateAdmissionSchema.safeParse({ feeBeforeDiscountPaise: -1 }).success, false);
});

test("a new admission records whether the student needs accommodation", () => {
  const id = "a".repeat(24);
  const base = { existingStudentId: id, courseId: id, batchId: id, admissionDate: "2026-12-07T12:00:00+05:30", feeBeforeDiscountPaise: 500000, idempotencyKey: "6f1c1c5e-6d0e-4f3a-9a53-0d6a3f6f8a11" };
  assert.equal(createAdmissionSchema.parse(base).accommodation, false);
  assert.equal(createAdmissionSchema.parse({ ...base, accommodation: true }).accommodation, true);
  assert.equal(createAdmissionSchema.parse(base).advancePaymentPaise, 0);
  assert.equal(createAdmissionSchema.safeParse({ ...base, advancePaymentPaise: 10000, advancePaymentMethod: "upi" }).success, true);
  assert.equal(createAdmissionSchema.safeParse({ ...base, advancePaymentPaise: 10000 }).success, false);
  assert.equal(createAdmissionSchema.safeParse({ ...base, advancePaymentPaise: 500001, advancePaymentMethod: "cash" }).success, false);
});
