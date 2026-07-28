import { pgEnum } from "drizzle-orm/pg-core";

export const UserRole = pgEnum("user_role", [
    "citizen",
    "admin",
    "contractor"
])

export type UserRoleType = typeof UserRole