import { db } from "../../db/database";
import { transparencyProjects } from "@shared/models/transparency-projects";
import { reports } from "@shared/models/reports";
import { bids } from "@shared/models/bids";
import { users } from "@shared/models/auth";
import { eq, isNotNull, and } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { cache, TTL } from "../../cache/redis";
import type {
  InsertTransparencyProject,
  TransparencyProjectRow, ContractorStats, AdminStats,
} from "@shared/models/transparency-projects";
import { DEPARTMENT_MAP, REAL_PROJECT_STATUSES } from "../../constants/inflation";

const KEY = {
  projects:     () => "transparency:projects",
  contractors:  () => "transparency:contractors",
  admins:       () => "transparency:admins",
};

function parseDurationDays(duration: string | null): number {
  if (!duration) return 30;
  const s = duration.toLowerCase().trim();
  const num = parseFloat(s);
  if (isNaN(num)) return 30;
  if (s.includes("month")) return Math.round(num * 30);
  if (s.includes("week")) return Math.round(num * 7);
  if (s.includes("day")) return Math.round(num);
  return 30;
}

function addDays(date: Date, days: number): string {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d.toISOString().split("T")[0];
}

function toDateStr(d: Date | string): string {
  return new Date(d).toISOString().split("T")[0];
}

function getDept(type: string): string {
  const t = type.toLowerCase();
  for (const [key, val] of Object.entries(DEPARTMENT_MAP)) {
    if (t.includes(key)) return val;
  }
  return "Municipal Services";
}

function buildRow(r: {
  id: number; projectName: string; department: string;
  contractorId: string | null; adminId: string | null;
  estimatedBudget: number; finalCost: number | null;
  startDate: string; expectedCompletionDate: string;
  actualCompletionDate: string | null;
  contractorName: string; adminName: string;
  reportStatus?: string | null;
  aiEstimatedCost?: number | null;
  materialCost?: number | null;
  laborCost?: number | null;
  storedInflationPct?: number | null;
  inflationStatus?: string | null;
  adminBudget?: number | null;
}): TransparencyProjectRow {
  const inflationPct = r.finalCost != null
    ? ((r.finalCost - r.estimatedBudget) / r.estimatedBudget) * 100
    : null;
  const delayDays = r.actualCompletionDate
    ? Math.round(
        (new Date(r.actualCompletionDate).getTime() - new Date(r.expectedCompletionDate).getTime())
        / (1000 * 60 * 60 * 24)
      )
    : null;
  return {
    ...r, inflationPct, delayDays,
    reportStatus: r.reportStatus ?? null,
    aiEstimatedCost: r.aiEstimatedCost ?? null,
    materialCost: r.materialCost ?? null,
    laborCost: r.laborCost ?? null,
    storedInflationPct: r.storedInflationPct ?? null,
    inflationStatus: r.inflationStatus ?? null,
    adminBudget: r.adminBudget ?? null,
  };
}

export async function seedTransparencyProjects(projects: InsertTransparencyProject[]): Promise<void> {
  const [existing] = await db.select().from(transparencyProjects).limit(1);
  if (existing) return;
  for (const p of projects) await db.insert(transparencyProjects).values(p);
  await cache.flush("transparency:*");
}

export async function getTransparencyProjects(): Promise<TransparencyProjectRow[]> {
  const cached = await cache.get<TransparencyProjectRow[]>(KEY.projects());
  if (cached) return cached;

  const contractors = alias(users, "contractors");
  const admins = alias(users, "admins");

  const staticRows = await db.select({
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
    contractorFirstName: contractors.firstName,
    contractorLastName: contractors.lastName,
    contractorEmail: contractors.email,
    adminFirstName: admins.firstName,
    adminLastName: admins.lastName,
    adminEmail: admins.email,
  })
    .from(transparencyProjects)
    .leftJoin(contractors, eq(transparencyProjects.contractorId, contractors.id))
    .leftJoin(admins, eq(transparencyProjects.adminId, admins.id));

  const staticResult: TransparencyProjectRow[] = staticRows.map(r =>
    buildRow({
      id: r.id,
      projectName: r.projectName,
      department: r.department,
      contractorId: r.contractorId,
      adminId: r.adminId,
      estimatedBudget: r.estimatedBudget,
      finalCost: r.finalCost,
      startDate: r.startDate,
      expectedCompletionDate: r.expectedCompletionDate,
      actualCompletionDate: r.actualCompletionDate,
      contractorName: [r.contractorFirstName, r.contractorLastName].filter(Boolean).join(" ") || r.contractorEmail || "N/A",
      adminName: [r.adminFirstName, r.adminLastName].filter(Boolean).join(" ") || r.adminEmail || "N/A",
    })
  );

  const REAL_SET = new Set(REAL_PROJECT_STATUSES);
  const COMPLETED = new Set(["Work Completed", "Feedback Submitted"]);
  const contractorAlias = alias(users, "rpt_contractor");

  const reportRows = await db.select({
    id: reports.id,
    area: reports.area,
    complaintType: reports.complaintType,
    budget: reports.budget,
    duration: reports.duration,
    status: reports.status,
    contractorId: reports.contractorId,
    timestamp: reports.timestamp,
    contractorFirstName: contractorAlias.firstName,
    contractorLastName: contractorAlias.lastName,
    contractorEmail: contractorAlias.email,
    estimatedCost: reports.estimatedCost,
    materialCost: reports.materialCost,
    laborCost: reports.laborCost,
    inflationPercentage: reports.inflationPercentage,
    inflationStatus: reports.inflationStatus,
  })
    .from(reports)
    .leftJoin(contractorAlias, eq(reports.contractorId, contractorAlias.id))
    .where(and(isNotNull(reports.budget), isNotNull(reports.contractorId)));

  const acceptedBids = await db.select({ reportId: bids.reportId, bidAmount: bids.bidAmount })
    .from(bids).where(eq(bids.status, "accepted"));
  const bidMap = new Map<number, number>(acceptedBids.map(b => [b.reportId, b.bidAmount]));

  const reportResult: TransparencyProjectRow[] = reportRows
    .filter(r => REAL_SET.has(r.status))
    .map(r => {
      const startDate = toDateStr(r.timestamp);
      const durationDays = parseDurationDays(r.duration);
      const expectedCompletionDate = addDays(r.timestamp, durationDays);
      const actualCompletionDate = COMPLETED.has(r.status) ? addDays(r.timestamp, durationDays) : null;
      const finalCost = bidMap.get(r.id) ?? null;
      const contractorName = [r.contractorFirstName, r.contractorLastName].filter(Boolean).join(" ") || r.contractorEmail || "N/A";
      const aiBase = r.estimatedCost ?? r.budget!;
      return buildRow({
        id: 10000 + r.id,
        projectName: `${r.area} – ${r.complaintType}`,
        department: getDept(r.complaintType),
        contractorId: r.contractorId,
        adminId: null,
        estimatedBudget: aiBase,
        finalCost,
        startDate,
        expectedCompletionDate,
        actualCompletionDate,
        contractorName,
        adminName: "City Administration",
        reportStatus: r.status,
        aiEstimatedCost: r.estimatedCost ?? null,
        materialCost: r.materialCost ?? null,
        laborCost: r.laborCost ?? null,
        storedInflationPct: r.inflationPercentage ?? null,
        inflationStatus: r.inflationStatus ?? null,
        adminBudget: r.budget ?? null,
      });
    });

  const result = [...staticResult, ...reportResult];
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
  const result = Array.from(map.entries()).map(([id, { name, rows }]) => {
    const withDelay = rows.filter(r => r.delayDays != null);
    const withInflation = rows.filter(r => r.inflationPct != null);
    return {
      contractorId: id, contractorName: name, totalProjects: rows.length,
      avgDelayDays: withDelay.length ? withDelay.reduce((s, r) => s + r.delayDays!, 0) / withDelay.length : 0,
      avgInflationPct: withInflation.length ? withInflation.reduce((s, r) => s + r.inflationPct!, 0) / withInflation.length : 0,
    };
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
  const result = Array.from(map.entries()).map(([id, { name, rows }]) => {
    const withDelay = rows.filter(r => r.delayDays != null);
    const withInflation = rows.filter(r => r.inflationPct != null);
    return {
      adminId: id, adminName: name, supervisedProjects: rows.length,
      avgDelayDays: withDelay.length ? withDelay.reduce((s, r) => s + r.delayDays!, 0) / withDelay.length : 0,
      avgInflationPct: withInflation.length ? withInflation.reduce((s, r) => s + r.inflationPct!, 0) / withInflation.length : 0,
    };
  });
  await cache.set(KEY.admins(), result, TTL.LONG);
  return result;
}
