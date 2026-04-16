import type { Express } from "express";
import { type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import { setupAuth, isAuthenticated, registerAuthRoutes, authStorage } from "./replit_integrations/auth";
import { seedDatabase } from "./seed";
import ai from "./ai";
import { detectLanguage, translateText, getLanguageName, hasNonLatinCharacters } from "./utils/translate";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  await seedDatabase();
  await setupAuth(app);
  registerAuthRoutes(app);

  // ─── User Profile ───────────────────────────────────────────────────────────

  app.get(api.users.me.path, isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await authStorage.getUser(userId);
      const profile = await storage.getUserProfile(userId);
      res.status(200).json({ user, profile: profile || null });
    } catch {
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
      if (error instanceof z.ZodError) return res.status(400).json({ message: error.errors[0].message });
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

  // ─── Reports ────────────────────────────────────────────────────────────────

  app.get(api.reports.list.path, isAuthenticated, async (_req, res) => {
    res.json(await storage.getAllReports());
  });

  app.get(api.reports.listMyReports.path, isAuthenticated, async (req: any, res) => {
    res.json(await storage.getReportsByUser(req.user.claims.sub));
  });

  app.get(api.reports.listAvailableContracts.path, isAuthenticated, async (_req, res) => {
    res.json(await storage.getAvailableContracts());
  });

  app.get(api.reports.get.path, isAuthenticated, async (req, res) => {
    const report = await storage.getReport(Number(req.params.id));
    if (!report) return res.status(404).json({ message: "Report not found" });
    res.json(report);
  });

  app.post(api.reports.create.path, isAuthenticated, async (req: any, res) => {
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
      } catch { /* non-fatal — complaint still saves */ }

      const report = await storage.createReport({
        ...input,
        area: displayArea,
        complaintType: displayComplaintType,
        // Main description field: show English if translated, else original
        description: displayDescription,
        userId,
        // Always preserve the original text
        descriptionOriginal: originalDescription,
        // Store translation only when the language is non-English
        descriptionTranslated: detectedLang !== "en" ? translatedDescription : null,
        languageCode: detectedLang,
      });
      res.status(201).json(report);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message, field: err.errors[0].path.join(".") });
      res.status(500).json({ message: "Internal Server Error" });
    }
  });

  app.patch(api.reports.updateStatus.path, isAuthenticated, async (req, res) => {
    try {
      const input = api.reports.updateStatus.input.parse(req.body);
      const report = await storage.updateReportStatus(Number(req.params.id), input.status);
      res.status(200).json(report);
    } catch {
      res.status(400).json({ message: "Invalid request" });
    }
  });

  app.post(api.reports.assignContractor.path, isAuthenticated, async (req, res) => {
    try {
      const input = api.reports.assignContractor.input.parse(req.body);
      const report = await storage.assignContractor(Number(req.params.id), input as any);
      res.status(200).json(report);
    } catch {
      res.status(400).json({ message: "Invalid request" });
    }
  });

  app.post(api.reports.submitFeedback.path, isAuthenticated, async (req, res) => {
    try {
      const input = api.reports.submitFeedback.input.parse(req.body);
      const report = await storage.submitFeedback(Number(req.params.id), input);
      res.status(200).json(report);
    } catch {
      res.status(400).json({ message: "Invalid request" });
    }
  });

  // Progress update by contractor
  app.patch(api.reports.updateProgress.path, isAuthenticated, async (req: any, res) => {
    try {
      const input = api.reports.updateProgress.input.parse(req.body);
      const contractorId = req.user.claims.sub;
      const report = await storage.updateProgress(Number(req.params.id), contractorId, input.progressNote);
      res.status(200).json(report);
    } catch (err: any) {
      res.status(400).json({ message: err.message || "Invalid request" });
    }
  });

  // ─── Admin: AI Budget Estimation ────────────────────────────────────────────

  app.get("/api/admin/report-estimate/:reportId", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const profile = await storage.getUserProfile(userId);
      if (profile?.role !== "admin") return res.status(403).json({ message: "Admin only" });

      const report = await storage.getReport(Number(req.params.reportId));
      if (!report) return res.status(404).json({ message: "Report not found" });

      const aiPrompt = `You are a government civil engineering cost estimator for India.

Analyze the following infrastructure complaint and provide a cost breakdown in Indian Rupees (₹).

Report Details:
- Area: ${report.area}
- Type: ${report.complaintType}
- Description: ${report.description}
- Estimated Impact: ${report.estimatedImpact}

Extract the work components required and estimate realistic costs in INR. Return ONLY valid JSON with this exact structure:
{
  "estimatedCost": <total cost as integer>,
  "materialCost": <material cost as integer>,
  "laborCost": <labor cost as integer>,
  "components": [
    { "name": "<component name>", "quantity": "<e.g. 50 sqm>", "unitCost": <integer>, "totalCost": <integer> }
  ],
  "assumptions": "<brief one-line note about assumptions made>"
}

Use realistic Indian market rates. Return ONLY valid JSON, no markdown.`;

      const response = await ai.models.generateContent({ model: "gemini-2.5-flash", contents: aiPrompt });
      const text = (response.text || "{}").replace(/```json|```/g, "").trim();
      const data = JSON.parse(text);

      res.json({
        estimatedCost: data.estimatedCost || 0,
        materialCost: data.materialCost || 0,
        laborCost: data.laborCost || 0,
        components: data.components || [],
        assumptions: data.assumptions || "",
      });
    } catch (err) {
      console.error("Budget estimation error", err);
      res.status(500).json({ message: "Failed to generate estimate" });
    }
  });

  app.post("/api/admin/allocate-budget/:reportId", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const profile = await storage.getUserProfile(userId);
      if (profile?.role !== "admin") return res.status(403).json({ message: "Admin only" });

      const { finalBudget, estimatedCost, materialCost, laborCost, duration, requiredSkills } = req.body;

      if (!finalBudget || finalBudget <= 0) {
        return res.status(400).json({ message: "finalBudget is required and must be positive" });
      }
      if (!estimatedCost || estimatedCost <= 0) {
        return res.status(400).json({ message: "estimatedCost is required" });
      }
      if (!duration || !requiredSkills) {
        return res.status(400).json({ message: "duration and requiredSkills are required" });
      }

      const inflationPercentage = ((finalBudget - estimatedCost) / estimatedCost) * 100;
      const inflationStatus = inflationPercentage > 10 ? "Under Investigation" : "Normal";

      const report = await storage.allocateBudget(Number(req.params.reportId), {
        finalBudget: Number(finalBudget),
        estimatedCost: Number(estimatedCost),
        materialCost: Number(materialCost) || 0,
        laborCost: Number(laborCost) || 0,
        inflationPercentage,
        inflationStatus,
        duration,
        requiredSkills,
      });

      res.json({ report, inflationPercentage, inflationStatus });
    } catch (err) {
      console.error("Budget allocation error", err);
      res.status(500).json({ message: "Failed to allocate budget" });
    }
  });

  // ─── AI Generation ──────────────────────────────────────────────────────────

  app.post(api.reports.generateAi.path, isAuthenticated, async (req, res) => {
    try {
      const { prompt } = api.reports.generateAi.input.parse(req.body);
      const aiPrompt = `You are a civic audit assistant.\n\nExtract details from the user's report into JSON format with these exact keys:\narea\ncomplaintType\ndescription\nestimatedImpact\nfundMisuseEstimate\n\nIf something is unclear, estimate reasonably.\n\nUser Report:\n${prompt}\n\nReturn ONLY valid JSON, no markdown.`;
      const response = await ai.models.generateContent({ model: "gemini-2.5-flash", contents: aiPrompt });
      const text = (response.text || "{}").replace(/```json|```/g, "").trim();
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
      res.status(500).json({ message: "Failed to generate report using AI." });
    }
  });

  // ─── Standalone Text Translation ─────────────────────────────────────────────
  // POST /api/reports/translate — detect language and translate any free-form text

  app.post("/api/reports/translate", isAuthenticated, async (req: any, res) => {
    try {
      const { text } = req.body;
      if (!text || typeof text !== "string" || !text.trim()) {
        return res.status(400).json({ message: "text is required" });
      }

      const detectedLang = await detectLanguage(text.trim());
      const langName = getLanguageName(detectedLang);

      if (detectedLang === "en") {
        return res.json({
          originalText: text.trim(),
          languageCode: "en",
          languageName: "English",
          translatedText: text.trim(),
          alreadyEnglish: true,
        });
      }

      let translatedText = text.trim();
      let translationStatus: "ok" | "pending" = "ok";
      try {
        translatedText = await translateText(text.trim(), "English");
      } catch {
        translationStatus = "pending";
      }

      return res.json({
        originalText: text.trim(),
        languageCode: detectedLang,
        languageName: langName,
        translatedText,
        alreadyEnglish: false,
        translationStatus,
      });
    } catch {
      res.status(500).json({ message: "Translation failed" });
    }
  });

  // ─── AI Translation ──────────────────────────────────────────────────────────

  app.post("/api/reports/:id/translate", isAuthenticated, async (req: any, res) => {
    try {

      const report = await storage.getReport(Number(req.params.id));
      if (!report) return res.status(404).json({ message: "Report not found" });

      const originalText = report.descriptionOriginal || report.description;

      // Use cached translation only when the stored language code is confirmed non-English.
      // If languageCode === "en" but the text contains non-Latin script characters, the
      // language was misdetected — bypass the cache and re-detect properly.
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

      // Re-detect language (fixes any previously misdetected "en" reports)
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

      const translated = await translateText(originalText, "English");
      // Persist corrected translation and language code back to the database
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
  });

  // ─── Bids ────────────────────────────────────────────────────────────────────

  // Contractor: submit a bid on a published contract
  app.post(api.bids.submit.path, isAuthenticated, async (req: any, res) => {
    try {
      const input = api.bids.submit.input.parse(req.body);
      const contractorId = req.user.claims.sub;
      const reportId = Number(req.params.id);

      const report = await storage.getReport(reportId);
      if (!report) return res.status(404).json({ message: "Report not found" });
      if (report.status !== "Budget Allocated") return res.status(400).json({ message: "Contract not open for bids" });

      const existing = await storage.getExistingBid(reportId, contractorId);
      if (existing) return res.status(400).json({ message: "You have already submitted a bid on this contract" });

      const bid = await storage.submitBid({ ...input, reportId, contractorId });
      res.status(201).json(bid);
    } catch (err) {
      if (err instanceof z.ZodError) return res.status(400).json({ message: err.errors[0].message });
      res.status(500).json({ message: "Failed to submit bid" });
    }
  });

  // List all bids for a specific report — accessible to all authenticated users (public transparency)
  app.get(api.bids.listForReport.path, isAuthenticated, async (req: any, res) => {
    try {
      const bids = await storage.getBidsForReport(Number(req.params.id));
      res.json(bids);
    } catch {
      res.status(500).json({ message: "Failed to fetch bids" });
    }
  });

  // Admin: accept a bid → assigns contractor
  app.post(api.bids.accept.path, isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const profile = await storage.getUserProfile(userId);
      if (!profile || profile.role !== "admin") return res.status(403).json({ message: "Admin access required" });

      const report = await storage.acceptBid(Number(req.params.bidId));
      res.json(report);
    } catch (err: any) {
      res.status(400).json({ message: err.message || "Failed to accept bid" });
    }
  });

  // Contractor: get their own bids (across all contracts)
  app.get(api.bids.myBids.path, isAuthenticated, async (req: any, res) => {
    try {
      const contractorId = req.user.claims.sub;
      const myBids = await storage.getMyBids(contractorId);
      res.json(myBids);
    } catch {
      res.status(500).json({ message: "Failed to fetch your bids" });
    }
  });

  // Check if contractor already bid on a specific report
  app.get("/api/reports/:id/bids/mine", isAuthenticated, async (req: any, res) => {
    try {
      const contractorId = req.user.claims.sub;
      const bid = await storage.getExistingBid(Number(req.params.id), contractorId);
      res.json(bid || null);
    } catch {
      res.status(500).json({ message: "Failed to check bid" });
    }
  });

  // ─── Transparency Analytics ──────────────────────────────────────────────────

  app.get("/api/transparency/projects", isAuthenticated, async (_req, res) => {
    try {
      res.json(await storage.getTransparencyProjects());
    } catch {
      res.status(500).json({ message: "Failed to fetch transparency projects" });
    }
  });

  app.get("/api/transparency/contractors", isAuthenticated, async (_req, res) => {
    try {
      res.json(await storage.getTransparencyContractorStats());
    } catch {
      res.status(500).json({ message: "Failed to fetch contractor stats" });
    }
  });

  app.get("/api/transparency/admins", isAuthenticated, async (_req, res) => {
    try {
      res.json(await storage.getTransparencyAdminStats());
    } catch {
      res.status(500).json({ message: "Failed to fetch admin stats" });
    }
  });

  // ─── Whistleblower / Flags ───────────────────────────────────────────────────

  // Citizens only can flag a report (once per report per user) — inflation-gated
  app.post("/api/reports/:id/flag", isAuthenticated, async (req: any, res) => {
    try {
      const reportId = Number(req.params.id);
      const userId = req.user.claims.sub;
      const { category, reason } = req.body;

      // Enforce citizen-only role
      const profile = await storage.getUserProfile(userId);
      if (profile?.role !== "citizen") {
        return res.status(403).json({ message: "Only citizens can raise flags" });
      }

      if (!category || !reason) {
        return res.status(400).json({ message: "Category and reason are required" });
      }
      if (reason.trim().length < 10) {
        return res.status(400).json({ message: "Reason must be at least 10 characters" });
      }

      const alreadyFlagged = await storage.hasUserFlaggedReport(reportId, userId);
      if (alreadyFlagged) {
        return res.status(409).json({ message: "You have already flagged this report" });
      }

      const result = await storage.flagReport(reportId, userId, category, reason.trim());

      if (result.blocked) {
        return res.status(422).json({ message: result.blockReason, inflationPct: result.inflationPct });
      }

      res.status(201).json(result.flag);
    } catch (err: any) {
      res.status(500).json({ message: err?.message || "Failed to submit flag" });
    }
  });

  // Check if the current user has flagged a report
  app.get("/api/reports/:id/flag/mine", isAuthenticated, async (req: any, res) => {
    const reportId = Number(req.params.id);
    const userId = req.user.claims.sub;
    const flagged = await storage.hasUserFlaggedReport(reportId, userId);
    res.json({ flagged });
  });

  // All flag counts (any authenticated user — citizens need this to see alert count)
  app.get("/api/flags/counts", isAuthenticated, async (_req, res) => {
    res.json(await storage.getFlagCountsAll());
  });

  // Admin-only: all flags with their associated reports
  app.get("/api/admin/flags", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const profile = await storage.getUserProfile(userId);
      if (profile?.role !== "admin") {
        return res.status(403).json({ message: "Admin only" });
      }
      res.json(await storage.getAllFlagsWithReports());
    } catch {
      res.status(500).json({ message: "Failed to fetch flags" });
    }
  });

  // Admin-only: approve a flag (mark report as Cancelled)
  app.post("/api/admin/flags/:id/approve", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const profile = await storage.getUserProfile(userId);
      if (profile?.role !== "admin") return res.status(403).json({ message: "Admin only" });
      await storage.approveFlag(Number(req.params.id));
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ message: err?.message || "Failed to approve flag" });
    }
  });

  // Admin-only: dismiss a flag (restore report status)
  app.post("/api/admin/flags/:id/dismiss", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const profile = await storage.getUserProfile(userId);
      if (profile?.role !== "admin") return res.status(403).json({ message: "Admin only" });
      await storage.dismissFlag(Number(req.params.id));
      res.json({ success: true });
    } catch (err: any) {
      res.status(500).json({ message: err?.message || "Failed to dismiss flag" });
    }
  });

  // Admin-only: full corruption stats
  app.get("/api/admin/corruption-stats", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const profile = await storage.getUserProfile(userId);
      if (profile?.role !== "admin") {
        return res.status(403).json({ message: "Admin only" });
      }
      res.json(await storage.getCorruptionStats());
    } catch {
      res.status(500).json({ message: "Failed to compute corruption stats" });
    }
  });

  // ─── Blockchain Verification ──────────────────────────────────────────────────

  app.get(api.reports.verifyBlockchain.path, async (_req, res) => {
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
  });

  return httpServer;
}
