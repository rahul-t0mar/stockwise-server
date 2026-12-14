import { Router } from "express";
import {rateLimit} from "express-rate-limit";
import * as users from "../controllers/user.controller.js";
import { requireAuth, requireSelf } from "../middleware/auth.js";

const router = Router();
const limit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20 });

router.post("/", limit, users.createUser);
router.post("/login", limit, users.login);
router.get("/:id", requireAuth, requireSelf, users.getUser);
router.patch("/:id", requireAuth, requireSelf, users.updateUser);
router.delete("/:id", requireAuth, requireSelf, users.deleteUser);

export default router;