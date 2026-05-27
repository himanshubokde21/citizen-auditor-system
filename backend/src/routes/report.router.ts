import { Router } from "express";
import { isAuthenticated } from "../middlewares/auth.middleware";
import {
  listReports,
  listMyReports,
  listAvailableContracts,
  getReport,
  createReport,
  updateStatus,
  assignContractor,
  submitFeedback,
  updateProgress,
  generateAi,
  translateFreeText,
  translateReport,
  verifyBlockchain,
} from "../controllers/report.controller";
import { submitBid, listBidsForReport, getMyBidForReport } from "../controllers/bid.controller";
import { flagReport, checkMyFlag } from "../controllers/flag.controller";

const router = Router();

// Order matters — specific paths before parameterised ones
router.get("/contracts", isAuthenticated, listAvailableContracts);
router.get("/me", isAuthenticated, listMyReports);
router.post("/generate", isAuthenticated, generateAi);
router.post("/translate", isAuthenticated, translateFreeText);

router.get("/", isAuthenticated, listReports);
router.post("/", isAuthenticated, createReport);

router.get("/:id", isAuthenticated, getReport);
router.patch("/:id/status", isAuthenticated, updateStatus);
router.post("/:id/assign", isAuthenticated, assignContractor);
router.post("/:id/feedback", isAuthenticated, submitFeedback);
router.patch("/:id/progress", isAuthenticated, updateProgress);
router.post("/:id/translate", isAuthenticated, translateReport);

// Bids (nested under report)
router.post("/:id/bids", isAuthenticated, submitBid);
router.get("/:id/bids", isAuthenticated, listBidsForReport);
router.get("/:id/bids/mine", isAuthenticated, getMyBidForReport);

// Flags (nested under report)
router.post("/:id/flag", isAuthenticated, flagReport);
router.get("/:id/flag/mine", isAuthenticated, checkMyFlag);

export default router;
