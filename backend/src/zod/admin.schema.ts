import { z } from "zod";

export const allocateBudgetBodySchema = z.object({
  budget: z.coerce.number().int().positive("budget is required and must be positive"),
  estimatedCost: z.coerce.number().positive("estimatedCost is required"),
  materialCost: z.coerce.number().optional(),
  labourCost: z.coerce.number().optional(),
  equipmentCost: z.coerce.number().optional(),
  transportCost: z.coerce.number().optional(),
  miscellaneousCost: z.coerce.number().optional(),
  duration: z.string().trim().min(1, "duration is required"),
  requiredSkills: z.array(z.string().min(1, "skill name cannot be empty")).optional(),
});
