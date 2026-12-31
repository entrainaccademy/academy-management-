import { Router } from "express";
import { listStudents, getStudent, createStudent, updateStudent, listAdmissions, listRegistrationBatches, listPaymentBatches, listFeedbackBatches, getAdmission, createAdmission, updateAdmission, resendAdmissionEmail } from "../controllers/admissions.js";
import { requireAuth, requirePermission } from "../middleware/auth.js";
import { deleteStudent, deleteAdmission, mergeStudent } from "../controllers/removals.js";
import { validateBody } from "../middleware/validate.js";
import { createStudentSchema, updateStudentSchema, createAdmissionSchema, updateAdmissionSchema } from "../validators/admissions.js";

export const studentsRouter = Router(); studentsRouter.use(requireAuth);
studentsRouter.get("/", requirePermission("students.read"), listStudents);
studentsRouter.get("/:id", requirePermission("students.read"), getStudent);
studentsRouter.post("/", requirePermission("students.manage"), validateBody(createStudentSchema), createStudent);
studentsRouter.patch("/:id", requirePermission("students.manage"), validateBody(updateStudentSchema), updateStudent);
studentsRouter.post("/:id/merge", requirePermission("students.manage"), mergeStudent);
studentsRouter.delete("/:id", requirePermission("students.manage"), deleteStudent);

export const admissionsRouter = Router(); admissionsRouter.use(requireAuth);
admissionsRouter.get("/", requirePermission("admissions.read"), listAdmissions);
admissionsRouter.get("/registration-batches", requirePermission("registrations.read"), listRegistrationBatches);
admissionsRouter.get("/payment-batches", requirePermission("payments.read"), listPaymentBatches);
admissionsRouter.get("/feedback-batches", requirePermission("feedback.read"), listFeedbackBatches);
admissionsRouter.get("/:id", requirePermission("admissions.read"), getAdmission);
admissionsRouter.post("/", requirePermission("admissions.manage"), validateBody(createAdmissionSchema), createAdmission);
admissionsRouter.patch("/:id", requirePermission("admissions.manage"), validateBody(updateAdmissionSchema), updateAdmission);
admissionsRouter.post("/:id/resend-email", requirePermission("admissions.manage"), resendAdmissionEmail);
admissionsRouter.delete("/:id", requirePermission("admissions.manage"), deleteAdmission);
