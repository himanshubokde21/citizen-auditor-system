import { z } from "zod";
import { FlagCategoriesEnum } from "@shared/schema";

export const flagReportBodySchema = z.object({
  category: z.enum(FlagCategoriesEnum.enumValues),
  reason: z.string().trim().min(10, "Reason must be at least 10 characters"),
});
