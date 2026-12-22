import express from "express";
import {
  confirmBookingPayment,
  getPaymentHistory,
  processRefund,
} from "../controllers/paymentController.js";
import { protect, requireRole } from "../middleware/auth.js";

const paymentRouter = express.Router();

// Authenticated customer payment endpoints
paymentRouter.post("/confirm", protect, confirmBookingPayment);
paymentRouter.get("/history", protect, getPaymentHistory);

// Owner / Admin refund settlement endpoint
paymentRouter.post(
  "/process-refund",
  protect,
  requireRole("owner", "admin"),
  processRefund
);

export default paymentRouter;