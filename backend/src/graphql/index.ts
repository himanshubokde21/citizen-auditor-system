import { createYoga, createSchema } from "graphql-yoga";
import type { Request, Response } from "express";
import { storage } from "../services/storage.service";
import { getAllReports, getAvailableContracts, getReport, getReportsByUser } from "../services/storage/reports.storage";
import { getTransparencyProjects } from "../services/storage/transparency.storage";
import { getFlagCountsAll } from "../services/storage/flags.storage";

const typeDefs = `
  type Report {
    id: Int!
    area: String!
    complaintType: String!
    description: String!
    status: String!
    estimatedImpact: String
    severityScore: Int
    budget: Int
    duration: String
    timestamp: String!
    userId: String!
    contractorId: String
    latitude: String
    longitude: String
    progressNote: String
    citizenRating: Int
    citizenFeedback: String
    inflationPercentage: Float
    inflationStatus: String
  }

  type TransparencyProject {
    id: Int!
    projectName: String!
    department: String!
    estimatedBudget: Float!
    finalCost: Float
    startDate: String!
    expectedCompletionDate: String!
    actualCompletionDate: String
    contractorName: String!
    adminName: String!
    inflationPct: Float
    delayDays: Int
  }

  type BlockchainStatus {
    isValid: Boolean!
    totalBlocks: Int!
    invalidCount: Int!
    invalidBlocks: [Int!]!
  }

  type FlagCount {
    reportId: Int!
    count: Int!
  }

  type Query {
    """All reports (admin only — returns empty array if not authenticated)"""
    reports: [Report!]!

    """Single report by ID"""
    report(id: Int!): Report

    """Reports belonging to the authenticated user"""
    myReports: [Report!]!

    """Reports with budget allocated, ready for contractors to bid"""
    availableContracts: [Report!]!

    """Full transparency portal — static + live projects"""
    transparencyProjects: [TransparencyProject!]!

    """Blockchain integrity check across all reports"""
    blockchainStatus: BlockchainStatus!

    """Per-report pending flag counts"""
    flagCounts: [FlagCount!]!
  }
`;

// ─── Resolvers ────────────────────────────────────────────────────────────────

const resolvers = {
  Query: {
    reports: async (_: unknown, __: unknown, ctx: { userId?: string; isAdmin?: boolean }) => {
      if (!ctx.isAdmin) return [];
      return getAllReports();
    },

    report: async (_: unknown, { id }: { id: number }, ctx: { userId?: string }) => {
      if (!ctx.userId) return null;
      return getReport(id);
    },

    myReports: async (_: unknown, __: unknown, ctx: { userId?: string }) => {
      if (!ctx.userId) return [];
      return getReportsByUser(ctx.userId);
    },

    availableContracts: async () => getAvailableContracts(),

    transparencyProjects: async () => {
      const rows = await getTransparencyProjects();
      return rows.map(r => ({
        id:                     r.id,
        projectName:            r.projectName,
        department:             r.department,
        estimatedBudget:        r.estimatedBudget,
        finalCost:              r.finalCost ?? null,
        startDate:              r.startDate,
        expectedCompletionDate: r.expectedCompletionDate,
        actualCompletionDate:   r.actualCompletionDate ?? null,
        contractorName:         r.contractorName,
        adminName:              r.adminName,
        inflationPct:           r.inflationPct ?? null,
        delayDays:              r.delayDays ?? null,
      }));
    },

    blockchainStatus: async () => {
      const reports = await getAllReports();
      const sorted = [...reports].sort((a, b) => (String(a.id) > String(b.id) ? 1 : -1));
      const invalidBlocks: string[] = [];
      for (let i = 1; i < sorted.length; i++) {
        if (sorted[i].previousHash !== sorted[i - 1].currentHash) {
          invalidBlocks.push(sorted[i].id);
        }
      }
      return {
        isValid:      invalidBlocks.length === 0,
        totalBlocks:  sorted.length,
        invalidCount: invalidBlocks.length,
        invalidBlocks,
      };
    },

    flagCounts: async () => {
      const counts = await getFlagCountsAll();
      return Object.entries(counts).map(([reportId, count]) => ({
        reportId: parseInt(reportId, 10),
        count,
      }));
    },
  },
};

interface context {
  req: Request;
  res: Response;
  userId?: string;
  isAdmin?: boolean;
}

const schema = createSchema<context>({ typeDefs, resolvers });

export const yoga = createYoga<context>({
  schema,
  graphqlEndpoint: "/graphql",
  graphiql: process.env.NODE_ENV !== "production",
  context: async ({ req }) => {
    const cookieHeader = req.headers.cookie ?? "";
    const userId = cookieHeader.split(";").map((cookie: string) => cookie.trim()).find((cookie: string) => cookie.startsWith("auth_user_id="))?.split("=")[1] ?? null;
    let isAdmin = false;
    if (userId) {
      try {
        const profile = await storage.getUserById(userId);
        isAdmin = profile?.role === "admin";
      } catch {
      }
    }
    return { userId, isAdmin };
  },
});
