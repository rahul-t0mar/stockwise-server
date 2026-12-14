import { Router } from "express";
import * as suppliers from "../controllers/supplier.controller.js"

const router = Router()

router.post("/suppliers", suppliers.addSupplier);
router.get("/suppliers", suppliers.getSuppliers);
router.get("/suppliers/:id", suppliers.getSupplierDetails);
router.post("/suppliers/:id/items", suppliers.addSupplierItem);

export default router