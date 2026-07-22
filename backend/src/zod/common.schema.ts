import { z } from "zod";

const idStringSchema = z.string().regex(/^\d+$/, "Invalid id");

export const emptyBodySchema = z.object({}).passthrough().optional();
export const emptyQuerySchema = z.object({}).passthrough().optional();

export const numericIdParamSchema = z.object({
  id: idStringSchema,
});

export const reportIdParamSchema = z.object({
  reportId: idStringSchema,
});

export const bidIdParamSchema = z.object({
  bidId: idStringSchema,
});
