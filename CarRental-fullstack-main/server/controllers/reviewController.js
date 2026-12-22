import mongoose from "mongoose";
import Review from "../models/Review.js";
import Booking from "../models/Booking.js";
import Car from "../models/Car.js";

/**
 * Helper: recalculates and updates averageRating & totalReviews on a Car.
 */
const recalculateCarRating = async (carId) => {
  const objectId = new mongoose.Types.ObjectId(carId);
  const stats = await Review.aggregate([
    { $match: { car: objectId } },
    {
      $group: {
        _id: "$car",
        avgRating: { $avg: "$rating" },
        totalReviews: { $sum: 1 },
      },
    },
  ]);

  if (stats.length > 0) {
    await Car.findByIdAndUpdate(carId, {
      averageRating: Number(stats[0].avgRating.toFixed(1)),
      totalReviews: stats[0].totalReviews,
    });
  } else {
    await Car.findByIdAndUpdate(carId, {
      averageRating: 0,
      totalReviews: 0,
    });
  }
};

// POST /api/reviews/add
export const addReview = async (req, res) => {
  try {
    const userId = req.user._id;
    const { bookingId, rating, comment = "", tags = [] } = req.body;

    if (!bookingId || !rating) {
      return res.json({
        success: false,
        message: "Booking ID and rating are required",
      });
    }

    const numericRating = Number(rating);
    if (Number.isNaN(numericRating) || numericRating < 1 || numericRating > 5) {
      return res.json({
        success: false,
        message: "Rating must be between 1 and 5",
      });
    }

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res.json({ success: false, message: "Booking not found" });
    }

    if (String(booking.user) !== String(userId)) {
      return res.json({
        success: false,
        message: "You can only review your own bookings",
      });
    }

    if (booking.status !== "completed") {
      return res.json({
        success: false,
        message: "Reviews are allowed only after trip completion",
      });
    }

    const existing = await Review.findOne({ booking: bookingId });
    if (existing) {
      return res.json({
        success: false,
        message: "You have already reviewed this booking",
      });
    }

    const review = await Review.create({
      car: booking.car,
      user: userId,
      booking: booking._id,
      rating: numericRating,
      comment: String(comment).trim(),
      tags: Array.isArray(tags) ? tags.map((t) => String(t).trim()).filter(Boolean) : [],
    });

    await recalculateCarRating(booking.car);

    return res.json({
      success: true,
      message: "Review submitted successfully",
      review,
    });
  } catch (error) {
    console.log(error.message);
    return res.json({ success: false, message: error.message });
  }
};

// GET /api/reviews/car/:carId
export const getCarReviews = async (req, res) => {
  try {
    const { carId } = req.params;
    if (!carId) {
      return res.json({ success: false, message: "Car ID is required" });
    }

    const reviews = await Review.find({ car: carId })
      .populate("user", "name image")
      .sort({ createdAt: -1 });

    return res.json({ success: true, reviews });
  } catch (error) {
    console.log(error.message);
    return res.json({ success: false, message: error.message });
  }
};

// GET /api/reviews/user
export const getUserReviews = async (req, res) => {
  try {
    const reviews = await Review.find({ user: req.user._id })
      .populate("car", "brand model image")
      .sort({ createdAt: -1 });

    return res.json({ success: true, reviews });
  } catch (error) {
    console.log(error.message);
    return res.json({ success: false, message: error.message });
  }
};

// DELETE /api/reviews/:reviewId
export const deleteReview = async (req, res) => {
  try {
    const { reviewId } = req.params;
    const review = await Review.findById(reviewId);

    if (!review) {
      return res.json({ success: false, message: "Review not found" });
    }

    const isOwner = String(review.user) === String(req.user._id);
    const isAdmin = req.user.role === "admin";
    if (!isOwner && !isAdmin) {
      return res.json({ success: false, message: "Unauthorized" });
    }

    const carId = review.car;
    await review.deleteOne();
    await recalculateCarRating(carId);

    return res.json({
      success: true,
      message: "Review deleted successfully",
    });
  } catch (error) {
    console.log(error.message);
    return res.json({ success: false, message: error.message });
  }
};