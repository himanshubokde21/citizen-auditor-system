import { db } from "../../db/database";
import { costEstimations } from "@shared/models/cost-estimations";
import { eq, desc } from "drizzle-orm";
import type { CostEstimation } from "@shared/models/cost-estimations";

export async function getLatestCostEstimation(reportId: number): Promise<CostEstimation | undefined> {
  const [estimation] = await db.select().from(costEstimations)
    .where(eq(costEstimations.reportId, reportId))
    .orderBy(desc(costEstimations.createdAt))
    .limit(1);
  return estimation;
}

export async function saveCostEstimation(data: Omit<typeof costEstimations.$inferInsert, "id" | "createdAt">): Promise<CostEstimation> {
  const [saved] = await db.insert(costEstimations).values(data).returning();
  return saved;
}
