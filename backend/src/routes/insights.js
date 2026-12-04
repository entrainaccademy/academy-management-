import { Router } from "express";
import { requireAuth, requirePermission } from "../middleware/auth.js";
import { listAuditLogs, getReportsSummary } from "../controllers/insights.js";

export const auditRouter = Router();
auditRouter.get("/", requireAuth, requirePermission("audit.read"), listAuditLogs);

export const reportsRouter = Router();
reportsRouter.get("/summary", requireAuth, requirePermission("reports.read"), getReportsSummary);
