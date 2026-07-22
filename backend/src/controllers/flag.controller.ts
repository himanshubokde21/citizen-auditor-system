import type { Request, Response } from "express";
import { storage } from "../services/storage.service";
import { AsyncHandler } from "../utils/Asynchandler.util";
import ApiError from "../utils/ApiError.util";
import { ApiResponse } from "../utils/ApiResponse.util";

export const flagReport = AsyncHandler(async (req: Request, res: Response) => {
  const reportId = Number(req.params.id);
  const userId = req.users?.id as string;
  const { category, reason } = req.body;

  const profile = await storage.getUserProfile(userId);
  if (profile?.role !== "citizen") throw new ApiError(400, "Only citizens can raise flags");

  if (!category || !reason) throw new ApiError(400, "Category and reason are required");
  if (reason.trim().length < 10) throw new ApiError(400, "Reason must be at least 10 characters");

  const alreadyFlagged = await storage.hasUserFlaggedReport(reportId, userId);
  if (alreadyFlagged) throw new ApiError(409, "You have already flagged this report");

  const result = await storage.flagReport(reportId, userId, category, reason.trim());
  if (result.blocked) return res.status(422).json({ message: result.blockReason, inflationPct: result.inflationPct });

  res.status(201).json(result.flag);
})

export const checkMyFlag = AsyncHandler(async (req: Request, res: Response) => {
  const reportId = Number(req.params.id);
  const userId = req.users?.id as string;
  const flagged = await storage.hasUserFlaggedReport(reportId, userId);
  res
  .status(200)
  .json(
    new ApiResponse(200, {FlagReport: flagged}, `Successfully fetched the flag report for user: ${userId}`)
  );
})

export const getFlagCounts = AsyncHandler(async (_req: Request, res: Response) => {
  const flagCount = await storage.getFlagCountsAll();
  res
  .status(200)
  .json(
    new ApiResponse(200, {FlagCount: flagCount}, "Successfully counted all flag reports")
  );
})
