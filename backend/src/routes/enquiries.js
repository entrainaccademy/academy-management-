import { Router } from "express";
import { requireAuth, requirePermission } from "../middleware/auth.js";
import { validateBody } from "../middleware/validate.js";
import { createEnquirySchema, updateEnquirySchema, convertEnquirySchema } from "../validators/enquiries.js";
import { deleteEnquiry } from "../controllers/removals.js";
import { listEnquiries, getEnquiry, createEnquiry, updateEnquiry, revealIdNumber, convertEnquiry, agreementData } from "../controllers/enquiries.js";

const router = Router();
router.use(requireAuth);
router.get("/", requirePermission("enquiries.read"), listEnquiries);
router.get("/agreement/:enrollmentId", requirePermission("admissions.read"), agreementData);
router.get("/:id", requirePermission("enquiries.read"), getEnquiry);
router.post("/", requirePermission("enquiries.manage"), validateBody(createEnquirySchema), createEnquiry);
router.patch("/:id", requirePermission("enquiries.manage"), validateBody(updateEnquirySchema), updateEnquiry);
router.get("/:id/id-number", requirePermission("enquiries.view_id"), revealIdNumber);
router.delete("/:id", requirePermission("enquiries.manage"), deleteEnquiry);
router.post("/:id/convert", requirePermission("admissions.manage"), validateBody(convertEnquirySchema), convertEnquiry);
export default router;
