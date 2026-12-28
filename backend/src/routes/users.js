import { Router } from "express";
import { createUser, listUsers, listStaffDirectory, updateUser, resetUserPassword } from "../controllers/users.js";
import { requireAuth, requirePermission } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { createUserSchema, updateUserSchema } from "../validators/management.js";

const router = Router();
router.use(requireAuth);
router.get("/directory", listStaffDirectory);
router.get("/", requirePermission("users.read"), listUsers);
router.post("/", requirePermission("users.manage"), validateBody(createUserSchema), createUser);
router.patch("/:id", requirePermission("users.manage"), validateBody(updateUserSchema), updateUser);
router.post("/:id/reset-password", requirePermission("users.manage"), resetUserPassword);
export default router;
