import express from "express";
import { getAnalyticsOverview } from "../controllers/analyticsController.js";
import { protect, requireRole } from "../middleware/auth.js";

const analyticsRouter = express.Router();

// Owner / Admin fleet & revenue analytics
analyticsRouter.get(
  "/overview",
  protect,
  requireRole("owner", "admin"),
  getAnalyticsOverview
);

export default analyticsRouter;