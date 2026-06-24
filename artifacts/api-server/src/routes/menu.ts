import { Router } from "express";
import { db, menuItemTable } from "@workspace/db";
import { eq, asc } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";

const router = Router();

router.get("/menu", async (req, res) => {
  const { category } = req.query;
  let items;
  if (category && typeof category === "string") {
    items = await db.select().from(menuItemTable).where(eq(menuItemTable.category, category)).orderBy(asc(menuItemTable.name));
  } else {
    items = await db.select().from(menuItemTable).orderBy(asc(menuItemTable.category), asc(menuItemTable.name));
  }
  res.json(items.map(formatMenuItem));
});

router.post("/menu", requireAuth, async (req, res) => {
  const { name, description, price, imageUrl, category, isAvailable } = req.body;
  if (!name || !category || price == null) {
    res.status(400).json({ error: "name, category, and price are required" });
    return;
  }

  const [item] = await db.insert(menuItemTable).values({
    name,
    description: description || "",
    price: String(price),
    imageUrl: imageUrl || "",
    category,
    isAvailable: isAvailable !== false,
  }).returning();
  res.status(201).json(formatMenuItem(item));
});

router.put("/menu/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params["id"] as string);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [existing] = await db.select().from(menuItemTable).where(eq(menuItemTable.id, id));
  if (!existing) { res.status(404).json({ error: "Menu item not found" }); return; }

  const { name, description, price, imageUrl, category, isAvailable } = req.body;
  const updates: Partial<typeof menuItemTable.$inferInsert> = { updatedAt: new Date() };
  if (name !== undefined) updates.name = name;
  if (description !== undefined) updates.description = description;
  if (price !== undefined) updates.price = String(price);
  if (imageUrl !== undefined) updates.imageUrl = imageUrl;
  if (category !== undefined) updates.category = category;
  if (isAvailable !== undefined) updates.isAvailable = isAvailable;

  const [item] = await db.update(menuItemTable).set(updates).where(eq(menuItemTable.id, id)).returning();
  res.json(formatMenuItem(item));
});

router.delete("/menu/:id", requireAuth, async (req, res) => {
  const id = parseInt(req.params["id"] as string);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [existing] = await db.select().from(menuItemTable).where(eq(menuItemTable.id, id));
  if (!existing) { res.status(404).json({ error: "Menu item not found" }); return; }

  await db.delete(menuItemTable).where(eq(menuItemTable.id, id));
  res.status(204).send();
});

router.patch("/menu/:id/availability", requireAuth, async (req, res) => {
  const id = parseInt(req.params["id"] as string);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [existing] = await db.select().from(menuItemTable).where(eq(menuItemTable.id, id));
  if (!existing) { res.status(404).json({ error: "Menu item not found" }); return; }

  const { isAvailable } = req.body;
  if (typeof isAvailable !== "boolean") {
    res.status(400).json({ error: "isAvailable must be a boolean" });
    return;
  }

  const [item] = await db.update(menuItemTable)
    .set({ isAvailable, updatedAt: new Date() })
    .where(eq(menuItemTable.id, id))
    .returning();
  res.json(formatMenuItem(item));
});

function formatMenuItem(item: typeof menuItemTable.$inferSelect) {
  return {
    ...item,
    price: parseFloat(item.price),
    createdAt: item.createdAt.toISOString(),
    updatedAt: item.updatedAt.toISOString(),
  };
}

export default router;
