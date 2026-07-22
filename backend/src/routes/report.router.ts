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
import { validateRequest, numericIdParamSchema, emptyQuerySchema, createReportBodySchema, generateAiBodySchema, translateFreeTextBodySchema, updateStatusBodySchema, assignContractorBodySchema, submitFeedbackBodySchema, updateProgressBodySchema, submitBidBodySchema, flagReportBodySchema } from "../zod";

const router = Router();

// Order matters — specific paths before parameterised ones
router.get("/contracts", isAuthenticated, validateRequest({ query: emptyQuerySchema }), listAvailableContracts);
router.get("/me", isAuthenticated, validateRequest({ query: emptyQuerySchema }), listMyReports);
router.post("/generate", isAuthenticated, validateRequest({ body: generateAiBodySchema, query: emptyQuerySchema }), generateAi);
router.post("/translate", isAuthenticated, validateRequest({ body: translateFreeTextBodySchema, query: emptyQuerySchema }), translateFreeText);

router.get("/", isAuthenticated, validateRequest({ query: emptyQuerySchema }), listReports);
router.post("/", isAuthenticated, validateRequest({ body: createReportBodySchema, query: emptyQuerySchema }), createReport);

router.get("/:id", isAuthenticated, validateRequest({ params: numericIdParamSchema, query: emptyQuerySchema }), getReport);
router.patch("/:id/status", isAuthenticated, validateRequest({ params: numericIdParamSchema, body: updateStatusBodySchema, query: emptyQuerySchema }), updateStatus);
router.post("/:id/assign", isAuthenticated, validateRequest({ params: numericIdParamSchema, body: assignContractorBodySchema, query: emptyQuerySchema }), assignContractor);
router.post("/:id/feedback", isAuthenticated, validateRequest({ params: numericIdParamSchema, body: submitFeedbackBodySchema, query: emptyQuerySchema }), submitFeedback);
router.patch("/:id/progress", isAuthenticated, validateRequest({ params: numericIdParamSchema, body: updateProgressBodySchema, query: emptyQuerySchema }), updateProgress);
router.post("/:id/translate", isAuthenticated, validateRequest({ params: numericIdParamSchema, query: emptyQuerySchema }), translateReport);

// Bids (nested under report)
router.post("/:id/bids", isAuthenticated, validateRequest({ params: numericIdParamSchema, body: submitBidBodySchema, query: emptyQuerySchema }), submitBid);
router.get("/:id/bids", isAuthenticated, validateRequest({ params: numericIdParamSchema, query: emptyQuerySchema }), listBidsForReport);
router.get("/:id/bids/mine", isAuthenticated, validateRequest({ params: numericIdParamSchema, query: emptyQuerySchema }), getMyBidForReport);

// Flags (nested under report)
router.post("/:id/flag", isAuthenticated, validateRequest({ params: numericIdParamSchema, body: flagReportBodySchema, query: emptyQuerySchema }), flagReport);
router.get("/:id/flag/mine", isAuthenticated, validateRequest({ params: numericIdParamSchema, query: emptyQuerySchema }), checkMyFlag);

export default router;
