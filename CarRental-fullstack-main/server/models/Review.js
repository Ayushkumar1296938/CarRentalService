import mongoose from "mongoose";
const { ObjectId } = mongoose.Schema.Types;

const reviewSchema = new mongoose.Schema(
  {
    car: {
      type: ObjectId,
      ref: "Car",
      required: true,
      index: true,
    },
    user: {
      type: ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    booking: {
      type: ObjectId,
      ref: "Booking",
      required: true,
      unique: true, // Prevents duplicate reviews for the same booking
      index: true,
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    comment: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },
    tags: [
      {
        type: String,
        trim: true,
      },
    ], // e.g., ["Clean Car", "Smooth Ride", "On-time Pickup"]
  },
  { timestamps: true }
);

// Compound index for fast car review listing & aggregation
reviewSchema.index({ car: 1, createdAt: -1 });

const Review = mongoose.model("Review", reviewSchema);

export default Review;