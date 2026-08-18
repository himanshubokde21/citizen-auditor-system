import { z } from "zod";
import { ComplaintTypeEnum, ReportStatusEnum } from "@shared/schema";
import { uuidSchema } from "./common.schema";

const MAX_IMAGE_BASE64_CHARS = Math.ceil((5 * 1024 * 1024 * 4) / 3);

const reportImageSchema = z.object({
  data: z.string().trim().min(1, "image data is required").max(MAX_IMAGE_BASE64_CHARS, "Each image must be 5 MB or smaller"),
  mimeType: z.enum(["image/jpeg", "image/png", "image/webp"]),
});

const reportImagesSchema = z.preprocess((value) => {
  if (typeof value !== "string") return value;
  if (!value.trim()) return undefined;
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}, z.array(reportImageSchema).max(5, "A report can include at most 5 images").optional());

export const createReportBodySchema = z.object({
  area: z.string().trim().min(1, "area is required"),
  complaintType: z.enum(ComplaintTypeEnum.enumValues),
  description: z.string().trim().min(1, "description is required"),
  estimatedImpact: z.string().trim().min(1, "estimatedImpact is required"),
  fundMisuseEstimate: z.string().nullable().optional(),
  images: reportImagesSchema,
}).passthrough();
export const generateAiBodySchema = z.object({ prompt: z.string().trim().min(1, "prompt is required") });
const displayReportStatusSchema = z.enum([
  "Report Sent",
  "Received",
  "Admin Verified",
  "Budget Allocated",
  "Contractor Selected",
  "Work Started",
  "Work Completed",
  "Feedback Submitted",
]);

export const updateStatusBodySchema = z.object({
  status: z.union([z.enum(ReportStatusEnum.enumValues), displayReportStatusSchema]),
});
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
export const updateProgressBodySchema = z.object({ 
  progressNote: z.string().trim().min(1).optional(),
  status: z.string().optional()
});
export const translateFreeTextBodySchema = z.object({ text: z.string().trim().min(1, "text is required") });
