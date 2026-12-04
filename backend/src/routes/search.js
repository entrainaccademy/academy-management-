import { Router } from "express";
import { requireAuth, requirePermission } from "../middleware/auth.js";
import { search, reindex } from "../controllers/search.js";
const router = Router(); router.use(requireAuth);
router.get("/", requirePermission("search.use"), search);
router.post("/reindex", requirePermission("imports.manage"), reindex);
export default router;
