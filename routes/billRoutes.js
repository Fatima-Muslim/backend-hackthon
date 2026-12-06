import { Router } from "express";
import {
  inquireBill,
  listBillers,
  listMyBills,
  payBill,
} from "../controllers/billController.js";
import { requireAuth } from "../middlewares/authMiddleware.js";

const router = Router();

router.get("/billers", listBillers);
router.post("/inquire", inquireBill);
router.post("/pay", requireAuth, payBill);
router.get("/mine", requireAuth, listMyBills);

export default router;
