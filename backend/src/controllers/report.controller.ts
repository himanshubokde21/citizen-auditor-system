import type { Request, Response } from "express";
import { storage } from "../services/storage.service";
import { api } from "@shared/routes";
import { z } from "zod";
import { detectLanguage, translateText, getLanguageName, hasNonLatinCharacters } from "../services/translate.service";
import { generateContent } from "../services/ai.service";

export async function listReports(_req: Request, res: Response) {
  res.json(await storage.getAllReports());
}

export async function listMyReports(req: any, res: Response) {
  res.json(await storage.getReportsByUser(req.user.claims.sub));
}

export async function listAvailableContracts(_req: Request, res: Response) {
  res.json(await storage.getAvailableContracts());
}

export async function getReport(req: Request, res: Response) {
  const report = await storage.getReport(Number(req.params.id));
  if (!report) return res.status(404).json({ message: "Report not found" });
  res.json(report);
}

export async function createReport(req: any, res: Response) {
  try {
    const input = api.reports.create.input.parse(req.body);
    const userId = req.user.claims.sub;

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
    } catch { /* non-fatal */ }

    const report = await storage.createReport({
      ...input,
      area: displayArea,
      complaintType: displayComplaintType,
      description: displayDescription,
      userId,
      descriptionOriginal: originalDescription,
      descriptionTranslated: detectedLang !== "en" ? translatedDescription : null,
      languageCode: detectedLang,
    });
    res.status(201).json(report);
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message, field: err.errors[0].path.join(".") });
    res.status(500).json({ message: "Internal Server Error" });
  }
}

export async function updateStatus(req: Request, res: Response) {
  try {
    const input = api.reports.updateStatus.input.parse(req.body);
    const report = await storage.updateReportStatus(Number(req.params.id), input.status);
    res.status(200).json(report);
  } catch {
    res.status(400).json({ message: "Invalid request" });
  }
}

export async function assignContractor(req: Request, res: Response) {
  try {
    const input = api.reports.assignContractor.input.parse(req.body);
    const report = await storage.assignContractor(Number(req.params.id), input as any);
    res.status(200).json(report);
  } catch {
    res.status(400).json({ message: "Invalid request" });
  }
}

export async function submitFeedback(req: Request, res: Response) {
  try {
    const input = api.reports.submitFeedback.input.parse(req.body);
    const report = await storage.submitFeedback(Number(req.params.id), input);
    res.status(200).json(report);
  } catch {
    res.status(400).json({ message: "Invalid request" });
  }
}

export async function updateProgress(req: any, res: Response) {
  try {
    const input = api.reports.updateProgress.input.parse(req.body);
    const contractorId = req.user.claims.sub;
    const report = await storage.updateProgress(Number(req.params.id), contractorId, input.progressNote);
    res.status(200).json(report);
  } catch (err: any) {
    res.status(400).json({ message: err.message || "Invalid request" });
  }
}

export async function generateAi(req: Request, res: Response) {
  try {
    const { prompt } = api.reports.generateAi.input.parse(req.body);
    const aiPrompt = `You are a civic audit assistant.\n\nExtract details from the user's report into JSON format with these exact keys:\narea\ncomplaintType\ndescription\nestimatedImpact\nfundMisuseEstimate\n\nIf something is unclear, estimate reasonably.\n\nUser Report:\n${prompt}\n\nReturn ONLY valid JSON, no markdown.`;
    const response = await generateContent({ model: "gemini-2.5-flash", contents: aiPrompt });
    const text = (response.text || "{}").replace(/```json|```/g, "").trim();
    const data = JSON.parse(text);
    res.json({
      area: data.area || "Unknown",
      complaintType: data.complaintType || "General",
      description: data.description || prompt,
      estimatedImpact: data.estimatedImpact || "Medium",
      fundMisuseEstimate: data.fundMisuseEstimate || "None",
    });
  } catch (err) {
    console.error("AI Generation Error", err);
    res.status(500).json({ message: "Failed to generate report using AI." });
  }
}

export async function translateFreeText(req: any, res: Response) {
  try {
    const { text } = req.body;
    if (!text || typeof text !== "string" || !text.trim()) {
      return res.status(400).json({ message: "text is required" });
    }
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

    return res.json({ originalText: text.trim(), languageCode: detectedLang, languageName: langName, translatedText, alreadyEnglish: false, translationStatus });
  } catch {
    res.status(500).json({ message: "Translation failed" });
  }
}

export async function translateReport(req: any, res: Response) {
  try {
    const report = await storage.getReport(Number(req.params.id));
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
    await storage.updateReportTranslation(Number(req.params.id), {
      descriptionOriginal: originalText,
      descriptionTranslated: translated,
      languageCode: detectedLang,
    });

    res.json({
      translatedDescription: translated,
      originalDescription: originalText,
      languageCode: detectedLang,
      languageName: getLanguageName(detectedLang),
      alreadyEnglish: false,
      fromCache: false,
    });
  } catch (err) {
    console.error("Translation error", err);
    res.status(500).json({ message: "Translation failed" });
  }
}

export async function verifyBlockchain(_req: Request, res: Response) {
  const reports = await storage.getAllReports();
  reports.sort((a, b) => a.id - b.id);

  let isValid = true;
  const invalidBlocks: number[] = [];

  for (let i = 1; i < reports.length; i++) {
    if (reports[i].previousHash !== reports[i - 1].currentHash) {
      isValid = false;
      invalidBlocks.push(reports[i].id);
    }
  }

  res.json({ isValid, invalidBlocks });
}
