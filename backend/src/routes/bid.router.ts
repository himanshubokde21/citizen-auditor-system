import { Router } from "express";
import { isAuthenticated } from "../middlewares/auth.middleware";
import { acceptBid, getMyBids } from "../controllers/bid.controller";

const router = Router();

router.get("/mine", isAuthenticated, getMyBids);
router.post("/:bidId/accept", isAuthenticated, acceptBid);

export default router;
