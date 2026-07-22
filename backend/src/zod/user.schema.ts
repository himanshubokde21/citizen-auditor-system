import { z } from "zod";
import { userRoles } from "@shared/schema";

export const updateRoleBodySchema = z.object({
  role: z.enum(userRoles),
});
