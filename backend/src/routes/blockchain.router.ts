import { Router } from "express";
import { verifyBlockchain } from "../controllers/report.controller";
import { validateRequest, emptyQuerySchema } from "../zod";

const router = Router();

router.get("/verify", validateRequest({ query: emptyQuerySchema }), verifyBlockchain);

export default router;
