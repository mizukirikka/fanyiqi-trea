import { pgTable, serial, varchar, text, timestamp, index } from "drizzle-orm/pg-core"
import { sql } from "drizzle-orm"



export const healthCheck = pgTable("health_check", {
	id: serial().notNull(),
	updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow(),
});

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
  ]
);

// 已保存的翻译记录（只保存靠谱的）
export const savedTranslations = pgTable(
  "saved_translations",
  {
    id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
    source_text: text("source_text").notNull(),
    translated_text: text("translated_text").notNull(),
    reading: text("reading"),
    direction: varchar("direction", { length: 10 }).notNull().default("ja2zh"),
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("saved_translations_created_at_idx").on(table.created_at),
    index("saved_translations_direction_idx").on(table.direction),
  ]
);
