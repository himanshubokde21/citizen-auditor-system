import { pgTable, uuid, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { reports } from "./reports";
import { z } from "zod"

export const skills = pgTable("skills", {
    id: uuid("id").primaryKey().defaultRandom(),
    skillName: text("skill_name").notNull(),
    createdAt: timestamp("created_at").notNull()
});

export const requiredSkills = pgTable("required_skills", {
    id: uuid("id").primaryKey().notNull(),
    skillId: uuid("skill_id").references(() => skills.id).notNull(),
    reportId: uuid("report_id").references(() => reports.id).notNull()
});

const insertSkillsSchema = createInsertSchema(skills).omit({
    id: true,
    createdAt: true,
});

const insertRequiredSkillsSchema = createInsertSchema(requiredSkills).omit({
    id: true,
});

export type Skill = typeof skills.$inferSelect;
export type RequiredSkill = typeof requiredSkills.$inferSelect;

export type InsertSkill = z.infer<typeof insertSkillsSchema>;
export type InsertRequiredSkill = z.infer<typeof insertRequiredSkillsSchema>;