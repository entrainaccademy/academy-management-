import test from "node:test";
import assert from "node:assert/strict";
import { academyProfileSchema } from "../src/validators/settings.js";

test("academy profile accepts a minimal valid payload and fills defaults", () => {
  const result = academyProfileSchema.safeParse({ academyName: "Entrain Academy" });
  assert.equal(result.success, true);
  assert.equal(result.data.address, "");
  assert.equal(result.data.email, "");
});

test("academy profile rejects short names, bad emails and unknown keys", () => {
  assert.equal(academyProfileSchema.safeParse({ academyName: "E" }).success, false);
  assert.equal(academyProfileSchema.safeParse({ academyName: "Entrain", email: "nope" }).success, false);
  assert.equal(academyProfileSchema.safeParse({ academyName: "Entrain", admin: true }).success, false);
});
