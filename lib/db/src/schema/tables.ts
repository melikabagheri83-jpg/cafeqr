import { pgTable, serial, integer, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const cafeTableTable = pgTable("cafe_table", {
  id: serial("id").primaryKey(),
  tableNumber: integer("table_number").notNull().unique(),
  qrCodeUrl: text("qr_code_url").notNull().default(""),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertCafeTableSchema = createInsertSchema(cafeTableTable).omit({ id: true, createdAt: true });
export type InsertCafeTable = z.infer<typeof insertCafeTableSchema>;
export type CafeTable = typeof cafeTableTable.$inferSelect;
