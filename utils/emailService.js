import nodemailer from "nodemailer";

function createTransporter() {
  const host = process.env.SMTP_HOST?.trim();
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();
  const port = Number(process.env.SMTP_PORT) || 587;

  if (!host || !user || !pass) {
    return null;
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function sendBookingConfirmationEmail({ to, booking }) {
  const transporter = createTransporter();
  const from =
    process.env.MAIL_FROM?.trim() ||
    process.env.EMAIL_FROM?.trim() ||
    "Sahulat <no-reply@sahulat.pk>";
  const subject = `Sahulat Booking Confirmed — ${booking.referenceCode}`;

  const html = `
    <div style="font-family: 'Plus Jakarta Sans', Arial, sans-serif; max-width: 560px; margin: 0 auto; color: #0f172a;">
      <h2 style="color: #065f46; margin-bottom: 8px;">Sahulat · سہولت</h2>
      <p style="margin: 0 0 16px;">Your service request has been recorded.</p>
      <div style="border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px;">
        <p style="margin: 4px 0;"><strong>Reference:</strong> ${escapeHtml(booking.referenceCode)}</p>
        <p style="margin: 4px 0;"><strong>Service:</strong> ${escapeHtml(booking.serviceTitleEn)}</p>
        <p style="margin: 4px 0;"><strong>Provider:</strong> ${escapeHtml(booking.providerName)}</p>
        <p style="margin: 4px 0;"><strong>Schedule:</strong> ${escapeHtml(booking.scheduledDate)} · ${escapeHtml(booking.scheduledSlot)}</p>
        <p style="margin: 4px 0;"><strong>City:</strong> ${escapeHtml(booking.city)}</p>
        <p style="margin: 4px 0;"><strong>Total:</strong> Rs. ${Number(booking.amountPkr).toLocaleString("en-PK")}</p>
      </div>
    </div>
  `;

  if (!transporter || !to) {
    return { dispatched: false, mode: "preview_skipped" };
  }

  try {
    await transporter.sendMail({ from, to, subject, html });
    return { dispatched: true, mode: "smtp" };
  } catch (err) {
    console.warn("[Sahulat Mail] Failed to send email:", err.message);
    return { dispatched: false, mode: "error" };
  }
}

export async function sendBillReceiptEmail({ to, payment }) {
  const transporter = createTransporter();
  const from =
    process.env.MAIL_FROM?.trim() ||
    process.env.EMAIL_FROM?.trim() ||
    "Sahulat Bills <receipts@sahulat.pk>";
  const subject = `Sahulat Bill Receipt — ${payment.receiptCode} (${payment.billerCode})`;

  const html = `
    <div style="font-family: 'Plus Jakarta Sans', Arial, sans-serif; max-width: 560px; margin: 0 auto; color: #0f172a;">
      <h2 style="color: #065f46; margin-bottom: 8px;">Sahulat Bill Receipt · بل کی رسید</h2>
      <div style="border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px;">
        <p style="margin: 4px 0;"><strong>Receipt:</strong> ${escapeHtml(payment.receiptCode)}</p>
        <p style="margin: 4px 0;"><strong>Biller:</strong> ${escapeHtml(payment.billerNameEn)}</p>
        <p style="margin: 4px 0;"><strong>Consumer #:</strong> ${escapeHtml(payment.consumerNumber)}</p>
        <p style="margin: 4px 0;"><strong>Month:</strong> ${escapeHtml(payment.billingMonth)}</p>
        <p style="margin: 4px 0;"><strong>Total Paid:</strong> Rs. ${Number(payment.totalPkr).toLocaleString("en-PK")}</p>
      </div>
    </div>
  `;

  if (!transporter || !to) {
    return { dispatched: false, mode: "preview_skipped" };
  }

  try {
    await transporter.sendMail({ from, to, subject, html });
    return { dispatched: true, mode: "smtp" };
  } catch (err) {
    console.warn("[Sahulat Mail] Bill receipt email error:", err.message);
    return { dispatched: false, mode: "error" };
  }
}
