import { Router } from "express";
import { createRole, listRoles, updateRole } from "../controllers/roles.js";
import { requireAuth, requirePermission } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { createRoleSchema, updateRoleSchema } from "../validators/management.js";
import { PERMISSIONS } from "../constants/permissions.js";

const router = Router();
router.use(requireAuth);
router.get("/", requirePermission("roles.read"), listRoles);
router.get("/catalog", requirePermission("roles.read"), (req, res) => res.json({ data: { permissions: PERMISSIONS }, error: null }));
router.post("/", requirePermission("roles.manage"), validateBody(createRoleSchema), createRole);
router.patch("/:id", requirePermission("roles.manage"), validateBody(updateRoleSchema), updateRole);
export default router;
