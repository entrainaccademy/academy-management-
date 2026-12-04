import { Router } from "express";
import { getDashboardSummary } from "../controllers/dashboard.js";
import { requireAuth, requirePermission } from "../middleware/auth.js";

const router = Router();
router.get("/summary", requireAuth, requirePermission("dashboard.read"), getDashboardSummary);
export default router;
