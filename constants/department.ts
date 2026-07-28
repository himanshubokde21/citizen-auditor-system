import { pgEnum } from "drizzle-orm/pg-core";

export const departmentEnum = pgEnum("department", [
    "HERITAGE CONSERVATION",
    "PARK & RECREATION",
    "WATER SUPPLY",
    "PUBLIC WORKS",
    "SANITATION",
    "ELECTRICAL",
]);