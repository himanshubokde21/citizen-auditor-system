import { pgTable, timestamp, varchar, text, uuid} from "drizzle-orm/pg-core";
import { departmentEnum, verificationStatusEnum } from "@constants/routes.ts"
import { addresses } from "./address"
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod"
import { UserRole } from "@constants/user";

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: varchar("email").unique().notNull(),
  password: varchar("password"),
  profileImageUrl: varchar("profile_image_url"),
  profileImageId: varchar("profile_image_id"),
  role: UserRole("role").notNull().default("citizen"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow().$onUpdateFn(() => new Date()),
});

export const citizens = pgTable("citizens", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").references(() => users.id).notNull(),
  addressId: uuid("address_id").references(() => addresses.id).notNull(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
});

export const admins = pgTable("admins", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").references(() => users.id).notNull(),
  officeLocationId: uuid("office_location_id").references(() => addresses.id).notNull(),
  employeeId: text("employee_id"),
  governmentId: text("government_id"),
  department: departmentEnum("department"),
  approvedBy: text("approved_by"),
  varificationStatus: verificationStatusEnum("verification_status"),
});

export const contractors = pgTable("contractors", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").references(() => users.id).notNull(),
  officeLocationId: uuid("office_location_id").references(() => addresses.id).notNull(),
  verifiedBy: uuid("verified_by").references(() => admins.id).notNull(),
  contractorName: text("contractor_name").notNull(),
  licenseNumber: text("license_number"),
  licenseDocument: text("license_document"),
  gstNumber: text("gst_number"),
  governmentRegistrationNumber: text("government_registration_number"),
  varificationStatus: verificationStatusEnum("verification_status"),
  varifiedAt: timestamp("varified_at").defaultNow(),
});

const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true
});

const insertCitizenSchema = createInsertSchema(citizens).omit({
  id: true,
})

const insertAdminSchema = createInsertSchema(admins).omit({
  id: true,
  employeeId: true,
  governmentId: true,
  approvedBy: true,
})

const insertContractorSchema = createInsertSchema(contractors).omit({
  id: true,
  licenseNumber: true,
  licenseDocument: true,
  gstNumber: true,
  governmentRegistrationNumber: true
})

export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

export type citizen = typeof citizens.$inferSelect;
export type InsertCitizen = z.infer<typeof insertCitizenSchema>

export type Admin = typeof admins.$inferSelect;
export type InsertAdmin = z.infer<typeof insertAdminSchema>;

export type Contractor = typeof contractors.$inferSelect;
export type InsertContractor = z.infer<typeof insertContractorSchema>