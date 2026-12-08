import { Router } from "express";
import { listCourses, getCourse, createCourse, updateCourse, listBatches, getBatch, createBatch, updateBatch } from "../controllers/academic.js";
import { requireAuth, requirePermission } from "../middleware/auth.js";
import { deleteCourse, deleteBatch } from "../controllers/removals.js";
import { validateBody } from "../middleware/validate.js";
import { createCourseSchema, updateCourseSchema, createBatchSchema, updateBatchSchema } from "../validators/academic.js";

export const coursesRouter = Router();
coursesRouter.use(requireAuth);
coursesRouter.get("/", requirePermission("courses.read"), listCourses);
coursesRouter.get("/:id", requirePermission("courses.read"), getCourse);
coursesRouter.post("/", requirePermission("courses.manage"), validateBody(createCourseSchema), createCourse);
coursesRouter.patch("/:id", requirePermission("courses.manage"), validateBody(updateCourseSchema), updateCourse);
coursesRouter.delete("/:id", requirePermission("courses.manage"), deleteCourse);

export const batchesRouter = Router();
batchesRouter.use(requireAuth);
batchesRouter.get("/", requirePermission("batches.read"), listBatches);
batchesRouter.get("/:id", requirePermission("batches.read"), getBatch);
batchesRouter.post("/", requirePermission("batches.manage"), validateBody(createBatchSchema), createBatch);
batchesRouter.patch("/:id", requirePermission("batches.manage"), validateBody(updateBatchSchema), updateBatch);
batchesRouter.delete("/:id", requirePermission("batches.manage"), deleteBatch);
