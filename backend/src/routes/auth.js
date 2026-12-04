import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { login, me, logout, changePassword } from "../controllers/auth.js";
import { requireAuth } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { loginSchema, changePasswordSchema } from "../validators/auth.js";

const router = Router();
const loginLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: "draft-8", legacyHeaders: false,
  handler: (req, res) => res.status(429).json({ data: null, error: { code: "RATE_LIMITED", message: "Too many sign-in attempts. Try again later" } }),
});
router.post("/login", loginLimit, validateBody(loginSchema), login);
router.get("/me", requireAuth, me);
router.post("/logout", requireAuth, logout);
router.post("/change-password", requireAuth, validateBody(changePasswordSchema), changePassword);
export default router;
