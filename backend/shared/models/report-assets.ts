import { pgTable, serial, text} from "drizzle-orm/pg-core";
import { reports } from "./reports";

export const reportAssests = pgTable("report-assets", {
    id: serial("id").primaryKey(),
    reportId: serial("report-id").references(() => reports.id)
})