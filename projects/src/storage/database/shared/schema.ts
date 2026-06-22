import { pgTable, varchar, text, timestamp, index } from "drizzle-orm/pg-core"
import { sql } from "drizzle-orm"

export const translationHistory = pgTable(
  "translation_history",
  {
    id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
    source_text: text("source_text").notNull(),
    translated_text: text("translated_text").notNull(),
    reading: text("reading"),
    direction: varchar("direction", { length: 10 }).notNull().default("ja2zh"),
    feedback: varchar("feedback", { length: 10 }),
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("translation_history_created_at_idx").on(table.created_at),
    index("translation_history_direction_idx").on(table.direction),
    index("translation_history_feedback_idx").on(table.feedback),
  ]
);
