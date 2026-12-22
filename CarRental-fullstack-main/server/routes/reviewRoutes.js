import express from "express";
import {
  addReview,
  deleteReview,
  getCarReviews,
  getUserReviews,
} from "../controllers/reviewController.js";
import { protect } from "../middleware/auth.js";

const reviewRouter = express.Router();

// Public car reviews feed
reviewRouter.get("/car/:carId", getCarReviews);

// Authenticated user review endpoints
reviewRouter.post("/add", protect, addReview);
reviewRouter.get("/user", protect, getUserReviews);
reviewRouter.delete("/:reviewId", protect, deleteReview);

export default reviewRouter;