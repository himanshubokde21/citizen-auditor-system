import type { Request, Response } from "express";
import { storage } from "../services/storage.service";
import { AsyncHandler } from "../utils/Asynchandler.util";
import { ApiError }from "../utils/ApiError.util";
import { ApiResponse } from "../utils/ApiResponse.util";

export const submitBid = AsyncHandler(async (req: Request, res: Response) => {
  const input = req.body;
  const contractorId = req.users?.id as string;
  const profile = await storage.getUserProfile(contractorId);
  const reportId = Number(req.params.id);

  if (profile?.role !== "contractor") throw new ApiError(403, "Contractor access required");

  const report = await storage.getReport(reportId);
  if (!report) throw new ApiError(400, "Report not found");
  if (report.status !== "Budget Allocated") throw new ApiError(400, "Contract not open for bids");

  const existing = await storage.getExistingBid(reportId, contractorId);
  if (existing) throw new ApiError(400, "You have already submitted a bid on this contract");

  const bid = await storage.submitBid({ ...input, reportId, contractorId });
  res
  .status(201)
  .json(
    new ApiResponse(201, {Bid: bid}, "Sccessfully Submitted the bid")
  );
})

export const listBidsForReport = AsyncHandler(async (req: Request, res: Response) => {
  if (req.users?.role !== "admin") throw new ApiError(403, "Admin access required");

  const reportID = Number(req.params.id)
  const bids = await storage.getBidsForReport(reportID);
  res
  .status(200)
  .json(
    new ApiResponse(200, {Bids: bids}, `Successfully Fetched all bids for report: ${reportID}`)
  );
})

export const acceptBid = AsyncHandler(async (req: Request, res: Response) => {
  const userId = req.users?.id as string;
  const profile = await storage.getUserProfile(userId);
  if (!profile || profile.role !== "admin") throw new ApiError(403, "Admin access required");

  const report = await storage.acceptBid(Number(req.params.bidId));
  res
  .status(200)
  .json(
    new ApiResponse(200, {Reports: report}, "Successfully accepted the bid")
  );
})

export const getMyBids = AsyncHandler(async (req: Request, res: Response) => {
  const contractorId = req.users?.id as string;
  const profile = await storage.getUserProfile(contractorId);
  if (profile?.role !== "contractor") throw new ApiError(403, "Contractor access required");

  const myBids = await storage.getMyBids(contractorId);
  res
  .status(200)
  .json(
    new ApiResponse(200, {ContractorBids: myBids}, `Successfully Fetched all the bid of contractor: ${contractorId}`)
  );
})

export const getMyBidForReport = AsyncHandler(async (req: Request, res: Response) => {
  const contractorId = req.users?.id as string;
  const profile = await storage.getUserProfile(contractorId);
  if (profile?.role !== "contractor") throw new ApiError(403, "Contractor access required");

  const bid = await storage.getExistingBid(Number(req.params.id), contractorId);
  res
  .status(200)
  .json(
    new ApiResponse(200, {Bid: bid}, `Successfully fetched Bids of contractor: ${contractorId}`)
  );
})
