import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import nodemailer from "nodemailer";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const templatesDir = path.join(__dirname, "..", "templates");

const renderTemplate = (templateFile, variables) => {
  const filePath = path.join(templatesDir, templateFile);
  let html = fs.readFileSync(filePath, "utf-8");

  for (const [key, value] of Object.entries(variables)) {
    html = html.replaceAll(`{{${key}}}`, String(value ?? ""));
  }

  return html;
};

const createTransporter = () => {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;

  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    throw new Error("SMTP settings (SMTP_HOST, SMTP_USER, SMTP_PASS) are missing in .env");
  }

  const port = Number(SMTP_PORT) || 587;

  return nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure: port === 465,
    auth: {
      user: SMTP_USER,
      pass: SMTP_PASS,
    },
  });
};

export const sendEmail = async ({ to, subject, text, html }) => {
  const transporter = createTransporter();

  const info = await transporter.sendMail({
    from: process.env.EMAIL_FROM || process.env.SMTP_USER,
    to,
    subject,
    text,
    html,
  });

  return { messageId: info.messageId };
};

export const sendRentalConfirmationEmail = async ({ user, order }) => {
  const orderDateStr = new Date(order.orderDate).toDateString();
  const dueDateStr = new Date(order.dueDate).toDateString();

  const itemRows = order.items
    .map(
      (item) => `
      <tr>
        <td style="padding: 10px; border: 1px solid #e2e8f0;">${item.title}</td>
        <td style="padding: 10px; border: 1px solid #e2e8f0;">${item.format}</td>
        <td style="padding: 10px; border: 1px solid #e2e8f0; text-align: center;">${item.quantity}</td>
        <td style="padding: 10px; border: 1px solid #e2e8f0; text-align: right;">$${(item.feePerCopy * item.quantity).toFixed(2)}</td>
      </tr>
    `
    )
    .join("");

  const itemLinesText = order.items
    .map(
      (item) =>
        `- ${item.title} (${item.format}) x${item.quantity} = $${(item.feePerCopy * item.quantity).toFixed(2)}`
    )
    .join("\n");

  const html = renderTemplate("rentalConfirmation.html", {
    userName: user.name,
    orderId: order._id,
    orderDate: orderDateStr,
    dueDate: dueDateStr,
    itemRows,
    totalFee: order.totalFee.toFixed(2),
  });

  const text = `Hi ${user.name},

Your book rental order is confirmed!

Order ID: ${order._id}
Rental Date: ${orderDateStr}
Due Date: ${dueDateStr}

Books Rented:
${itemLinesText}

Total Rental Fee: $${order.totalFee.toFixed(2)}

Please return your rented books on or before ${dueDateStr}.`;

  return sendEmail({
    to: user.email,
    subject: `Rental Confirmation - Order #${order._id}`,
    text,
    html,
  });
};

export const sendPasswordResetEmail = async ({ user, resetUrl, expiresMinutes = 15 }) => {
  const html = renderTemplate("resetPassword.html", {
    userName: user.name,
    resetUrl,
    expiresMinutes,
  });

  const text = `Hi ${user.name},

Reset your Library Rental password using this link (expires in ${expiresMinutes} minutes):
${resetUrl}

If you didn't request this, you can ignore this email.`;

  return sendEmail({
    to: user.email,
    subject: "Reset Your Password - Library Rental",
    text,
    html,
  });
};
