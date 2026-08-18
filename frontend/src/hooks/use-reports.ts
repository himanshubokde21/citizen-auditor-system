import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";
import {
  InsertReport,
  UpdateReportStatusRequest,
  AssignContractorRequest,
  SubmitFeedbackRequest,
  GenerateReportRequest,
  Report
} from "@shared/schema";
import { apiJson, apiRequest, shouldContinuePolling, unwrapApiResponse } from "@/lib/queryClient";


export type PublicLedgerData = {
  reports: Report[];
  flagCounts: Record<string, number>;
};

export function usePublicLedger({ enabled = true }: { enabled?: boolean } = {}) {
  return useQuery<PublicLedgerData>({
    queryKey: [api.publicLedger.path],
    queryFn: async () => {
      return apiJson<PublicLedgerData>(api.publicLedger.path, undefined, ["PublicLedger"]);
    },
    enabled,
  });
}

// ─── Queries ─────────────────────────────────────────────────────────────────

export function useReports({ enabled = true }: { enabled?: boolean } = {}) {
  return useQuery<Report[]>({
    queryKey: [api.reports.list.path],
    queryFn: async () => {
      return apiJson<Report[]>(api.reports.list.path, undefined, ["AllReports"]);
    },
    enabled,
  });
}

export function useMyReports({ enabled = true }: { enabled?: boolean } = {}) {
  return useQuery<Report[]>({
    queryKey: [api.reports.listMyReports.path],
    queryFn: async () => {
      return apiJson<Report[]>(api.reports.listMyReports.path, undefined, ["MyReports"]);
    },
    enabled,
  });
}

export function useAvailableContracts({ enabled = true }: { enabled?: boolean } = {}) {
  return useQuery<Report[]>({
    queryKey: [api.reports.listAvailableContracts.path],
    queryFn: async () => {
      return apiJson<Report[]>(api.reports.listAvailableContracts.path, undefined, ["Contracts"]);
    },
    enabled,
    retry: false,
  });
}

export function useReport(id: string | null | undefined) {
  return useQuery<Report | null>({
    queryKey: [api.reports.get.path, id],
    queryFn: async () => {
      const url = buildUrl(api.reports.get.path, { id: id || "" });
      const res = await fetch(url, { credentials: "include" });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error("Failed to fetch report");
      return unwrapApiResponse<Report>(await res.json(), ["Report"]);
    },
    enabled: !!id,
  });
}

export type BlockchainVerification = {
  isValid: boolean;
  invalidBlocks: string[];
};

export function useBlockchainVerification() {
  return useQuery<BlockchainVerification>({
    queryKey: [api.reports.verifyBlockchain.path],
    queryFn: async () => {
      const res = await fetch(api.reports.verifyBlockchain.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to verify blockchain");
      return unwrapApiResponse<BlockchainVerification>(await res.json());
    },
  });
}

// Bids for a specific report (admin)
export function useReportBids(reportId: string | null) {
  return useQuery({
    queryKey: [api.bids.listForReport.path, reportId],
    queryFn: async () => {
      if (!reportId) return [];
      const url = buildUrl(api.bids.listForReport.path, { id: reportId });
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch bids");
      return unwrapApiResponse(await res.json(), ["Bids"]);
    },
    enabled: !!reportId,
  });
}

// Contractor's own bid on a specific contract
export function useMyBidOnContract(reportId: string | null) {
  return useQuery({
    queryKey: ["/api/reports/:id/bids/mine", reportId],
    queryFn: async () => {
      if (!reportId) return null;
      const res = await fetch(`/api/reports/${reportId}/bids/mine`, { credentials: "include" });
      if (!res.ok) return null;
      return unwrapApiResponse(await res.json(), ["Bid"]);
    },
    enabled: !!reportId,
  });
}

// Contractor's all bids across all contracts
export function useMyBids({ enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: [api.bids.myBids.path],
    queryFn: async () => {
      const res = await fetch(api.bids.myBids.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch bids");
      return unwrapApiResponse(await res.json(), ["ContractorBids"]);
    },
    enabled,
    retry: false,
  });
}

// ─── Mutations ───────────────────────────────────────────────────────────────

export function useCreateReport() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: InsertReport) => {
      return apiJson<Report>(api.reports.create.path, {
        method: "POST",
        body: JSON.stringify(data),
      }, ["Report"]);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.reports.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.reports.listMyReports.path] });
      toast({ title: "Report Submitted", description: "Your report has been added to the blockchain." });
    },
    onError: (err) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  });
}

export function useGenerateAiReport() {
  const { toast } = useToast();
  return useMutation({
    mutationFn: async (data: GenerateReportRequest) => {
      const res = await fetch(api.reports.generateAi.path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: data.chatContext }),
        credentials: "include",
      });
      if (!res.ok) throw new Error("AI Generation failed");
      return unwrapApiResponse(await res.json(), ["Report"]);
    },
    onError: (err) => {
      toast({ title: "AI Error", description: err.message, variant: "destructive" });
    }
  });
}

export function useUpdateReportStatus() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ id, status }: { id: string } & UpdateReportStatusRequest) => {
      const url = buildUrl(api.reports.updateStatus.path, { id });
      const res = await fetch(url, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
        credentials: "include",
      });
      if (!res.ok) throw new Error(await res.text());
      return unwrapApiResponse(await res.json(), ["Report"]);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.reports.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.reports.listAvailableContracts.path] });
      queryClient.invalidateQueries({ queryKey: [api.reports.listMyReports.path] });
      toast({ title: "Status Updated", description: "The report status has been updated." });
    },
  });
}

export function useAssignContractor() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ id, ...data }: { id: string } & AssignContractorRequest) => {
      const url = buildUrl(api.reports.assignContractor.path, { id });
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to assign contractor");
      return unwrapApiResponse(await res.json(), ["Report"]);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.reports.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.reports.listAvailableContracts.path] });
      queryClient.invalidateQueries({ queryKey: [api.reports.listMyReports.path] });
      toast({ title: "Contract Published", description: "Contract is now open for contractor bids." });
    },
  });
}

export function useSubmitFeedback() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ id, ...data }: { id: string } & SubmitFeedbackRequest) => {
      const url = buildUrl(api.reports.submitFeedback.path, { id });
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resolutionRating: data.resolutionRating ?? data.rating ?? 5,
          content: data.content ?? data.feedback ?? "No written feedback",
          adminRating: data.adminRating ?? data.rating ?? 5,
        }),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to submit feedback");
      return unwrapApiResponse(await res.json(), ["Report"]);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.reports.listMyReports.path] });
      toast({ title: "Feedback Submitted", description: "Thank you for rating the work." });
    },
  });
}

export function useSubmitBid() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ reportId, bidAmount, completionTime, notes }: {
      reportId: string;
      bidAmount: number;
      completionTime: string;
      notes?: string;
    }) => {
      const res = await apiRequest("POST", `/api/reports/${reportId}/bids`, { bidAmount, completionTime, statement: notes || "No additional notes" });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || "Failed to submit bid");
      }
      return unwrapApiResponse(await res.json(), ["Bid"]);
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: [api.reports.listAvailableContracts.path] });
      queryClient.invalidateQueries({ queryKey: ["/api/reports/:id/bids/mine", variables.reportId] });
      queryClient.invalidateQueries({ queryKey: [api.bids.myBids.path] });
      toast({ title: "Bid Submitted", description: "Your bid has been recorded on the blockchain ledger." });
    },
    onError: (err) => {
      toast({ title: "Bid Failed", description: err.message, variant: "destructive" });
    }
  });
}

export function useAcceptBid() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ bidId }: { bidId: string }) => {
      const res = await apiRequest("POST", `/api/bids/${bidId}/accept`);
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || "Failed to accept bid");
      }
      return unwrapApiResponse(await res.json(), ["Reports"]);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.reports.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.reports.listAvailableContracts.path] });
      queryClient.invalidateQueries({ queryKey: [api.bids.listForReport.path] });
      toast({ title: "Contractor Assigned", description: "Bid accepted. Contractor has been notified." });
    },
    onError: (err) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  });
}

export type TextTranslationResult = {
  originalText: string;
  languageCode: string;
  languageName: string;
  translatedText: string;
  alreadyEnglish: boolean;
  translationStatus?: "ok" | "pending";
};

export function useTranslateText() {
  return useMutation({
    mutationFn: async (text: string): Promise<TextTranslationResult> => {
      const res = await fetch("/api/reports/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Translation failed");
      return unwrapApiResponse(await res.json(), ["TranslatedData"]);
    },
  });
}

// ─── Corruption / Flags ──────────────────────────────────────────────────────

export function useFlagCounts({ enabled = true }: { enabled?: boolean } = {}) {
  return useQuery<Record<string, number>>({
    queryKey: ["/api/flags/counts"],
    queryFn: async () => {
      const res = await fetch("/api/flags/counts", { credentials: "include" });
      if (!res.ok) return {};
      return unwrapApiResponse(await res.json(), ["FlagCount"]);
    },
    enabled,
  });
}

export function useFlagReport() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ reportId, category, reason }: { reportId: string; category: string; reason: string }) => {
      const res = await apiRequest("POST", `/api/reports/${reportId}/flag`, { category, reason });
      if (res.status === 409) throw new Error("already_flagged");
      if (res.status === 422) {
        const err = await res.json();
        throw new Error(err.message || "inflation_too_low");
      }
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || "Failed to flag");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/flags/counts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/corruption-stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/reports"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/flags"] });
      toast({
        title: "Report Flagged — Under Investigation",
        description: "Flag recorded. The report is now Under Investigation pending admin review.",
      });
    },
    onError: (err) => {
      if (err.message === "already_flagged") {
        toast({ title: "Already Flagged", description: "You have already flagged this report.", variant: "destructive" });
      } else {
        toast({ title: "Flag Blocked", description: err.message, variant: "destructive" });
      }
    },
  });
}

type AdminFlagRow = { flag: { status: string }; report: Report };

export function useAdminFlags({ enabled = true }: { enabled?: boolean } = {}) {
  return useQuery<AdminFlagRow[]>({
    queryKey: ["/api/admin/flags"],
    queryFn: async () => apiJson<AdminFlagRow[]>("/api/admin/flags", undefined, ["FlagReports"]),
    enabled,
    refetchInterval: (query) => enabled && shouldContinuePolling(query.state.error) ? 15_000 : false,
  });
}

export function useApproveFlag() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: async (flagId: string) => {
      const res = await apiRequest("POST", `/api/admin/flags/${flagId}/approve`, {});
      if (!res.ok) throw new Error("Failed to approve");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/flags"] });
      queryClient.invalidateQueries({ queryKey: ["/api/reports"] });
      queryClient.invalidateQueries({ queryKey: ["/api/flags/counts"] });
      toast({ title: "Flag Approved", description: "Report has been cancelled and added to investigation queue." });
    },
    onError: () => toast({ title: "Error", description: "Failed to approve flag.", variant: "destructive" }),
  });
}

export function useDismissFlag() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  return useMutation({
    mutationFn: async (flagId: string) => {
      const res = await apiRequest("POST", `/api/admin/flags/${flagId}/dismiss`, {});
      if (!res.ok) throw new Error("Failed to dismiss");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/flags"] });
      queryClient.invalidateQueries({ queryKey: ["/api/reports"] });
      queryClient.invalidateQueries({ queryKey: ["/api/flags/counts"] });
      toast({ title: "Flag Dismissed", description: "Flag dismissed. Report restored to previous status." });
    },
    onError: () => toast({ title: "Error", description: "Failed to dismiss flag.", variant: "destructive" }),
  });
}

export function useCorruptionStats({ enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: ["/api/admin/corruption-stats"],
    queryFn: async () => {
      const res = await fetch("/api/admin/corruption-stats", { credentials: "include" });
      if (!res.ok) return null;
      return unwrapApiResponse(await res.json(), ["CorrptionStats"]);
    },
    enabled,
  });
}

export function useUpdateProgress() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ reportId, progressNote, status }: { reportId: string; progressNote?: string; status?: string }) => {
      const body: any = {};
      if (progressNote !== undefined) body.progressNote = progressNote;
      if (status !== undefined) body.status = status;
      
      const res = await apiRequest("PATCH", `/api/reports/${reportId}/progress`, body);
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || "Failed to update progress");
      }
      return unwrapApiResponse(await res.json(), ["Report"]);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.reports.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.reports.listMyReports.path] });
      toast({ title: "Progress Updated", description: "Progress note logged to the blockchain." });
    },
    onError: (err) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  });
}
