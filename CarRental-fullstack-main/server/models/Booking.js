import mongoose from "mongoose";
const { ObjectId } = mongoose.Schema.Types;

const priceBreakdownSchema = new mongoose.Schema(
  {
    days: { type: Number, required: true, min: 1 },
    baseAmount: { type: Number, required: true, min: 0 },
    surgeAmount: { type: Number, default: 0, min: 0 },
    discountAmount: { type: Number, default: 0, min: 0 },
    taxAmount: { type: Number, default: 0, min: 0 },
    securityDeposit: { type: Number, default: 0, min: 0 },
    refundableAmount: { type: Number, default: 0, min: 0 },
    totalPayable: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const bookingSchema = new mongoose.Schema(
  {
    car: { type: ObjectId, ref: "Car", required: true, index: true },
    user: { type: ObjectId, ref: "User", required: true, index: true },
    owner: { type: ObjectId, ref: "User", required: true, index: true },

    pickupDate: { type: Date, required: true, index: true },
    returnDate: { type: Date, required: true, index: true },

    pickupLocation: { type: String, trim: true, default: "" },
    dropLocation: { type: String, trim: true, default: "" },

    status: {
      type: String,
      enum: ["pending", "confirmed", "active", "completed", "cancelled"],
      default: "pending",
      index: true,
    },

    // Kept for backwards compatibility with existing frontend/controller
    price: { type: Number, required: true, min: 0 },

    // Detailed dynamic pricing breakdown
    priceBreakdown: {
      type: priceBreakdownSchema,
      default: null,
    },

    // Payment & refund tracking
    paymentStatus: {
      type: String,
      enum: ["unpaid", "paid", "refund_pending", "refunded", "failed"],
      default: "unpaid",
      index: true,
    },
    paymentId: { type: String, default: "", trim: true },
    paymentOrderId: { type: String, default: "", trim: true },
    refundAmount: { type: Number, default: 0, min: 0 },

    // Temporary checkout hold to prevent double booking (e.g., 10 mins)
    lockExpiresAt: { type: Date, default: null, index: true },

    // Cancellation & review tracking
    cancelledBy: {
      type: String,
      enum: ["user", "owner", "admin", "system", null],
      default: null,
    },
    cancellationReason: { type: String, default: "", trim: true },
    isReviewed: { type: Boolean, default: false },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

bookingSchema.virtual("isSlotLocked").get(function () {
  return (
    this.status === "pending" &&
    this.paymentStatus !== "paid" &&
    Boolean(this.lockExpiresAt) &&
    new Date(this.lockExpiresAt).getTime() > Date.now()
  );
});

// Compound index to quickly check date overlaps for a car
bookingSchema.index({ car: 1, pickupDate: 1, returnDate: 1, status: 1 });

const Booking = mongoose.model("Booking", bookingSchema);

export default Booking;