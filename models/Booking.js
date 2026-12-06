import mongoose from "mongoose";

const bookingSchema = new mongoose.Schema(
  {
    referenceCode: { type: String, required: true, unique: true },
    customerId: { type: String, required: true, index: true },
    customerName: { type: String, required: true, trim: true },
    customerPhone: { type: String, required: true, trim: true },
    customerEmail: { type: String, required: true, trim: true },
    providerId: { type: String, required: true, index: true },
    providerName: { type: String, required: true, trim: true },
    serviceId: { type: String, required: true },
    serviceTitleEn: { type: String, required: true },
    serviceTitleUr: { type: String, required: true },
    category: { type: String, enum: ["home", "health", "tutoring"], required: true },
    city: { type: String, required: true },
    address: { type: String, required: true, trim: true, maxlength: 240 },
    scheduledDate: { type: String, required: true },
    scheduledSlot: { type: String, required: true },
    notes: { type: String, default: "", maxlength: 400 },
    amountPkr: { type: Number, required: true, min: 0 },
    paymentMethod: {
      type: String,
      enum: ["cash_on_service", "easypaisa", "jazzcash", "bank_raast"],
      default: "cash_on_service",
    },
    status: {
      type: String,
      enum: ["pending", "confirmed", "in_progress", "completed", "cancelled"],
      default: "pending",
      index: true,
    },
    attachmentUrl: { type: String, default: "" },
  },
  { timestamps: true }
);

export const BookingModel = mongoose.models.Booking || mongoose.model("Booking", bookingSchema);
