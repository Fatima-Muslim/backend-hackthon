import crypto from "crypto";
import { PAKISTANI_BILLERS } from "../utils/seedData.js";
import {
  createBillPaymentRecord,
  queryUserBillPayments,
} from "../utils/dataStore.js";
import { sendBillReceiptEmail } from "../utils/emailService.js";

const BILLER_MAP = new Map(PAKISTANI_BILLERS.map((b) => [b.code, b]));
const VALID_CHANNELS = new Set(["raast", "easypaisa", "jazzcash", "card"]);

const SAMPLE_HOUSEHOLDS = [
  "Tariq Aziz Chaudhry",
  "Sadia Farooq Malik",
  "Hamza Qureshi",
  "Nadia Javed Sheikh",
  "Kamran Raza",
];

function computeDeterministicAmount(consumerNumber, billerCode) {
  let hash = 0;
  const seed = `${billerCode}:${consumerNumber}`;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) % 100000;
  }
  if (billerCode === "PTCL") return 2950 + (hash % 3200);
  if (billerCode === "WASA") return 650 + (hash % 950);
  if (billerCode === "SNGPL" || billerCode === "SSGC") return 1800 + (hash % 4900);
  return 4200 + (hash % 18500);
}

export function listBillers(_req, res) {
  return res.json({ billers: PAKISTANI_BILLERS });
}

export function inquireBill(req, res) {
  const billerCode = typeof req.body?.billerCode === "string" ? req.body.billerCode.trim() : "";
  const consumerNumber =
    typeof req.body?.consumerNumber === "string" ? req.body.consumerNumber.trim() : "";

  const biller = BILLER_MAP.get(billerCode);
  if (!biller) {
    return res.status(400).json({ error: "Unsupported utility biller selected" });
  }
  if (!/^[a-zA-Z0-9-]{6,22}$/.test(consumerNumber)) {
    return res.status(400).json({
      error: "Consumer reference number must be 6–22 alphanumeric characters",
    });
  }

  const amountPkr = computeDeterministicAmount(consumerNumber, billerCode);
  const nameIdx =
    consumerNumber.split("").reduce((acc, c) => acc + c.charCodeAt(0), 0) %
    SAMPLE_HOUSEHOLDS.length;

  const due = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const billingMonth = due.toLocaleString("en-US", { month: "long", year: "numeric" });

  return res.json({
    inquiry: {
      billerCode: biller.code,
      billerNameEn: biller.nameEn,
      billerNameUr: biller.nameUr,
      consumerNumber,
      consumerName: SAMPLE_HOUSEHOLDS[nameIdx],
      billingMonth,
      dueDate: due.toISOString().slice(0, 10),
      amountPkr,
      feePkr: biller.feePkr,
      totalPkr: amountPkr + biller.feePkr,
    },
  });
}

export async function payBill(req, res) {
  try {
    const billerCode = typeof req.body?.billerCode === "string" ? req.body.billerCode.trim() : "";
    const consumerNumber =
      typeof req.body?.consumerNumber === "string" ? req.body.consumerNumber.trim() : "";
    const consumerName =
      typeof req.body?.consumerName === "string" && req.body.consumerName.trim()
        ? req.body.consumerName.trim().slice(0, 100)
        : req.user.name;
    const billingMonth =
      typeof req.body?.billingMonth === "string" && req.body.billingMonth.trim()
        ? req.body.billingMonth.trim().slice(0, 40)
        : "Current Cycle";
    const paymentChannel = VALID_CHANNELS.has(req.body?.paymentChannel)
      ? req.body.paymentChannel
      : "raast";

    const biller = BILLER_MAP.get(billerCode);
    if (!biller) {
      return res.status(400).json({ error: "Unsupported utility biller" });
    }
    if (!/^[a-zA-Z0-9-]{6,22}$/.test(consumerNumber)) {
      return res.status(400).json({ error: "Invalid consumer reference number" });
    }

    const amountPkr = computeDeterministicAmount(consumerNumber, billerCode);
    const feePkr = biller.feePkr;
    const totalPkr = amountPkr + feePkr;
    const receiptCode = `BIL-${crypto.randomInt(100000, 999999)}`;

    const payment = await createBillPaymentRecord({
      receiptCode,
      userId: req.user.id,
      billerCode: biller.code,
      billerNameEn: biller.nameEn,
      billerNameUr: biller.nameUr,
      consumerNumber,
      consumerName,
      billingMonth,
      amountPkr,
      feePkr,
      totalPkr,
      paymentChannel,
      status: "paid",
      emailSent: false,
    });

    const mailRes = await sendBillReceiptEmail({
      to: req.user.email,
      payment,
    });

    return res.status(201).json({
      payment: { ...payment, emailSent: mailRes.dispatched },
      emailStatus: mailRes,
    });
  } catch (err) {
    console.error("[Sahulat Bills] Payment error:", err.message);
    return res.status(500).json({ error: "Bill payment failed" });
  }
}

export async function listMyBills(req, res) {
  try {
    const bills = await queryUserBillPayments(req.user.id);
    return res.json({ bills });
  } catch {
    return res.status(500).json({ error: "Unable to load bill receipts" });
  }
}
