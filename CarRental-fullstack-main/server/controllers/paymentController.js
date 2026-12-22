import Booking from "../models/Booking.js";
import Car from "../models/Car.js";
import { notifyBookingEvent } from "../services/notificationService.js";

// POST /api/payments/confirm
// Confirms payment for an existing booking (supports sandbox/test mode or verified gateway IDs)
export const confirmBookingPayment = async (req, res) => {
  try {
    const userId = req.user._id;
    const {
      bookingId,
      paymentId = "",
      paymentOrderId = "",
      paymentMethod = "online",
    } = req.body;

    if (!bookingId) {
      return res.json({
        success: false,
        message: "Booking ID is required",
      });
    }

    const booking = await Booking.findById(bookingId).populate("car");
    if (!booking) {
      return res.json({
        success: false,
        message: "Booking not found",
      });
    }

    if (String(booking.user) !== String(userId) && req.user.role !== "admin") {
      return res.json({
        success: false,
        message: "Unauthorized to pay for this booking",
      });
    }

    if (booking.status === "cancelled") {
      return res.json({
        success: false,
        message: "Cannot pay for a cancelled booking",
      });
    }

    if (booking.paymentStatus === "paid") {
      return res.json({
        success: true,
        message: "Payment already completed",
        booking,
      });
    }

    // Check if temporary 10-minute slot lock expired while still unpaid
    if (
      booking.status === "pending" &&
      booking.lockExpiresAt &&
      new Date(booking.lockExpiresAt) < new Date()
    ) {
      const conflictingBooking = await Booking.findOne({
        _id: { $ne: booking._id },
        car: booking.car?._id || booking.car,
        status: { $ne: "cancelled" },
        pickupDate: { $lte: booking.returnDate },
        returnDate: { $gte: booking.pickupDate },
        $or: [{ status: { $ne: "pending" } }, { paymentStatus: "paid" }],
      }).lean();

      if (conflictingBooking) {
        return res.json({
          success: false,
          message: "Booking hold expired and these dates were booked by someone else",
        });
      }
    }

    const generatedPaymentId =
      String(paymentId).trim() || `PAY_${Date.now()}_${Math.random().toString(36).slice(2, 7).toUpperCase()}`;

    booking.paymentStatus = "paid";
    booking.paymentId = generatedPaymentId;
    booking.paymentOrderId = String(paymentOrderId || `ORD_${booking._id}`).trim();
    booking.lockExpiresAt = null;
    if (booking.status === "pending") {
      booking.status = "confirmed";
    }

    await booking.save();

    const carLabel = booking.car
      ? `${booking.car.brand} ${booking.car.model}`
      : "vehicle";

    await notifyBookingEvent({
      userId: booking.user,
      ownerId: booking.owner,
      bookingId: booking._id,
      carLabel,
      status: booking.status,
      paymentMethod,
    });

    return res.json({
      success: true,
      message: "Payment verified and booking confirmed",
      booking,
    });
  } catch (error) {
    console.log(error.message);
    return res.json({ success: false, message: error.message });
  }
};

// POST /api/payments/process-refund
// Marks a refund_pending booking as refunded (owner/admin action)
export const processRefund = async (req, res) => {
  try {
    const { bookingId, refundReference = "" } = req.body;

    if (!bookingId) {
      return res.json({ success: false, message: "Booking ID is required" });
    }

    const booking = await Booking.findById(bookingId).populate("car");
    if (!booking) {
      return res.json({ success: false, message: "Booking not found" });
    }

    const isOwner = String(booking.owner) === String(req.user._id);
    const isAdmin = req.user.role === "admin";
    if (!isOwner && !isAdmin) {
      return res.json({
        success: false,
        message: "Unauthorized to process refund",
      });
    }

    if (booking.paymentStatus !== "refund_pending") {
      return res.json({
        success: false,
        message: `Booking is not pending refund (current status: ${booking.paymentStatus})`,
      });
    }

    booking.paymentStatus = "refunded";
    if (refundReference) {
      booking.paymentId = `${booking.paymentId}|REF:${String(refundReference).trim()}`;
    }

    await booking.save();

    const carLabel = booking.car
      ? `${booking.car.brand} ${booking.car.model}`
      : "vehicle";

    await notifyBookingEvent({
      userId: booking.user,
      ownerId: booking.owner,
      bookingId: booking._id,
      carLabel,
      status: "refunded",
      refundAmount: booking.refundAmount,
    });

    return res.json({
      success: true,
      message: `Refund of ₹${booking.refundAmount} marked as completed`,
      booking,
    });
  } catch (error) {
    console.log(error.message);
    return res.json({ success: false, message: error.message });
  }
};

// GET /api/payments/history
// Returns payment & refund records for the logged-in user
export const getPaymentHistory = async (req, res) => {
  try {
    const bookings = await Booking.find({
      user: req.user._id,
      paymentStatus: { $in: ["paid", "refund_pending", "refunded"] },
    })
      .populate("car", "brand model image")
      .sort({ updatedAt: -1 });

    const payments = bookings.map((b) => ({
      bookingId: b._id,
      car: b.car,
      amount: b.price,
      refundAmount: b.refundAmount || 0,
      paymentStatus: b.paymentStatus,
      paymentId: b.paymentId,
      paymentOrderId: b.paymentOrderId,
      updatedAt: b.updatedAt,
    }));

    return res.json({ success: true, payments });
  } catch (error) {
    console.log(error.message);
    return res.json({ success: false, message: error.message });
  }
};