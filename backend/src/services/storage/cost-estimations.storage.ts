import { db } from "../../db/database";
import { estimatedCost } from "@shared/models/estimated-cost";
import { eq, desc } from "drizzle-orm";
import type { EstimatedCost } from "@shared/models/estimated-cost";

export async function getLatestCostEstimation(reportId: string | number): Promise<EstimatedCost | undefined> {
  const [estimation] = await db.select().from(estimatedCost)
    .where(eq(estimatedCost.reportId, String(reportId)))
    .orderBy(desc(estimatedCost.createdAt))
    .limit(1);
  return estimation;
}

export async function saveCostEstimation(data: Omit<typeof estimatedCost.$inferInsert, "id" | "createdAt" | "updatedAt">): Promise<EstimatedCost> {
  const [saved] = await db.insert(estimatedCost).values(data).returning();
  return saved;
}
