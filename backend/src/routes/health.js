import { Router } from "express";
import { databaseStatus } from "../config/database.js";

const router = Router();
router.get("/", (req, res) => { const database = databaseStatus(); res.status(database === "connected" ? 200 : 503).json({ data: { status: database === "connected" ? "ok" : "degraded", database }, error: null }); });
export default router;
