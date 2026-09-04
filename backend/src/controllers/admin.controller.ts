import type { Request, Response } from "express";
import { storage } from "../services/storage.service";
import { getLatestCostEstimation } from "../services/storage/cost-estimations.storage";
import { INFLATION_THRESHOLD_PCT, INFLATION_STATUS_FLAGGED, INFLATION_STATUS_NORMAL } from "../constants/inflation";
import { ApiResponse } from "../utils/ApiResponse.util";
import { ApiError } from "../utils/ApiError.util";
import { AsyncHandler } from "../utils/Asynchandler.util";
import type { AllocateBudgetBody } from "../zod/admin.schema";
import { BUDGET_ALLOCATED_STATUS } from "../services/storage/reports.storage";

export const allocateBudget = AsyncHandler(async (req: Request, res: Response) => {
    if (req.users?.role !== "admin") throw new ApiError(403, "Admin Only");
    const reportId = String(req.params.reportId);

    const { budget, estimatedCost, materialCost, labourCost, duration, requiredSkills } = req.body as AllocateBudgetBody;

    const existingReport = await storage.getReport(reportId);
    if (!existingReport) throw new ApiError(404, "Report not found");
    if (existingReport.status === BUDGET_ALLOCATED_STATUS || existingReport.contractorId) {
      throw new ApiError(409, "This report has already been published to the marketplace.");
    }

    // Validate that cost estimation exists
    const costEstimation = await getLatestCostEstimation(reportId);
    if (!costEstimation) {
      throw new ApiError(400, "Cost estimation is required before publishing. Please verify the report first.");
    }

    const inflationPercentage = ((budget - estimatedCost) / estimatedCost) * 100;
    const inflationStatus = inflationPercentage > INFLATION_THRESHOLD_PCT ? INFLATION_STATUS_FLAGGED : INFLATION_STATUS_NORMAL;

    const report = await storage.allocateBudget(reportId, {
      finalBudget: budget,
      estimatedCost,
      materialCost: materialCost ?? 0,
      labourCost: labourCost ?? 0,
      inflationPercentage,
      inflationStatus,
      duration,
      requiredSkills,
    });

    res
    .status(200)
    .json(
      new ApiResponse(200, {Reports: report, InflationPercentage: inflationPercentage, InflationStatus: inflationStatus }, `Successfully allocated budget for report ${reportId}`)
    )

})

export const getFlags = AsyncHandler(async (req: Request, res: Response) => {
    if (req.users?.role !== "admin") throw new ApiError(403, "Admin only");

    const flagReports = await storage.getAllFlagsWithReports()

    res
    .status(200)
    .json(
      new ApiResponse(200, {FlagReports: flagReports}, "Successfully fetch all flag reports")
    );
})

export const approveFlag = AsyncHandler(async (req: Request, res: Response) => {
    if (req.users?.role !== "admin") throw new ApiError(403, "Admin only");

    const approveFlag = await storage.approveFlag(String(req.params.id));
    res
    .status(200)
    .json(
      new ApiResponse(200, {ApproveFlag: approveFlag}, "Successfully approved flag")
    );
})

export const dismissFlag = AsyncHandler(async (req: Request, res: Response) => {
    if (req.users?.role !== "admin") throw new ApiError(403, "Admin only");
    await storage.dismissFlag(String(req.params.id));
    res
    .status(200)
    .json(
      new ApiResponse(200, {}, "Successfully dismissed the flag")
    );
})

export const getCorruptionStats = AsyncHandler(async (req: Request, res: Response) => {
    if (req.users?.role !== "admin") throw new ApiError(403, "Admin only");
    const corruptionStats = await storage.getCorruptionStats()
    res
    .status(200)
    .json(
      new ApiResponse(200, {CorrptionStats: corruptionStats}, "Successfully fetched all the corruption stats")
    );
})
