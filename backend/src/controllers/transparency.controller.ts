import type { Request, Response } from "express";
import { storage } from "../services/storage.service";
import { AsyncHandler } from "../utils/Asynchandler.util";
import { ApiResponse } from "../utils/ApiResponse.util";

export const getProjects = AsyncHandler(async (_req: Request, res: Response) => {
  const transparencyProjects = await storage.getTransparencyProjects();
  res
  .status(200)
  .json(
    new ApiResponse(200, {TransparencyProjects: transparencyProjects}, "Successfully fetched all transparency projects")
  );
})

export const getContractorStats = AsyncHandler(async (_req: Request, res: Response) => {
  const contracctorStats = await storage.getTransparencyContractorStats();
  res
  .status(200)
  .json(
    new ApiResponse(200, {ContractorStats: contracctorStats}, "Successfully fetched all contractor stats")
  );
})

export const getAdminStats = AsyncHandler(async (_req: Request, res: Response) => {
  const adminStats = await storage.getTransparencyAdminStats();
  res
  .status(200)
  .json(
    new ApiResponse(200, {AdminStats: adminStats}, "Successfully fetched all admin stats")
  );
})
