import { Router } from "express";
import { isAuthenticated } from "../middlewares/auth.middleware";
import { ApiResponse } from "../utils/ApiResponse.util";
import { AsyncHandler } from "../utils/Asynchandler.util";

const router = Router();

router.get("/me", isAuthenticated, AsyncHandler(async (req, res) => {
  return res.status(200).json(
    new ApiResponse(200, { User: { user: req.users, profile: req.users } }, "User profile fetched successfully"),
  );
}));

export default router;
