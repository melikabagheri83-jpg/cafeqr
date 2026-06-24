import { Router } from "express";
import { db, orderTable, orderItemTable, menuItemTable, cafeTableTable } from "@workspace/db";
import { eq, desc, and, gte } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";

const router = Router();

const VALID_STATUSES = ["pending", "preparing", "ready", "delivered"] as const;
type OrderStatus = (typeof VALID_STATUSES)[number];

async function getFullOrder(orderId: number) {
  const [order] = await db.select().from(orderTable).where(eq(orderTable.id, orderId));
  if (!order) return null;

  const [table] = await db.select().from(cafeTableTable).where(eq(cafeTableTable.id, order.tableId));
  const items = await db.select().from(orderItemTable).where(eq(orderItemTable.orderId, orderId));
  const itemsWithMenu = await Promise.all(
    items.map(async (item) => {
      const [menuItem] = await db.select().from(menuItemTable).where(eq(menuItemTable.id, item.menuItemId));
      return {
        ...item,
        priceAtPurchase: parseFloat(item.priceAtPurchase),
        menuItem: menuItem ? {
          ...menuItem,
          price: parseFloat(menuItem.price),
          createdAt: menuItem.createdAt.toISOString(),
          updatedAt: menuItem.updatedAt.toISOString(),
        } : null,
      };
    })
  );

  return {
    ...order,
    totalPrice: parseFloat(order.totalPrice),
    createdAt: order.createdAt.toISOString(),
    updatedAt: order.updatedAt.toISOString(),
    table: table ? { ...table, createdAt: table.createdAt.toISOString() } : null,
    items: itemsWithMenu,
  };
}

router.post("/orders", async (req, res) => {
  const { tableId, items } = req.body;
  if (!tableId || !Array.isArray(items) || items.length === 0) {
    res.status(400).json({ error: "tableId and at least one item are required" });
    return;
  }

  const [table] = await db.select().from(cafeTableTable).where(eq(cafeTableTable.id, tableId));
  if (!table) {
    res.status(400).json({ error: "Table not found" });
    return;
  }

  let totalPrice = 0;
  const resolvedItems: Array<{ menuItemId: number; quantity: number; priceAtPurchase: number }> = [];

  for (const item of items) {
    const { menuItemId, quantity } = item;
    if (!menuItemId || !quantity || quantity < 1) {
      res.status(400).json({ error: "Each item must have menuItemId and quantity >= 1" });
      return;
    }
    const [menuItem] = await db.select().from(menuItemTable).where(eq(menuItemTable.id, menuItemId));
    if (!menuItem) {
      res.status(400).json({ error: `Menu item ${menuItemId} not found` });
      return;
    }
    if (!menuItem.isAvailable) {
      res.status(400).json({ error: `Menu item "${menuItem.name}" is not available` });
      return;
    }
    const price = parseFloat(menuItem.price);
    totalPrice += price * quantity;
    resolvedItems.push({ menuItemId, quantity, priceAtPurchase: price });
  }

  const [order] = await db.insert(orderTable).values({
    tableId,
    status: "pending",
    totalPrice: String(totalPrice.toFixed(2)),
  }).returning();

  for (const item of resolvedItems) {
    await db.insert(orderItemTable).values({
      orderId: order.id,
      menuItemId: item.menuItemId,
      quantity: item.quantity,
      priceAtPurchase: String(item.priceAtPurchase.toFixed(2)),
    });
  }

  const full = await getFullOrder(order.id);
  res.status(201).json(full);
});

router.get("/orders", requireAuth, async (req, res) => {
  const { status } = req.query;
  let orders;
  if (status && typeof status === "string" && VALID_STATUSES.includes(status as OrderStatus)) {
    orders = await db.select().from(orderTable).where(eq(orderTable.status, status)).orderBy(desc(orderTable.createdAt));
  } else {
    orders = await db.select().from(orderTable).orderBy(desc(orderTable.createdAt));
  }

  const full = await Promise.all(orders.map(o => getFullOrder(o.id)));
  res.json(full.filter(Boolean));
});

router.get("/orders/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const full = await getFullOrder(id);
  if (!full) { res.status(404).json({ error: "Order not found" }); return; }
  res.json(full);
});

router.patch("/orders/:id/status", requireAuth, async (req, res) => {
  const id = parseInt(req.params["id"] as string);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const { status } = req.body;
  if (!status || !VALID_STATUSES.includes(status as OrderStatus)) {
    res.status(400).json({ error: `status must be one of: ${VALID_STATUSES.join(", ")}` });
    return;
  }

  const [existing] = await db.select().from(orderTable).where(eq(orderTable.id, id));
  if (!existing) { res.status(404).json({ error: "Order not found" }); return; }

  await db.update(orderTable).set({ status, updatedAt: new Date() }).where(eq(orderTable.id, id));
  const full = await getFullOrder(id);
  res.json(full);
});

export default router;
