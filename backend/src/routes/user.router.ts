import { Router } from "express";
import { isAuthenticated } from "../middlewares/auth.middleware";
import { getMe} from "../controllers/user.controller";
import { validateRequest, emptyQuerySchema} from "../zod";

const router = Router();

router.get("/me", isAuthenticated, validateRequest({ query: emptyQuerySchema }), getMe);

export default router;
