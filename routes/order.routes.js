import { Routes } from "express";
import * as orders from "../controllers/order.controller.js";

const router = Routes();

router.post("/orders", orders.createOrder);
router.get("/orders", orders.getOrders);
router.patch("/orders/:id/status", orders.updateOrderStatus);
router.post("/suppliers/:id/items", addSupplierItem);
