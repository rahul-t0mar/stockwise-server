import { prisma } from "../lib/prisma.js";

const text = (v) =>
  typeof v === "string" ? v.trim().replace(/\s+/g, " ") : "";
const number = (v) =>
  typeof v === "number" || (typeof v === "string" && v.trim())
    ? Number(v)
    : NaN;
const isId = (v) => Number.isInteger(v) && v > 0;

export async function addSupplier(req, res) {
  const name = text(req.body?.name);
  if (!name) {
    return res.status(400).json({ message: "Enter a supplier name." });
  }

  try {
    const supplier = await prisma.supplier.create({ data: { name } });
    return res.status(201).json(supplier);
  } catch (error) {
    if (error.code === "P2002")
      return res.status(409).json({ message: "Supplier already exists" });
    console.error(error);
    return res.status(500).json({ message: "Could not add supplier" });
  }
}

export async function getSuppliers(req, res) {
  try {
    const suppliers = await prisma.supplier.findMany({
      orderBy: { name: "asc" },
      include: {
        items: {
          select: {
            rate: true,
            item: { select: { id: true, name: true, type: true } },
          },
        },
      },
    });
    return res.json(suppliers);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Could not fetch suppliers" });
  }
}

export async function getSupplierDetails(req, res) {
  const id = number(req.params.id);
  if (!isId(id)) {
    return res.status(400).json({ message: "Invalid supplier id" });
  }

  try {
    const [supplier, orders, delivered] = await Promise.all([
      prisma.supplier.findUnique({
        where: { id },
        include: { items: { include: { item: true } } },
      }),
      prisma.order.findMany({
        where: { supplierId: id },
        orderBy: { orderedAt: "desc" },
        include: {
          supplierItem: { select: { item: { select: { name: true } } } },
        },
      }),
      prisma.order.groupBy({
        by: ["itemId"],
        where: { supplierId: id, status: "DELIVERED" },
        _sum: { quantity: true, totalValue: true },
      }),
    ]);

    if (!supplier) {
      return res.status(404).json({ message: "Supplier not found" });
    }

    const items = supplier.items.map(({ item, rate }) => {
      const totals = delivered.find((d) => d.itemId === item.id)?._sum;
      return {
        id: item.id,
        name: item.name,
        type: item.type,
        supplierRate: rate,
        inStock: item.quantity, // total stock from all suppliers
        deliveredQuantity: totals?.quantity ?? 0,
        deliveredValue: totals?.totalValue ?? 0,
      };
    });

    return res.json({ id: supplier.id, name: supplier.name, items, orders });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Could not fetch supplier" });
  }
}

export async function addSupplierItem(req, res) {
  const supplierId = number(req.params.id);
  const itemId = number(req.body?.itemId);
  const rate = number(req.body?.rate);

  if (!isId(supplierId) || !isId(itemId) || !(rate > 0)) {
    return res.status(400).json({ message: "Enter a valid item and rate." });
  }

  try {
    const link = await prisma.supplierItem.create({
      data: { supplierId, itemId, rate },
    });
    return res.status(201).json(link);
  } catch (error) {
    if (error.code === "P2002")
      return res.status(409).json({ message: "Item already linked" });
    if (error.code === "P2003")
      return res.status(404).json({ message: "Supplier or item not found" });
    console.error(error);
    return res.status(500).json({ message: "Could not link item" });
  }
}