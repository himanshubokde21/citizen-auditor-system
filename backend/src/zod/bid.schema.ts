import { z } from "zod";

export const submitBidBodySchema = z.object({
  bidAmount: z.coerce.number().positive(),
  completionTime: z.string().min(1),
  notes: z.string().optional(),
});
