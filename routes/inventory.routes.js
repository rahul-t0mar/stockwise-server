import { Router } from "express";
import * as items from "../controllers/inventory.controller.js";

const router = Router();
router.post("/inventory", items.addNewItem);
router.patch("/inventory/:id/quantity", items.updateQuantity);
router.patch("/inventory/:id", items.updateDetails);
router.delete("/inventory/:id", items.deleteItem);
router.get("/inventory", items.getItems);

export default router;
