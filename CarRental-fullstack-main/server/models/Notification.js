import mongoose from "mongoose";

const { ObjectId } = mongoose.Schema.Types;

const notificationSchema = new mongoose.Schema(
  {
    user: {
      type: ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 600,
    },
    type: {
      type: String,
      enum: [
        "booking",
        "booking_confirmed",
        "booking_cancelled",
        "payment",
        "kyc",
        "maintenance",
        "general",
      ],
      default: "general",
      index: true,
    },
    bookingId: {
      type: ObjectId,
      ref: "Booking",
      default: null,
      index: true,
    },
    carId: {
      type: ObjectId,
      ref: "Car",
      default: null,
    },
    meta: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },
    readAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Keep `read` in sync for clients checking either `isRead` or `read`
notificationSchema.virtual("read").get(function () {
  return Boolean(this.isRead);
});

notificationSchema.methods.markRead = async function () {
  if (!this.isRead) {
    this.isRead = true;
    this.readAt = new Date();
    await this.save();
  }
  return this;
};

// Fast query for a user's unread/recent notifications and feed pagination
notificationSchema.index({ user: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ user: 1, createdAt: -1 });

const Notification =
  mongoose.models.Notification ||
  mongoose.model("Notification", notificationSchema);

export default Notification;