import type { Request, Response } from "express";
import type { AssignContractorRequest } from "@shared/models/reports";
import { storage } from "../services/storage.service";
import { detectLanguage, translateText, getLanguageName, hasNonLatinCharacters } from "../services/translate.service";
import { generateContent } from "../services/ai.service";
import { ApiError } from "../utils/ApiError.util";
import { ApiResponse } from "../utils/ApiResponse.util";
import { AsyncHandler } from "../utils/Asynchandler.util";
import { ensureReportCostEstimation } from "../services/cost-estimation-pipeline.service";

export const listReports = AsyncHandler(async (req: Request, res: Response) => {
  if (req.users?.role !== "admin") throw new ApiError(403, "Admin access required");

  const reports = await storage.getAllReports();
  res
  .status(200)
  .json(
    new ApiResponse(200, {AllReports: reports}, "Successfully fetched all reports")
  );
})

export const listMyReports = AsyncHandler(async (req: Request, res: Response) => {
  const reports = await storage.getReportsByUser(req.users?.id as string);
  res
  .status(200)
  .json(
    new ApiResponse(200, {MyReports: reports}, "Succesfully fetched reports for user")
  );
})

export const listAvailableContracts = AsyncHandler(async (req: Request, res: Response) => {
  if (req.users?.role !== "contractor") throw new ApiError(403, "Contractor access required");

  const contracts = await storage.getAvailableContracts();
  res
  .status(200)
  .json(
    new ApiResponse(200, {Contracts: contracts}, "Successfully fetched all contracts")
  );
})

export const getReport = AsyncHandler(async (req: Request, res: Response) => {
  const report = await storage.getReport(String(req.params.id));
  if (!report) return res.status(404).json({ message: "Report not found" });
  if (req.users?.role !== "admin") {
    const allowedReports = await storage.getReportsByUser(req.users?.id as string);
    if (!allowedReports.some((allowedReport) => String(allowedReport.id) === String(req.params.id))) {
      throw new ApiError(403, "Report access forbidden");
    }
  }
  res
  .status(200)
  .json(
    new ApiResponse(200, {Report: report}, "Successfully fetched report")
  );
})

export const createReport = AsyncHandler(async (req: Request, res: Response) => {
  if (req.users?.role !== "citizen") throw new ApiError(403, "Citizen access required");

  const input = req.body;
  const userId = req.users?.id as string;

  const originalDescription = input.description;
  let translatedDescription: string | null = null;
  let detectedLang = "en";
  let displayDescription = originalDescription;
  let displayArea = input.area;
  let displayComplaintType = input.complaintType;

  try {
    detectedLang = await detectLanguage(originalDescription);
    if (detectedLang !== "en") {
      [translatedDescription, displayArea, displayComplaintType] = await Promise.all([
        translateText(originalDescription, "English"),
        translateText(input.area, "English"),
        translateText(input.complaintType, "English"),
      ]);
      displayDescription = translatedDescription ?? originalDescription;
      displayArea = displayArea ?? input.area;
      displayComplaintType = displayComplaintType ?? input.complaintType;
    }
  } catch (error) {
    console.warn("[reports] Translation skipped:", error instanceof Error ? error.message : error);
  }

  const report = await storage.createReport({
    ...input,
    area: displayArea,
    complaintType: displayComplaintType,
    description: displayDescription,
    userId,
    descriptionOriginal: originalDescription,
    descriptionTranslated: detectedLang !== "en" ? translatedDescription : null,
    languageCode: detectedLang,
    images: input.images,
  });
  res
  .status(201)
  .json(
    new ApiResponse(201, {Report: report}, "Successfully created a report")
  );
})

export const updateStatus = AsyncHandler(async (req: Request, res: Response) => {
    if (req.users?.role !== "admin") throw new ApiError(403, "Admin access required");

    const input = req.body;
    const report = await storage.updateReportStatus(String(req.params.id), input.status);
    const costEstimate = input.status === "Admin Verified" || input.status === "report varified"
      ? await ensureReportCostEstimation(String(req.params.id))
      : null;
    res
    .status(200)
    .json(
      new ApiResponse(200, {Report: report, CostEstimate: costEstimate}, "Successfully updated the status of report")
    );
})

export const assignContractor = AsyncHandler(async (req: Request, res: Response) => {
  if (req.users?.role !== "admin") throw new ApiError(403, "Admin access required");

  const input: AssignContractorRequest = req.body;
  const report = await storage.assignContractor(String(req.params.id), input);
  res
  .status(200)
  .json(
    new ApiResponse(200, {Report: report}, "Successfully assigned the contractor")
  );
})

export const submitFeedback = AsyncHandler(async (req: Request, res: Response) => {
    if (req.users?.role !== "citizen") throw new ApiError(403, "Citizen access required");

    const input = req.body;
    const report = await storage.submitFeedback(String(req.params.id), input, req.users?.id as string);
    res
    .status(200)
    .json(
      new ApiResponse(200, {Report: report }, "Successfully submitted the feedback")
    );
})

export const updateProgress = AsyncHandler(async (req: Request, res: Response) => {
  if (req.users?.role !== "contractor") throw new ApiError(403, "Contractor access required");

  const input = req.body;
  const userId = req.users?.id as string;
  
  // Get the contractor ID from the user ID (users.id -> contractors.userId -> contractors.id)
  const profile = await storage.getUserById(userId);
  if (!profile || profile.role !== "contractor") throw new ApiError(403, "Contractor profile not found");
  
  // Find the contractor record for this user
  const contractorId = await storage.getContractorIdByUserId(userId);
  if (!contractorId) throw new ApiError(403, "Contractor record not found");
  
  const report = await storage.updateProgress(String(req.params.id), contractorId, input.progressNote, input.status);
  res
  .status(200)
  .json(
    new ApiResponse(200, {Report: report}, "Successully updated the progress")
  );
})

export const generateAi = AsyncHandler(async (req: Request, res: Response) => {
    if (req.users?.role !== "citizen") throw new ApiError(403, "Citizen access required");

    const { prompt } = req.body;
    const aiPrompt = `You are a civic audit assistant.\n\nExtract details from the user's report into JSON format with these exact keys:\narea\ncomplaintType\ndescription\nestimatedImpact\nfundMisuseEstimate\n\nIf something is unclear, estimate reasonably.\n\nUser Report:\n${prompt}\n\nReturn ONLY valid JSON, no markdown.`;
    const response = await generateContent({ model: "gemini-2.5-flash", contents: aiPrompt });
    const text = (response.text || "{}").replace(/```json|```/g, "").trim();
    const data = JSON.parse(text);
    res
    .status(200)
    .json(
      new ApiResponse(
        200, 
        {
          Report: 
            {
              area: data.area || "Unknown",
              complaintType: data.complaintType || "General",
              description: data.description || prompt,
              estimatedImpact: data.estimatedImpact || "Medium",
              fundMisuseEstimate: data.fundMisuseEstimate || "None",
            }
        },
        "Successfully created report"
      )
    );
})

export const translateFreeText = AsyncHandler(async (req: Request, res: Response) => {
  const { text } = req.body;
  const detectedLang = await detectLanguage(text.trim());
  const langName = getLanguageName(detectedLang);

  if (detectedLang === "en") {
    return res.json({ originalText: text.trim(), languageCode: "en", languageName: "English", translatedText: text.trim(), alreadyEnglish: true });
  }

  let translatedText = text.trim();
  let translationStatus: "ok" | "pending" = "ok";
  try {
    translatedText = await translateText(text.trim(), "English");
  } catch {
    translationStatus = "pending";
  }

  return res
  .status(200)
  .json(
    new ApiResponse(
      200,
      {
        TranslatedData: 
        { 
          originalText: text.trim(), 
          languageCode: detectedLang, 
          languageName: langName, 
          translatedText, 
          alreadyEnglish: false, 
          translationStatus 
        }
      },
      "Successfully translated the report data"
    )
  );
})

export const translateReport = AsyncHandler(async (req: Request, res: Response) => {
    const report = await storage.getReport(String(req.params.id));
    if (!report) return res.status(404).json({ message: "Report not found" });

    const originalText = report.descriptionOriginal || report.description;

    const cachedLangIsReliable =
      report.descriptionTranslated &&
      report.descriptionOriginal &&
      report.languageCode &&
      report.languageCode !== "en";

    const wronglyCachedAsEnglish =
      report.languageCode === "en" && hasNonLatinCharacters(originalText);

    if (cachedLangIsReliable && !wronglyCachedAsEnglish) {
      return res.json({
        translatedDescription: report.descriptionTranslated,
        originalDescription: report.descriptionOriginal,
        languageCode: report.languageCode,
        languageName: getLanguageName(report.languageCode!),
        alreadyEnglish: false,
        fromCache: true,
      });
    }

    const detectedLang = await detectLanguage(originalText);
    if (detectedLang === "en") {
      return res.json({ translatedDescription: originalText, originalDescription: originalText, languageCode: "en", languageName: "English", alreadyEnglish: true });
    }

    const translated = await translateText(originalText, "English");
    await storage.updateReportTranslation(String(req.params.id), {
      descriptionOriginal: originalText,
      descriptionTranslated: translated,
      languageCode: detectedLang,
    });

    res
    .status(200)
    .json(
      new ApiResponse(
        200,
        {
          TranslatedReportData: 
          {
            translatedDescription: translated,
            originalDescription: originalText,
            languageCode: detectedLang,
            languageName: getLanguageName(detectedLang),
            alreadyEnglish: false,
            fromCache: false,
          }
        },
        "Successully Translated the report data"
      )
    );
})


export const getPublicLedger = AsyncHandler(async (_req: Request, res: Response) => {
  const [reports, flagCounts] = await Promise.all([
    storage.getAllReports(),
    storage.getFlagCountsAll(),
  ]);

  res
  .status(200)
  .json(
    new ApiResponse(200, { PublicLedger: { reports, flagCounts } }, "Successfully fetched public ledger")
  );
})

export const verifyBlockchain = AsyncHandler(async (_req: Request, res: Response) => {
  const reports = await storage.getAllReports();
  reports.sort((a, b) => {
    const aTime = new Date(a.timestamp ?? a.createdAt ?? 0).getTime();
    const bTime = new Date(b.timestamp ?? b.createdAt ?? 0).getTime();
    if (aTime !== bTime) return aTime - bTime;
    return String(a.id).localeCompare(String(b.id));
  });

  let isValid = true;
  const invalidBlocks: string[] = [];

  for (let i = 0; i < reports.length; i++) {
    const report = reports[i];
    const hasCurrentHash = typeof report.currentHash === "string" && /^[a-f0-9]{64}$/i.test(report.currentHash);
    const hasValidPreviousHash = i === 0
      ? report.previousHash === "0" || report.previousHash === null
      : report.previousHash === reports[i - 1].currentHash;

    if (!hasCurrentHash || !hasValidPreviousHash) {
      isValid = false;
      invalidBlocks.push(String(report.id));
    }
  }

  res
  .status(200)
  .json(
    new ApiResponse(200, { isValid, invalidBlocks }, "Successfully Varified the blockchain")
  );
})
