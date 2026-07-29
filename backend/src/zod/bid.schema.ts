import { z } from "zod";
import { insertBidSchema } from "@shared/schema";

export const submitBidBodySchema = insertBidSchema.pick({
  bidAmount: true,
  completionTime: true,
  statement: true,
});
