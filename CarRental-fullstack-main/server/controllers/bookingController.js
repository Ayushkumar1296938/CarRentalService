import Booking from "../models/Booking.js";
import Car from "../models/Car.js";
import { calculateBookingPrice, calculateRefundAmount } from "../services/pricingService.js";
import { notifyBookingEvent } from "../utils/notify.js";

/**
 * Helper: checks if a car has any overlapping active/confirmed/locked booking
 * (ignoring cancelled/completed bookings and expired unpaid slot locks).
 */
const hasDateOverlap = async (carId, pickupDate, returnDate, excludeBookingId = null) => {
  const start = new Date(pickupDate);
  const end = new Date(returnDate);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
    throw new Error("Invalid pickup or return date range");
  }

  const now = new Date();

  const query = {
    car: carId,
    status: { $in: ["pending", "confirmed", "active"] },
    pickupDate: { $lt: end },
    returnDate: { $gt: start },
    $or: [
      { status: { $in: ["confirmed", "active"] } },
      { paymentStatus: "paid" },
      { status: "pending", paymentStatus: "unpaid", lockExpiresAt: { $gt: now } },
    ],
  };

  if (excludeBookingId) {
    query._id = { $ne: excludeBookingId };
  }

  const conflictingBooking = await Booking.findOne(query).lean();
  return Boolean(conflictingBooking);
};

async function dispatchBookingNotifications(payload) {
  try {
    const results = await notifyBookingEvent(payload);
    if (Array.isArray(results)) {
      results.forEach((res) => {
        if (res?.status === "rejected") {
          console.error("Notification dispatch rejected:", res.reason);
        }
      });
    }
  } catch (error) {
    console.error("Notification dispatch error:", error.message);
  }
}

// POST /api/bookings/check-availability
export const checkAvailability = async (req, res) => {
  try {
    const { carId, car, pickupDate, returnDate } = req.body;
    const targetCarId = carId || car;

    if (!targetCarId || !pickupDate || !returnDate) {
      return res.json({
        success: false,
        available: false,
        message: "Car ID, pickup date, and return date are required",
      });
    }

    const carDoc = await Car.findById(targetCarId).lean();
    if (!carDoc) {
      return res.json({ success: false, available: false, message: "Car not found" });
    }

    if (!carDoc.isAvaliable || carDoc.maintenanceStatus !== "active") {
      return res.json({
        success: true,
        available: false,
        message: "Car is currently unavailable or under maintenance",
      });
    }

    const overlap = await hasDateOverlap(targetCarId, pickupDate, returnDate);
    const priceBreakdown = calculateBookingPrice(carDoc, pickupDate, returnDate);

    return res.json({
      success: true,
      available: !overlap,
      message: overlap
        ? "Selected dates are already booked or locked"
        : "Car is available for selected dates",
      priceBreakdown,
    });
  } catch (error) {
    return res.json({ success: false, available: false, message: error.message });
  }
};

// POST /api/bookings/create
export const createBooking = async (req, res) => {
  try {
    const userId = req.user?._id;
    const {
      carId,
      car,
      pickupDate,
      returnDate,
      pickupLocation = "",
      dropLocation = "",
      paymentId = "",
      paymentOrderId = "",
      paymentStatus,
    } = req.body;

    const targetCarId = carId || car;

    if (!userId || !targetCarId || !pickupDate || !returnDate) {
      return res.json({
        success: false,
        message: "Missing required booking details",
      });
    }

    const carDoc = await Car.findById(targetCarId);
    if (!carDoc) {
      return res.json({ success: false, message: "Car not found" });
    }

    if (!carDoc.isAvaliable || carDoc.maintenanceStatus !== "active") {
      return res.json({
        success: false,
        message: "This car is not available for booking right now",
      });
    }

    const overlap = await hasDateOverlap(targetCarId, pickupDate, returnDate);
    if (overlap) {
      return res.json({
        success: false,
        message: "Car is already booked for the selected dates",
      });
    }

    const priceBreakdown = calculateBookingPrice(carDoc, pickupDate, returnDate);
    const isPaid = Boolean(paymentId) || paymentStatus === "paid";

    // Temporary 10-minute checkout lock for unpaid pending bookings
    const lockExpiresAt = isPaid ? null : new Date(Date.now() + 10 * 60 * 1000);

    const newBooking = await Booking.create({
      car: carDoc._id,
      user: userId,
      owner: carDoc.owner,
      pickupDate: new Date(pickupDate),
      returnDate: new Date(returnDate),
      pickupLocation: pickupLocation || carDoc.location || "",
      dropLocation: dropLocation || pickupLocation || carDoc.location || "",
      status: isPaid ? "confirmed" : "pending",
      price: priceBreakdown.totalPayable,
      priceBreakdown,
      paymentStatus: isPaid ? "paid" : "unpaid",
      paymentId: paymentId || "",
      paymentOrderId: paymentOrderId || "",
      lockExpiresAt,
    });

    await Car.findByIdAndUpdate(carDoc._id, { $inc: { totalBookings: 1 } });

    const carLabel = `${carDoc.brand || ""} ${carDoc.model || ""}`.trim() || "vehicle";
    await dispatchBookingNotifications({
      userId,
      ownerId: carDoc.owner,
      bookingId: newBooking._id,
      carId: carDoc._id,
      carLabel,
      status: newBooking.status,
    });

    return res.json({
      success: true,
      message: isPaid ? "Booking confirmed successfully" : "Booking slot locked for 10 minutes",
      booking: newBooking,
    });
  } catch (error) {
    return res.json({ success: false, message: error.message });
  }
};

// GET /api/bookings/user
export const getUserBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({ user: req.user._id })
      .populate("car")
      .populate("owner", "name email phone")
      .sort({ createdAt: -1 });

    return res.json({ success: true, bookings });
  } catch (error) {
    return res.json({ success: false, message: error.message });
  }
};

// GET /api/bookings/owner
export const getOwnerBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({ owner: req.user._id })
      .populate("car")
      .populate("user", "name email phone kycStatus")
      .sort({ createdAt: -1 });

    return res.json({ success: true, bookings });
  } catch (error) {
    return res.json({ success: false, message: error.message });
  }
};

// POST /api/bookings/change-status
export const changeBookingStatus = async (req, res) => {
  try {
    const { bookingId, status } = req.body;
    const validStatuses = ["pending", "confirmed", "active", "completed", "cancelled"];

    if (!bookingId || !validStatuses.includes(status)) {
      return res.json({ success: false, message: "Invalid booking ID or status" });
    }

    const booking = await Booking.findById(bookingId).populate("car");
    if (!booking) {
      return res.json({ success: false, message: "Booking not found" });
    }

    const ownerId = booking.owner?._id || booking.owner;
    const customerId = booking.user?._id || booking.user;
    const isOwner = String(ownerId) === String(req.user._id);
    const isAdmin = req.user.role === "admin";
    if (!isOwner && !isAdmin) {
      return res.json({ success: false, message: "Unauthorized to update this booking" });
    }

    booking.status = status;
    if (status === "confirmed" || status === "active" || status === "completed") {
      booking.lockExpiresAt = null;
    }

    if (status === "cancelled") {
      const refund = calculateRefundAmount(booking, isAdmin ? "admin" : "owner");
      booking.refundAmount = refund;
      booking.cancelledBy = isAdmin ? "admin" : "owner";
      if (booking.paymentStatus === "paid" && refund > 0) {
        booking.paymentStatus = "refund_pending";
      }
    }

    await booking.save();

    const carId = booking.car?._id || booking.car;
    const carLabel = booking.car
      ? `${booking.car.brand || ""} ${booking.car.model || ""}`.trim() || "vehicle"
      : "vehicle";

    await dispatchBookingNotifications({
      userId: customerId,
      ownerId,
      bookingId: booking._id,
      carId,
      carLabel,
      status,
      refundAmount: booking.refundAmount,
    });

    return res.json({
      success: true,
      message: `Booking marked as ${status}`,
      booking,
    });
  } catch (error) {
    return res.json({ success: false, message: error.message });
  }
};

// POST /api/bookings/cancel
export const cancelBooking = async (req, res) => {
  try {
    const { bookingId, reason = "" } = req.body;

    if (!bookingId) {
      return res.json({ success: false, message: "Booking ID is required" });
    }

    const booking = await Booking.findById(bookingId).populate("car");
    if (!booking) {
      return res.json({ success: false, message: "Booking not found" });
    }

    const ownerId = booking.owner?._id || booking.owner;
    const customerId = booking.user?._id || booking.user;
    const isCustomer = String(customerId) === String(req.user._id);
    const isOwner = String(ownerId) === String(req.user._id);
    const isAdmin = req.user.role === "admin";

    if (!isCustomer && !isOwner && !isAdmin) {
      return res.json({ success: false, message: "Unauthorized to cancel this booking" });
    }

    if (booking.status === "cancelled") {
      return res.json({ success: false, message: "Booking is already cancelled" });
    }

    if (booking.status === "completed") {
      return res.json({
        success: false,
        message: "Completed bookings cannot be cancelled",
      });
    }

    const actor = isAdmin ? "admin" : isOwner ? "owner" : "user";
    const refundAmount =
      booking.paymentStatus === "paid" ? calculateRefundAmount(booking, actor) : 0;

    booking.status = "cancelled";
    booking.lockExpiresAt = null;
    booking.cancelledBy = actor;
    booking.cancellationReason = String(reason || "Cancelled by user").trim();
    booking.refundAmount = refundAmount;

    if (booking.paymentStatus === "paid" && refundAmount > 0) {
      booking.paymentStatus = "refund_pending";
    }

    await booking.save();

    const carId = booking.car?._id || booking.car;
    const carLabel = booking.car
      ? `${booking.car.brand || ""} ${booking.car.model || ""}`.trim() || "vehicle"
      : "vehicle";

    await dispatchBookingNotifications({
      userId: customerId,
      ownerId,
      bookingId: booking._id,
      carId,
      carLabel,
      status: "cancelled",
      refundAmount,
    });

    return res.json({
      success: true,
      message:
        refundAmount > 0
          ? `Booking cancelled. Refund of ₹${refundAmount} initiated.`
          : "Booking cancelled successfully.",
      refundAmount,
      booking,
    });
  } catch (error) {
    return res.json({ success: false, message: error.message });
  }
};