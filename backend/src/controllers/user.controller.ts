import type { Request, Response } from "express";
import { storage } from "../services/storage.service";
import { getAuthUser } from "../auth/auth.service";
import { AsyncHandler } from "../utils/Asynchandler.util";
import { ApiResponse } from "../utils/ApiResponse.util";
import { userProfiles } from "@shared/schema";

export const getMe = AsyncHandler(async (req: Request, res: Response) => {
    const userId = req.users?.id as string;
    const user = await getAuthUser(userId);
    const profile = await storage.getUserProfile(userId);
    res
    .status(200)
    .json(
      new ApiResponse(200, {User: {user, profile}}, "Successfully fetched user profile")
    );
})

export const loginUser = AsyncHandler(async (req: Request, res: Response) => {
  const { email, password, selectedRole } = req.body
  const user = storage.getUserProfile(email, user.email)
}) 
