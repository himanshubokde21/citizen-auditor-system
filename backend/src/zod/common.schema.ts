import { z } from "zod";

export const uuidSchema = z.string().uuid("Invalid UUID");

export const emptyBodySchema = z.object({}).passthrough().optional();
export const emptyQuerySchema = z.object({}).passthrough().optional();

export const uuidIdParamSchema = z.object({
  id: uuidSchema,
});

export const numericIdParamSchema = uuidIdParamSchema;

export const reportIdParamSchema = z.object({
  reportId: uuidSchema,
});

export const bidIdParamSchema = z.object({
  bidId: uuidSchema,
});
