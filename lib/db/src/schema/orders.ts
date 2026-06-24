import { pgTable, serial, integer, text, numeric, timestamp } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { cafeTableTable } from "./tables";
import { menuItemTable } from "./menuItems";

export const orderStatusEnum = ["pending", "preparing", "ready", "delivered"] as const;
export type OrderStatus = (typeof orderStatusEnum)[number];

export const orderTable = pgTable("order", {
  id: serial("id").primaryKey(),
  tableId: integer("table_id").notNull().references(() => cafeTableTable.id),
  status: text("status").notNull().default("pending"),
  totalPrice: numeric("total_price", { precision: 10, scale: 2 }).notNull().default("0"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const orderItemTable = pgTable("order_item", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").notNull().references(() => orderTable.id),
  menuItemId: integer("menu_item_id").notNull().references(() => menuItemTable.id),
  quantity: integer("quantity").notNull(),
  priceAtPurchase: numeric("price_at_purchase", { precision: 10, scale: 2 }).notNull(),
});

export const orderRelations = relations(orderTable, ({ one, many }) => ({
  table: one(cafeTableTable, { fields: [orderTable.tableId], references: [cafeTableTable.id] }),
  items: many(orderItemTable),
}));

export const orderItemRelations = relations(orderItemTable, ({ one }) => ({
  order: one(orderTable, { fields: [orderItemTable.orderId], references: [orderTable.id] }),
  menuItem: one(menuItemTable, { fields: [orderItemTable.menuItemId], references: [menuItemTable.id] }),
}));

export const cafeTableRelations = relations(cafeTableTable, ({ many }) => ({
  orders: many(orderTable),
}));

export const insertOrderSchema = createInsertSchema(orderTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertOrder = z.infer<typeof insertOrderSchema>;
export type Order = typeof orderTable.$inferSelect;

export const insertOrderItemSchema = createInsertSchema(orderItemTable).omit({ id: true });
export type InsertOrderItem = z.infer<typeof insertOrderItemSchema>;
export type OrderItem = typeof orderItemTable.$inferSelect;
