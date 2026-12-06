import { Router } from "express";
import {
  createBooking,
  listBookings,
  pollBookings,
  updateBookingStatus,
} from "../controllers/bookingController.js";
import { requireAuth } from "../middlewares/authMiddleware.js";

const router = Router();

router.get("/", requireAuth, listBookings);
router.get("/poll", requireAuth, pollBookings);
router.post("/", requireAuth, createBooking);
router.patch("/:id/status", requireAuth, updateBookingStatus);

export default router;
