import mongoose from "mongoose";

const billPaymentSchema = new mongoose.Schema(
  {
    receiptCode: { type: String, required: true, unique: true },
    userId: { type: String, required: true, index: true },
    billerCode: {
      type: String,
      enum: ["LESCO", "KELECTRIC", "IESCO", "SNGPL", "SSGC", "PTCL", "WASA"],
      required: true,
    },
    billerNameEn: { type: String, required: true },
    billerNameUr: { type: String, required: true },
    consumerNumber: { type: String, required: true, trim: true },
    consumerName: { type: String, required: true, trim: true },
    billingMonth: { type: String, required: true },
    amountPkr: { type: Number, required: true, min: 1 },
    feePkr: { type: Number, default: 0 },
    totalPkr: { type: Number, required: true, min: 1 },
    paymentChannel: {
      type: String,
      enum: ["raast", "easypaisa", "jazzcash", "card"],
      default: "raast",
    },
    status: { type: String, enum: ["paid", "processing"], default: "paid" },
    emailSent: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const BillPaymentModel =
  mongoose.models.BillPayment || mongoose.model("BillPayment", billPaymentSchema);
