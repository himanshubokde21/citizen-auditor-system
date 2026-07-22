import { z } from "zod";

export const allocateBudgetBodySchema = z.object({
  finalBudget: z.coerce.number().positive("finalBudget is required and must be positive"),
  estimatedCost: z.coerce.number().positive("estimatedCost is required"),
  materialCost: z.coerce.number().optional(),
  laborCost: z.coerce.number().optional(),
  duration: z.string().min(1, "duration and requiredSkills are required"),
  requiredSkills: z.string().min(1, "duration and requiredSkills are required"),
});
