import { pgEnum } from "drizzle-orm/pg-core";

export const VerificationStatusEnum = pgEnum("verification_status", [
    "Pending",
    "Verified",
    "Not verified",
]);