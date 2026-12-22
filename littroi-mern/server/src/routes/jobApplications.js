import { Router } from "express";
import {
  submitApplication,
  getApplications,
  updateApplicationStatus,
  deleteApplication
} from "../controllers/jobApplicationController.js";
import { authenticate } from "../middleware/auth.js";
import { authorize } from "../middleware/authorize.js";
import { contactLimiter } from "../middleware/rateLimiter.js";

const router = Router();

router.post("/", contactLimiter, submitApplication);
router.get("/", authenticate, authorize("admin"), getApplications);
router.put("/:id", authenticate, authorize("admin"), updateApplicationStatus);
router.delete("/:id", authenticate, authorize("admin"), deleteApplication);

export default router;
