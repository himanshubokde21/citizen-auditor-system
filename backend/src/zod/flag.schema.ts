import { z } from "zod";
import { FLAG_CATEGORIES } from "@shared/schema";

export const flagReportBodySchema = z.object({
  category: z.enum(FLAG_CATEGORIES),
  reason: z.string().min(10, "Reason must be at least 10 characters").transform((reason) => reason.trim()),
});
