import { Router } from "express";
import { isAuthenticated } from "../middlewares/auth.middleware";
import { validateRequest, bidIdParamSchema, emptyQuerySchema } from "../zod";
import { acceptBid, getMyBids } from "../controllers/bid.controller";

const router = Router();

router.get("/mine", isAuthenticated, validateRequest({ query: emptyQuerySchema }), getMyBids);
router.post("/:bidId/accept", isAuthenticated, validateRequest({ params: bidIdParamSchema, query: emptyQuerySchema }), acceptBid);

export default router;
