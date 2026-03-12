import type { Express } from "express";
import { type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { setupAuth, isAuthenticated, registerAuthRoutes, authStorage } from "./replit_integrations/auth";
import { seedDatabase } from "./seed";
import ai from "./ai"; // Gemini client
import { detectLanguage, translateText, getLanguageName } from "./utils/translate";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  // Seed the database with demo data
  await seedDatabase();

  // Setup authentication
  await setupAuth(app);
  registerAuthRoutes(app);

  // User profile
  app.get(api.users.me.path, isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await authStorage.getUser(userId);
      const profile = await storage.getUserProfile(userId);

      res.status(200).json({
        user,
        profile: profile || null
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Internal error" });
    }
  });

  app.post(api.users.updateRole.path, isAuthenticated, async (req: any, res) => {
    try {
      const input = api.users.updateRole.input.parse(req.body);
      const userId = req.user.claims.sub;

      await storage.setUserProfileRole(userId, input.role);

      res.status(200).json({ success: true });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }

      res.status(500).json({ message: "Internal error" });
    }
  });

  app.post("/api/users/reset-role", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      await storage.clearUserProfileRole(userId);

      res.status(200).json({ success: true });
    } catch {
      res.status(500).json({ message: "Internal error" });
    }
  });

  // Reports
  app.get(api.reports.list.path, isAuthenticated, async (req, res) => {
    const reports = await storage.getAllReports();
    res.json(reports);
  });

  app.get(api.reports.listMyReports.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const reports = await storage.getReportsByUser(userId);
    res.json(reports);
  });

  app.get(api.reports.listAvailableContracts.path, isAuthenticated, async (req, res) => {
    const contracts = await storage.getAvailableContracts();
    res.json(contracts);
  });

  app.get(api.reports.get.path, isAuthenticated, async (req, res) => {
    const report = await storage.getReport(Number(req.params.id));

    if (!report) {
      return res.status(404).json({ message: "Report not found" });
    }

    res.json(report);
  });

  app.post(api.reports.create.path, isAuthenticated, async (req: any, res) => {
    try {
      const input = api.reports.create.input.parse(req.body);
      const userId = req.user.claims.sub;

      // --- AI Translation ---
      const originalDescription = input.description;
      let translatedDescription = originalDescription;
      let detectedLang = "en";

      try {
        detectedLang = await detectLanguage(originalDescription);
        if (detectedLang !== "en") {
          translatedDescription = await translateText(originalDescription, "English");
        }
      } catch {
        // Translation failure is non-fatal; use original text
      }

      const report = await storage.createReport({
        ...input,
        description: translatedDescription,
        userId,
        descriptionOriginal: originalDescription,
        descriptionTranslated: detectedLang !== "en" ? translatedDescription : null,
        languageCode: detectedLang,
      });

      res.status(201).json(report);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join("."),
        });
      }

      res.status(500).json({ message: "Internal Server Error" });
    }
  });

  app.patch(api.reports.updateStatus.path, isAuthenticated, async (req, res) => {
    try {
      const input = api.reports.updateStatus.input.parse(req.body);

      const report = await storage.updateReportStatus(
        Number(req.params.id),
        input.status
      );

      res.status(200).json(report);
    } catch {
      res.status(400).json({ message: "Invalid request" });
    }
  });

  app.post(api.reports.assignContractor.path, isAuthenticated, async (req, res) => {
    try {
      const input = api.reports.assignContractor.input.parse(req.body);

      const report = await storage.assignContractor(
        Number(req.params.id),
        input as any
      );

      res.status(200).json(report);
    } catch {
      res.status(400).json({ message: "Invalid request" });
    }
  });

  app.post(api.reports.submitFeedback.path, isAuthenticated, async (req, res) => {
    try {
      const input = api.reports.submitFeedback.input.parse(req.body);

      const report = await storage.submitFeedback(
        Number(req.params.id),
        input
      );

      res.status(200).json(report);
    } catch {
      res.status(400).json({ message: "Invalid request" });
    }
  });

  // AI Generation (Gemini)
  app.post(api.reports.generateAi.path, isAuthenticated, async (req, res) => {
    try {
      const { prompt } = api.reports.generateAi.input.parse(req.body);

      const aiPrompt = `
You are a civic audit assistant.

Extract details from the user's report into JSON format with these keys:
area
complaintType
description
estimatedImpact
fundMisuseEstimate

If something is unclear, estimate reasonably.

User Report:
${prompt}

Return ONLY valid JSON.
`;

      const response = await ai.models.generateContent({
        model: "gemini-1.5-flash",
        contents: aiPrompt
      });

      const text = response.text || "{}";

      const data = JSON.parse(text);

      res.json({
        area: data.area || "Unknown",
        complaintType: data.complaintType || "General",
        description: data.description || prompt,
        estimatedImpact: data.estimatedImpact || "Medium",
        fundMisuseEstimate: data.fundMisuseEstimate || "None"
      });

    } catch (err) {
      console.error("AI Generation Error", err);

      res.status(500).json({
        message: "Failed to generate report using AI."
      });
    }
  });

  // AI Translation for a specific report
  app.post("/api/reports/:id/translate", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const profile = await storage.getUserProfile(userId);

      if (!profile || profile.role !== "admin") {
        return res.status(403).json({ message: "Admin access required" });
      }

      const report = await storage.getReport(Number(req.params.id));
      if (!report) {
        return res.status(404).json({ message: "Report not found" });
      }

      // Use the stored original text (before any translation), fall back to current description
      const originalText = report.descriptionOriginal || report.description;

      // If a reliable translation is already saved in the DB, return it from cache
      if (report.descriptionTranslated && report.descriptionOriginal && report.languageCode && report.languageCode !== "en") {
        return res.json({
          translatedDescription: report.descriptionTranslated,
          originalDescription: report.descriptionOriginal,
          languageCode: report.languageCode,
          languageName: getLanguageName(report.languageCode),
          fromCache: true,
        });
      }

      // Always run fresh detection — never trust stored "en" which may be a fallback default
      const detectedLang = await detectLanguage(originalText);

      if (detectedLang === "en") {
        return res.json({
          translatedDescription: originalText,
          originalDescription: originalText,
          languageCode: "en",
          languageName: "English",
          alreadyEnglish: true,
        });
      }

      // Translate to English
      const translated = await translateText(originalText, "English");

      // Save translation to DB so future requests use cache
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
        fromCache: false,
      });
    } catch (err) {
      console.error("Translation error", err);
      res.status(500).json({ message: "Translation failed" });
    }
  });

  // Admin
  app.get("/api/admin/complaints", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;

      const profile = await storage.getUserProfile(userId);

      if (!profile || profile.role !== "admin") {
        return res.status(403).json({
          message: "Admin access required"
        });
      }

      const reports = await storage.getAllReports();

      res.json(reports);
    } catch {
      res.status(500).json({ message: "Internal error" });
    }
  });

  // Blockchain verification
  app.get(api.reports.verifyBlockchain.path, async (req, res) => {
    const reports = await storage.getAllReports();

    reports.sort((a, b) => a.id - b.id);

    let isValid = true;
    let invalidBlocks: number[] = [];

    for (let i = 1; i < reports.length; i++) {
      const current = reports[i];
      const previous = reports[i - 1];

      if (current.previousHash !== previous.currentHash) {
        isValid = false;
        invalidBlocks.push(current.id);
      }
    }

    res.json({ isValid, invalidBlocks });
  });

  return httpServer;
}