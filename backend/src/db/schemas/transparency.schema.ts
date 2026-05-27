// Re-export transparency-related schema from the shared module
export {
  transparencyProjects,
  insertTransparencyProjectSchema,
} from "@shared/schema";

export type {
  TransparencyProject,
  InsertTransparencyProject,
  TransparencyProjectRow,
  ContractorStats,
  AdminStats,
} from "@shared/schema";
