import { z } from "zod";

const imageInputSchema = z.object({
  mimeType: z.string(),
  data: z.string(),
}).passthrough();

export const runPipelineBodySchema = z.object({
  images: z.array(imageInputSchema).optional(),
  claimedCost: z.coerce.number().optional(),
}).passthrough();

export const stepVisionBodySchema = z.object({
  reportId: z.string().uuid(),
  images: z.array(imageInputSchema).optional(),
  additionalImages: z.array(imageInputSchema).optional(),
}).passthrough();

export const stepComponentsBodySchema = z.object({
  reportId: z.string().uuid(),
}).passthrough();

export const stepPricingAndSaveBodySchema = z.object({
  claimedCost: z.coerce.number().optional(),
}).passthrough();

export const getCostEstimationParamSchema = z.object({
  reportId: z.string().uuid(),
});
