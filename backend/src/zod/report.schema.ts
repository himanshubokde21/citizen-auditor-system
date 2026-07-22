import { z } from "zod";
import { insertReportSchema } from "@shared/schema";

export const createReportBodySchema = insertReportSchema;
export const generateAiBodySchema = z.object({ prompt: z.string() });
export const updateStatusBodySchema = z.object({ status: z.string() });
export const assignContractorBodySchema = z.object({
  contractorId: z.string().optional(),
  budget: z.coerce.number().optional(),
  duration: z.string().optional(),
  requiredSkills: z.string().optional(),
});
export const submitFeedbackBodySchema = z.object({
  rating: z.coerce.number().min(1).max(5),
  feedback: z.string(),
});
export const updateProgressBodySchema = z.object({ progressNote: z.string().min(1) });
export const translateFreeTextBodySchema = z.object({ text: z.string().trim().min(1, "text is required") });
