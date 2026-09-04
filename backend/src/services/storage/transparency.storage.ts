import { db } from "../../db/database";
import { transparencyProjects } from "@shared/models/transparency-projects";
import { contractors, admins } from "@shared/models/auth";
import { eq } from "drizzle-orm";
import { cache, TTL } from "../../cache/redis";
import type { InsertTransparencyProject, TransparencyProjectRow, ContractorStats, AdminStats } from "@shared/models/transparency-projects";

const KEY = { projects: () => "transparency:projects", contractors: () => "transparency:contractors", admins: () => "transparency:admins" };

function toNumber(value: string | number | null): number | null {
  if (value === null) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function calculateDelay(expected: string, actual: string | null): number | null {
  if (!actual) return null;
  return Math.round((new Date(actual).getTime() - new Date(expected).getTime()) / (1000 * 60 * 60 * 24));
}

export async function seedTransparencyProjects(projects: InsertTransparencyProject[]): Promise<void> {
  const [existing] = await db.select().from(transparencyProjects).limit(1);
  if (existing) return;
  for (const project of projects) await db.insert(transparencyProjects).values({ id: crypto.randomUUID(), ...project });
  await cache.flush("transparency:*");
}

export async function getTransparencyProjects(): Promise<TransparencyProjectRow[]> {
  const cached = await cache.get<TransparencyProjectRow[]>(KEY.projects());
  if (cached) return cached;

  const rows = await db.select({
    id: transparencyProjects.id,
    projectName: transparencyProjects.projectName,
    department: transparencyProjects.department,
    contractorId: transparencyProjects.contractorId,
    adminId: transparencyProjects.adminId,
    estimatedBudget: transparencyProjects.estimatedBudget,
    finalCost: transparencyProjects.finalCost,
    startDate: transparencyProjects.startDate,
    expectedCompletionDate: transparencyProjects.expectedCompletionDate,
    actualCompletionDate: transparencyProjects.actualCompletionDate,
    contractorName: contractors.contractorName,
    adminEmployeeId: admins.employeeId,
  })
    .from(transparencyProjects)
    .leftJoin(contractors, eq(transparencyProjects.contractorId, contractors.id))
    .leftJoin(admins, eq(transparencyProjects.adminId, admins.id));

  const result = rows.map((row): TransparencyProjectRow => {
    const estimatedBudget = toNumber(row.estimatedBudget) ?? 0;
    const finalCost = toNumber(row.finalCost);
    return {
      id: row.id,
      projectName: row.projectName,
      department: row.department,
      contractorId: row.contractorId,
      adminId: row.adminId,
      estimatedBudget: row.estimatedBudget,
      finalCost: row.finalCost,
      startDate: row.startDate,
      expectedCompletionDate: row.expectedCompletionDate,
      actualCompletionDate: row.actualCompletionDate,
      contractorName: row.contractorName || "N/A",
      adminName: row.adminEmployeeId || "City Administration",
      inflationPct: finalCost !== null && estimatedBudget > 0 ? ((finalCost - estimatedBudget) / estimatedBudget) * 100 : null,
      delayDays: calculateDelay(row.expectedCompletionDate, row.actualCompletionDate),
      reportStatus: null,
      aiEstimatedCost: null,
      materialCost: null,
      laborCost: null,
      storedInflationPct: null,
      inflationStatus: null,
      adminBudget: null,
    };
  });

  await cache.set(KEY.projects(), result, TTL.LONG);
  return result;
}

export async function getTransparencyContractorStats(): Promise<ContractorStats[]> {
  const cached = await cache.get<ContractorStats[]>(KEY.contractors());
  if (cached) return cached;
  const projects = await getTransparencyProjects();
  const map = new Map<string, { name: string; rows: TransparencyProjectRow[] }>();
  for (const p of projects) {
    if (!p.contractorId) continue;
    if (!map.has(p.contractorId)) map.set(p.contractorId, { name: p.contractorName, rows: [] });
    map.get(p.contractorId)!.rows.push(p);
  }
  const result = Array.from(map.entries()).map(([contractorId, { name, rows }]) => {
    const delays = rows.filter(r => r.delayDays !== null);
    const inflations = rows.filter(r => r.inflationPct !== null);
    return { contractorId, contractorName: name, totalProjects: rows.length, avgDelayDays: delays.length ? delays.reduce((s, r) => s + r.delayDays!, 0) / delays.length : 0, avgInflationPct: inflations.length ? inflations.reduce((s, r) => s + r.inflationPct!, 0) / inflations.length : 0 };
  });
  await cache.set(KEY.contractors(), result, TTL.LONG);
  return result;
}

export async function getTransparencyAdminStats(): Promise<AdminStats[]> {
  const cached = await cache.get<AdminStats[]>(KEY.admins());
  if (cached) return cached;
  const projects = await getTransparencyProjects();
  const map = new Map<string, { name: string; rows: TransparencyProjectRow[] }>();
  for (const p of projects) {
    if (!p.adminId) continue;
    if (!map.has(p.adminId)) map.set(p.adminId, { name: p.adminName, rows: [] });
    map.get(p.adminId)!.rows.push(p);
  }
  const result = Array.from(map.entries()).map(([adminId, { name, rows }]) => {
    const delays = rows.filter(r => r.delayDays !== null);
    const inflations = rows.filter(r => r.inflationPct !== null);
    return { adminId, adminName: name, supervisedProjects: rows.length, avgDelayDays: delays.length ? delays.reduce((s, r) => s + r.delayDays!, 0) / delays.length : 0, avgInflationPct: inflations.length ? inflations.reduce((s, r) => s + r.inflationPct!, 0) / inflations.length : 0 };
  });
  await cache.set(KEY.admins(), result, TTL.LONG);
  return result;
}
