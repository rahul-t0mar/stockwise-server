import { prisma } from "../lib/prisma.js";

const text = (v) => (typeof v === "string" ? v.trim() : "");
const number = (v) => (v === "" || v == null ? NaN : Number(v));
const select = { id: true, name: true, type: true, rate: true, quantity: true };

export async function addNewItem(req, res) {
  const name = text(req.body?.name);
  const type = text(req.body?.type);
  const rate = number(req.body?.rate);
  const quantity = number(req.body?.quantity);

  if (
    !name ||
    !type ||
    !Number.isFinite(rate) ||
    rate <= 0 ||
    !Number.isInteger(quantity) ||
    quantity < 0
  ) {
    return res
      .status(400)
      .json({ message: "Enter a valid name, type, rate and quantity." });
  }

  try {
    const item = await prisma.inventory.create({
      data: { name, type, rate, quantity },
    });
    return res.status(201).json(item);
  } catch (error) {
    if (error.code === "P2002") {
      return res
        .status(409)
        .json({ message: "Item already present in the inventory" });
    }
    console.error(error);
    return res
      .status(500)
      .json({
        message: "Could not save the item. Check the database connection.",
      });
  }
}

// body: { "change": +ve value } adds stock, { "change": negative value } removes it
export async function updateQuantity(req, res) {
  const id = number(req.params.id);
  const change = number(req.body?.change);

  if (!Number.isInteger(id) || !Number.isInteger(change) || change === 0) {
    return res
      .status(400)
      .json({ message: "Enter a valid item id and a non-zero whole number." });
  }

  // check and update in one query, so two requests can't push stock below 0
  const { count } = await prisma.inventory.updateMany({
    where: { id, quantity: { gte: -change } },
    data: { quantity: { increment: change } },
  });

  const item = await prisma.inventory.findUnique({ where: { id } });

  if (!item) return res.status(404).json({ message: "Item not found" });
  if (count === 0) {
    return res
      .status(409)
      .json({ message: `Not enough stock. Only ${item.quantity} left.` });
  }
  return res.json(item);
}

export async function deleteItem(req, res) {
  const id = number(req.params.id);

  if (!Number.isInteger(id)) {
    return res.status(400).json({ message: "Invalid item id" });
  }

  try {
    // remove supplier links first; both succeed or both roll back
    await prisma.$transaction([
      prisma.supplierItem.deleteMany({ where: { itemId: id } }),
      prisma.inventory.delete({ where: { id } }),
    ]);
    return res.status(204).end();
  } catch (error) {
    if (error.code === "P2025") {
      return res.status(404).json({ message: "Item not found" });
    }
    if (error.code === "P2003") {
      return res
        .status(409)
        .json({ message: "Item has orders and cannot be deleted" });
    }
    throw error;
  }
}

export async function getItems(req, res) {
  const search = text(req.query.search);

  try {
    const items = await prisma.inventory.findMany({
      where: search ? { name: { contains: search, mode: "insensitive" } } : {},
      orderBy: { name: "asc" },
    });

    return res.json(items);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Could not fetch items" });
  }
}


export async function updateDetails(req, res) {
  const id = number(req.params.id);
  const name = text(req.body?.name);
  const type = text(req.body?.type);

  if (!Number.isInteger(id) || !name || !type) {
    return res.status(400).json({ message: "Enter a valid name and type." });
  }

  try {
    const item = await prisma.inventory.update({
      where: { id },
      data: { name, type },
    });
    return res.json(item);
  } catch (error) {
    if (error.code === "P2002") {
      return res.status(409).json({ message: "An item with these details already exists" });
    }
    if (error.code === "P2025") {
      return res.status(404).json({ message: "Item not found" });
    }
    console.error(error);
    return res.status(500).json({ message: "Could not update the item" });
  }
}
