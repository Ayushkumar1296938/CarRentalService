import mongoose from "mongoose";
import nodemailer from "nodemailer";
import Notification from "../models/Notification.js";
import User from "../models/User.js";

const ALLOWED_TYPES = new Set([
  "booking",
  "booking_confirmed",
  "booking_cancelled",
  "payment",
  "kyc",
  "maintenance",
  "general",
]);

let cachedTransporter = null;

function toValidObjectId(id) {
  if (!id) return undefined;
  const str = String(id);
  return mongoose.Types.ObjectId.isValid(str) ? str : undefined;
}

function normalizeType(type) {
  return ALLOWED_TYPES.has(type) ? type : "general";
}

const getMailTransporter = () => {
  if (cachedTransporter) return cachedTransporter;

  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    return null;
  }

  cachedTransporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT) || 587,
    secure: Number(SMTP_PORT) === 465,
    auth: {
      user: SMTP_USER,
      pass: SMTP_PASS,
    },
  });

  return cachedTransporter;
};

export const sendEmailAlert = async ({ to, subject, text, html }) => {
  if (!to || !subject) return { sent: false, reason: "missing_recipient_or_subject" };

  const transporter = getMailTransporter();
  if (!transporter) {
    return { sent: false, reason: "smtp_not_configured" };
  }

  try {
    await transporter.sendMail({
      from: process.env.SMTP_FROM || `"SmartDrive Rentals" <${process.env.SMTP_USER}>`,
      to,
      subject,
      text: text || "",
      html: html || `<p>${text || ""}</p>`,
    });
    return { sent: true };
  } catch (error) {
    console.error("Email alert failed:", error.message);
    return { sent: false, reason: error.message };
  }
};

export const createNotification = async ({
  userId,
  title,
  message,
  type = "general",
  bookingId = null,
  carId = null,
  meta = null,
  sendEmail = false,
  emailSubject = "",
  emailHtml = "",
}) => {
  const validUserId = toValidObjectId(userId);
  if (!validUserId || !title || !message) {
    return null;
  }

  try {
    const cleanTitle = String(title).trim();
    const cleanMessage = String(message).trim();

    const notification = await Notification.create({
      user: validUserId,
      title: cleanTitle,
      message: cleanMessage,
      type: normalizeType(type),
      bookingId: toValidObjectId(bookingId),
      carId: toValidObjectId(carId),
      meta,
      isRead: false,
      readAt: null,
    });

    if (sendEmail) {
      const targetUser = await User.findById(validUserId).select("email name").lean();
      if (targetUser?.email) {
        const plainText = `Hi ${targetUser.name || "there"},\n\n${cleanMessage}`;
        await sendEmailAlert({
          to: targetUser.email,
          subject: emailSubject || cleanTitle,
          text: plainText,
          html: emailHtml || `<p>${plainText.replace(/\n/g, "<br/>")}</p>`,
        });
      }
    }

    return notification;
  } catch (error) {
    console.error("Failed to create notification:", error.message);
    return null;
  }
};

export const notifyBookingEvent = async ({
  userId,
  ownerId = null,
  bookingId = null,
  carId = null,
  carLabel = "vehicle",
  status = "pending",
  refundAmount = 0,
}) => {
  const tasks = [];
  const meta = { bookingId: bookingId ? String(bookingId) : null, status };

  if (status === "pending") {
    tasks.push(
      createNotification({
        userId,
        title: "Booking Request Submitted",
        message: `Your booking request for ${carLabel} is pending confirmation.`,
        type: "booking",
        bookingId,
        carId,
        meta,
        sendEmail: true,
      })
    );

    if (ownerId && String(ownerId) !== String(userId)) {
      tasks.push(
        createNotification({
          userId: ownerId,
          title: "New Booking Request",
          message: `A customer requested a booking for ${carLabel}.`,
          type: "booking",
          bookingId,
          carId,
          meta,
        })
      );
    }
  } else if (status === "confirmed") {
    tasks.push(
      createNotification({
        userId,
        title: "Booking Confirmed",
        message: `Great news! Your booking for ${carLabel} has been confirmed.`,
        type: "booking_confirmed",
        bookingId,
        carId,
        meta,
        sendEmail: true,
      })
    );

    if (ownerId && String(ownerId) !== String(userId)) {
      tasks.push(
        createNotification({
          userId: ownerId,
          title: "Booking Confirmed",
          message: `Booking for ${carLabel} is now confirmed.`,
          type: "booking_confirmed",
          bookingId,
          carId,
          meta,
        })
      );
    }
  } else if (status === "active") {
    tasks.push(
      createNotification({
        userId,
        title: "Trip Started",
        message: `Your trip for ${carLabel} is now active. Drive safe!`,
        type: "booking",
        bookingId,
        carId,
        meta,
      })
    );
  } else if (status === "completed") {
    tasks.push(
      createNotification({
        userId,
        title: "Trip Completed",
        message: `Your rental for ${carLabel} is complete. Feel free to leave a review!`,
        type: "booking",
        bookingId,
        carId,
        meta,
      })
    );
  } else if (status === "cancelled") {
    const refundNote =
      Number(refundAmount) > 0 ? ` Eligible refund: ₹${Math.round(refundAmount)}.` : "";
    tasks.push(
      createNotification({
        userId,
        title: "Booking Cancelled",
        message: `Your booking for ${carLabel} has been cancelled.${refundNote}`,
        type: "booking_cancelled",
        bookingId,
        carId,
        meta,
        sendEmail: true,
      })
    );

    if (ownerId && String(ownerId) !== String(userId)) {
      tasks.push(
        createNotification({
          userId: ownerId,
          title: "Booking Cancelled",
          message: `Booking for ${carLabel} was cancelled.`,
          type: "booking_cancelled",
          bookingId,
          carId,
          meta,
        })
      );
    }
  }

  return Promise.allSettled(tasks);
};

export const notifyKycStatus = async ({ userId, status, reason = "" }) => {
  const messages = {
    pending: {
      title: "KYC Under Review",
      message: "Your driving license has been submitted and is currently under verification.",
    },
    verified: {
      title: "KYC Verified",
      message: "Your driving license is verified. You can now book vehicles seamlessly.",
    },
    rejected: {
      title: "KYC Verification Rejected",
      message: reason
        ? `Your KYC was rejected: ${reason}. Please re-upload a clear document.`
        : "Your KYC verification was rejected. Please re-upload a valid driving license.",
    },
  };

  const selected = messages[status];
  if (!selected) return null;

  return createNotification({
    userId,
    title: selected.title,
    message: selected.message,
    type: "kyc",
    meta: { kycStatus: status },
    sendEmail: true,
  });
};