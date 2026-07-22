import type { Request, Response } from "express";
import { storage } from "../services/storage.service";
import { authStorage } from "../replit_integrations/auth";
import { api } from "@shared/routes";
import { z } from "zod";
import { AsyncHandler } from "../utils/Asynchandler.util";
import { ApiResponse } from "../utils/ApiResponse.util";

export const getMe = AsyncHandler(async (req: Request, res: Response) => {
    const userId = req.users?.id as string;
    const user = await authStorage.getUser(userId);
    const profile = await storage.getUserProfile(userId);
    res
    .status(200)
    .json(
      new ApiResponse(200, {User: {user, profile}}, "Successfully fetched user profile")
    );
})

export const updateRole = AsyncHandler(async (req: Request, res: Response) => {
  const input = api.users.updateRole.input.parse(req.body);
  const userId = req.users?.id as string;
  await storage.setUserProfileRole(userId, input.role);
  res
  .status(200)
  .json(
    new ApiResponse(200, { success: true }, "Successfully updated the role")
  );
})

export const resetRole = AsyncHandler(async (req: Request, res: Response) => {
  const userId = req.users?.id as string;
  await storage.clearUserProfileRole(userId);
  res.status(200).json({ success: true });
})
