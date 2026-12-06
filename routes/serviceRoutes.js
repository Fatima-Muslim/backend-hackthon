import { Router } from "express";
import {
  createService,
  getService,
  listServices,
} from "../controllers/serviceController.js";
import { requireAuth, requireRole } from "../middlewares/authMiddleware.js";

const router = Router();

router.get("/", listServices);
router.get("/:id", getService);
router.post("/", requireAuth, requireRole("provider"), createService);

export default router;
