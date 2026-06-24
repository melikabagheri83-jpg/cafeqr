import { Router } from "express";
import { db, cafeTableTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";

const router = Router();

router.get("/tables", requireAuth, async (_req, res) => {
  const tables = await db.select().from(cafeTableTable).orderBy(cafeTableTable.tableNumber);
  res.json(tables.map(t => ({ ...t, createdAt: t.createdAt.toISOString() })));
});

router.post("/tables", requireAuth, async (req, res) => {
  const { tableNumber } = req.body;
  if (!tableNumber || typeof tableNumber !== "number") {
    res.status(400).json({ error: "tableNumber is required and must be a number" });
    return;
  }

  const existing = await db.select().from(cafeTableTable).where(eq(cafeTableTable.tableNumber, tableNumber));
  if (existing.length > 0) {
    res.status(409).json({ error: "Table number already exists" });
    return;
  }

  const menuUrl = `/menu/${tableNumber}`;
  const [table] = await db.insert(cafeTableTable).values({ tableNumber, qrCodeUrl: menuUrl }).returning();
  res.status(201).json({ ...table, createdAt: table.createdAt.toISOString() });
});

router.get("/tables/:id/qrcode", requireAuth, async (req, res) => {
  const id = parseInt(req.params["id"] as string);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }

  const [table] = await db.select().from(cafeTableTable).where(eq(cafeTableTable.id, id));
  if (!table) {
    res.status(404).json({ error: "Table not found" });
    return;
  }

  const menuUrl = `/menu/${table.tableNumber}`;
  res.json({
    tableId: table.id,
    tableNumber: table.tableNumber,
    qrCodeUrl: table.qrCodeUrl,
    menuUrl,
  });
});

export default router;
