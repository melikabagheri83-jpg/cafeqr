import { Router } from "express";
import { db, orderTable } from "@workspace/db";
import { eq, and, gte, sql } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";

const router = Router();

router.get("/dashboard/stats", requireAuth, async (_req, res) => {
  const allOrders = await db.select().from(orderTable);

  const pending = allOrders.filter(o => o.status === "pending").length;
  const preparing = allOrders.filter(o => o.status === "preparing").length;
  const ready = allOrders.filter(o => o.status === "ready").length;
  const delivered = allOrders.filter(o => o.status === "delivered").length;
  const totalActive = pending + preparing + ready;

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const totalToday = allOrders.filter(o => o.createdAt >= startOfToday).length;

  res.json({ totalActive, pending, preparing, ready, delivered, totalToday });
});

export default router;
