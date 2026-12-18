import { Router } from "express";
import { 
  submitContact, 
  getEnquiries, 
  markEnquiryAsRead, 
  updateEnquiryStatus, 
  deleteEnquiry 
} from "../controllers/contactController.js";
import { authenticate } from "../middleware/auth.js";
import { authorize } from "../middleware/authorize.js";
import { contactLimiter } from "../middleware/rateLimiter.js";

const router = Router();

router.post("/", contactLimiter, submitContact);
router.get("/", authenticate, authorize("admin"), getEnquiries);
router.get("/enquiries", authenticate, authorize("admin"), getEnquiries);
router.put("/enquiries/:id/read", authenticate, authorize("admin"), markEnquiryAsRead);
router.put("/:id", authenticate, authorize("admin"), updateEnquiryStatus);
router.delete("/:id", authenticate, authorize("admin"), deleteEnquiry);

export default router;

