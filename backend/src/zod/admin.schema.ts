import { z } from "zod";

const money = (field: string) =>
  z.coerce.number({ invalid_type_error: `${field} must be a number` }).finite(`${field} must be a finite number`);

export const allocateBudgetBodySchema = z.object({
  budget: money("budget").int("budget must be a whole number").positive("budget is required and must be positive"),
  estimatedCost: money("estimatedCost").positive("estimatedCost is required"),
  materialCost: money("materialCost").optional(),
  labourCost: money("labourCost").optional(),
  equipmentCost: money("equipmentCost").optional(),
  transportCost: money("transportCost").optional(),
  miscellaneousCost: money("miscellaneousCost").optional(),
  duration: z.string().trim().min(1, "duration is required"),
  requiredSkills: z.array(z.string().trim().min(1, "skill name cannot be empty")).optional(),
});

export type AllocateBudgetBody = z.infer<typeof allocateBudgetBodySchema>;
