import { pgEnum } from "drizzle-orm/pg-core";

export const UserRoleEnum = pgEnum("user_role", [
    "citizen",
    "admin",
    "contractor",
])
