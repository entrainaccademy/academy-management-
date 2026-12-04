import { Router } from "express";
import { listStudents, getStudent, createStudent, updateStudent, listAdmissions, getAdmission, createAdmission, updateAdmission } from "../controllers/admissions.js";
import { requireAuth, requirePermission } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { createStudentSchema, updateStudentSchema, createAdmissionSchema, updateAdmissionSchema } from "../validators/admissions.js";

export const studentsRouter = Router(); studentsRouter.use(requireAuth);
studentsRouter.get("/", requirePermission("students.read"), listStudents);
studentsRouter.get("/:id", requirePermission("students.read"), getStudent);
studentsRouter.post("/", requirePermission("students.manage"), validateBody(createStudentSchema), createStudent);
studentsRouter.patch("/:id", requirePermission("students.manage"), validateBody(updateStudentSchema), updateStudent);

export const admissionsRouter = Router(); admissionsRouter.use(requireAuth);
admissionsRouter.get("/", requirePermission("admissions.read"), listAdmissions);
admissionsRouter.get("/:id", requirePermission("admissions.read"), getAdmission);
admissionsRouter.post("/", requirePermission("admissions.manage"), validateBody(createAdmissionSchema), createAdmission);
admissionsRouter.patch("/:id", requirePermission("admissions.manage"), validateBody(updateAdmissionSchema), updateAdmission);
