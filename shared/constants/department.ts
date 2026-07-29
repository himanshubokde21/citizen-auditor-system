import { pgEnum } from "drizzle-orm/pg-core";

export const DepartmentEnum = pgEnum("department", [
    "HERITAGE CONSERVATION",
    "PARK & RECREATION",
    "WATER SUPPLY",
    "PUBLIC WORKS",
    "SANITATION",
    "ELECTRICAL",
]);