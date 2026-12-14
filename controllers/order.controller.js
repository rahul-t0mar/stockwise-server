import { prisma } from "../lib/prisma.js";

const number = (v) =>
  typeof v === "number" || (typeof v === "string" && v.trim())
    ? Number(v)
    : NaN;
const isId = (v) => Number.isInteger(v) && v > 0;

// which statuses an order can move to
const nextStatus = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED", "CANCELLED"],
  DELIVERED: [],
  CANCELLED: [],
};

export async function createOrder(req, res) {
  const itemId = number(req.body?.itemId);
  const supplierId = number(req.body?.supplierId);
  const quantity = number(req.body?.quantity);
  const expected = req.body?.expectedDelivery;
  const expectedDelivery = expected ? new Date(expected) : null;

  if (
    !isId(itemId) ||
    !isId(supplierId) ||
    !isId(quantity) ||
    (expectedDelivery && Number.isNaN(expectedDelivery.getTime()))
  ) {
    return res.status(400).json({ message: "Enter valid order details." });
  }

  try {
    const supplierItem = await prisma.supplierItem.findUnique({
      where: { supplierId_itemId: { supplierId, itemId } },
    });
    if (!supplierItem) {
      return res
        .status(404)
        .json({ message: "This supplier does not supply this item" });
    }

    const order = await prisma.order.create({
      data: {
        itemId,
        supplierId,
        quantity,
        expectedDelivery,
        orderedById: req.user.id, // set by your auth middleware
        unitRate: supplierItem.rate,
        totalValue: supplierItem.rate.mul(quantity),
      },
    });
    return res.status(201).json(order);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Could not create order" });
  }
}

export async function getOrders(req, res) {
  try {
    const orders = await prisma.order.findMany({
      orderBy: { orderedAt: "desc" },
      include: {
        supplierItem: {
          select: {
            item: { select: { name: true } },
            supplier: { select: { name: true } },
          },
        },
        orderedBy: { select: { name: true } }, // never send hashedPassword
      },
    });
    return res.json(orders);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Could not fetch orders" });
  }
}

export async function updateOrderStatus(req, res) {
  const id = number(req.params.id);
  const status = req.body?.status;

  if (!isId(id) || !Object.hasOwn(nextStatus, status)) {
    return res.status(400).json({ message: "Invalid order id or status" });
  }

  try {
    const order = await prisma.order.findUnique({ where: { id } });
    if (!order) return res.status(404).json({ message: "Order not found" });

    if (!nextStatus[order.status].includes(status)) {
      return res
        .status(409)
        .json({ message: `Cannot change ${order.status} to ${status}` });
    }

    const changed = await prisma.$transaction(async (tx) => {
      // only update if nobody else changed it, so stock isn't added twice
      const { count } = await tx.order.updateMany({
        where: { id, status: order.status },
        data: { status },
      });
      if (count === 0) return false;

      if (status === "DELIVERED") {
        await tx.inventory.update({
          where: { id: order.itemId },
          data: { quantity: { increment: order.quantity } },
        });
      }
      return true;
    });

    if (!changed) {
      return res
        .status(409)
        .json({ message: "Order was already updated. Please refresh." });
    }
    return res.json({ ...order, status });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Could not update order" });
  }
}
