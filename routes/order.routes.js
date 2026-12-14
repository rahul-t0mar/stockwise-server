import { Router } from "express";
import * as orders from "../controllers/order.controller.js";

const router = Router();

router.post("/orders", orders.createOrder);
router.get("/orders", orders.getOrders);
router.patch("/orders/:id/status", orders.updateOrderStatus);

export default router;
