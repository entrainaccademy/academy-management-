import { Router } from "express";
import { requireAuth, requirePermission } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { academyProfileSchema } from "../validators/settings.js";
import { getAcademyProfile, updateAcademyProfile } from "../controllers/settings.js";

const router = Router();
router.use(requireAuth);
router.get("/academy", getAcademyProfile);
router.put("/academy", requirePermission("settings.manage"), validateBody(academyProfileSchema), updateAcademyProfile);
export default router;
