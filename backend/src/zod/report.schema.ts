import { z } from "zod";
import { insertReportSchema, ReportStatusEnum } from "@shared/schema";
import { uuidSchema } from "./common.schema";

export const createReportBodySchema = insertReportSchema;
export const generateAiBodySchema = z.object({ prompt: z.string().trim().min(1, "prompt is required") });
export const updateStatusBodySchema = z.object({ status: z.enum(ReportStatusEnum.enumValues) });
export const assignContractorBodySchema = z.object({
  contractorId: uuidSchema.optional(),
  budget: z.coerce.number().int().nonnegative().optional(),
  duration: z.string().trim().min(1).optional(),
});
export const submitFeedbackBodySchema = z.object({
  resolutionRating: z.coerce.number().int().min(1).max(5),
  content: z.string().trim().min(1, "content is required"),
  adminRating: z.coerce.number().int().min(1).max(5),
});
export const updateProgressBodySchema = z.object({ progressNote: z.string().trim().min(1) });
export const translateFreeTextBodySchema = z.object({ text: z.string().trim().min(1, "text is required") });
