import crypto from "crypto";
import {
  createBookingRecord,
  findBookingById,
  findServiceById,
  queryUserBookings,
  updateBookingStatusRecord,
} from "../utils/dataStore.js";
import { sendBookingConfirmationEmail } from "../utils/emailService.js";

const VALID_PAYMENT_METHODS = new Set([
  "cash_on_service",
  "easypaisa",
  "jazzcash",
  "bank_raast",
]);

const PROVIDER_TRANSITIONS = new Set(["confirmed", "in_progress", "completed", "cancelled"]);

export async function createBooking(req, res) {
  try {
    const serviceId = typeof req.body?.serviceId === "string" ? req.body.serviceId.trim() : "";
    const address = typeof req.body?.address === "string" ? req.body.address.trim() : "";
    const scheduledDate =
      typeof req.body?.scheduledDate === "string" ? req.body.scheduledDate.trim() : "";
    const scheduledSlot =
      typeof req.body?.scheduledSlot === "string" ? req.body.scheduledSlot.trim() : "";
    const notes = typeof req.body?.notes === "string" ? req.body.notes.trim().slice(0, 400) : "";
    const paymentMethod = VALID_PAYMENT_METHODS.has(req.body?.paymentMethod)
      ? req.body.paymentMethod
      : "cash_on_service";

    if (!serviceId || address.length < 5 || !scheduledDate || !scheduledSlot) {
      return res.status(400).json({
        error: "Service, street address, preferred date, and time slot are required",
      });
    }

    const service = await findServiceById(serviceId);
    if (!service) {
      return res.status(404).json({ error: "Selected service is unavailable" });
    }

    const referenceCode = `SHL-${crypto.randomInt(100000, 999999)}`;
    const attachmentUrl =
      typeof req.body?.attachmentUrl === "string" &&
      (req.body.attachmentUrl.startsWith("https://") ||
        req.body.attachmentUrl.startsWith("memory://"))
        ? req.body.attachmentUrl
        : "";

    const booking = await createBookingRecord({
      referenceCode,
      customerId: req.user.id,
      customerName: req.user.name,
      customerPhone: req.user.phone,
      customerEmail: req.user.email,
      providerId: service.providerId,
      providerName: service.providerName,
      serviceId: service.id,
      serviceTitleEn: service.titleEn,
      serviceTitleUr: service.titleUr,
      category: service.category,
      city: service.city,
      address,
      scheduledDate,
      scheduledSlot,
      notes,
      amountPkr: service.pricePkr,
      paymentMethod,
      status: "pending",
      attachmentUrl,
    });

    const emailStatus = await sendBookingConfirmationEmail({
      to: req.user.email,
      booking,
    });

    return res.status(201).json({
      booking,
      emailStatus,
    });
  } catch (err) {
    console.error("[Sahulat Bookings] Create error:", err.message);
    return res.status(500).json({ error: "Could not complete booking" });
  }
}

export async function listBookings(req, res) {
  try {
    const bookings = await queryUserBookings(req.user);
    return res.json({
      bookings,
      serverTime: new Date().toISOString(),
    });
  } catch {
    return res.status(500).json({ error: "Unable to load bookings" });
  }
}

// Smart Polling endpoint (no Socket.IO) — returns delta updates since ?since=ISO_TIMESTAMP
export async function pollBookings(req, res) {
  try {
    const since = typeof req.query.since === "string" ? req.query.since : null;
    const changes = await queryUserBookings(req.user, since);
    return res.json({
      serverTime: new Date().toISOString(),
      hasUpdates: changes.length > 0,
      changes,
    });
  } catch {
    return res.status(500).json({ error: "Polling sync error" });
  }
}

export async function updateBookingStatus(req, res) {
  try {
    const nextStatus = typeof req.body?.status === "string" ? req.body.status : "";
    const booking = await findBookingById(req.params.id);

    if (!booking) {
      return res.status(404).json({ error: "Booking not found" });
    }

    const isCustomer = booking.customerId === req.user.id;
    const isProvider = booking.providerId === req.user.id || req.user.role === "provider";

    if (!isCustomer && !isProvider) {
      return res.status(403).json({ error: "You do not have access to modify this booking" });
    }

    if (isCustomer && !isProvider) {
      if (nextStatus !== "cancelled" || booking.status !== "pending") {
        return res.status(403).json({ error: "Customers can only cancel pending requests" });
      }
    } else if (!PROVIDER_TRANSITIONS.has(nextStatus)) {
      return res.status(400).json({ error: "Invalid booking status transition" });
    }

    const updated = await updateBookingStatusRecord(booking.id, nextStatus);
    return res.json({ booking: updated });
  } catch {
    return res.status(500).json({ error: "Could not update booking status" });
  }
}
