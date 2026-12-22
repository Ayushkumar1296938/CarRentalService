import Booking from "../models/Booking.js";
import Car from "../models/Car.js";
import Review from "../models/Review.js";

// GET /api/analytics/overview
// Returns revenue summary, monthly trend, status breakdown, and top-performing cars
export const getAnalyticsOverview = async (req, res) => {
  try {
    const isAdmin = req.user.role === "admin";
    const ownerFilter = isAdmin ? {} : { owner: req.user._id };
    const carFilter = isAdmin
      ? { maintenanceStatus: { $ne: "retired" } }
      : { owner: req.user._id, maintenanceStatus: { $ne: "retired" } };

    const [cars, bookings, reviews] = await Promise.all([
      Car.find(carFilter).lean(),
      Booking.find(ownerFilter).populate("car", "brand model category pricePerDay").lean(),
      Review.find().lean(),
    ]);

    const revenueStatuses = ["confirmed", "active", "completed"];
    const validRevenueBookings = bookings.filter((b) =>
      revenueStatuses.includes(b.status)
    );

    const totalRevenue = validRevenueBookings.reduce(
      (sum, b) => sum + (Number(b.price) || 0),
      0
    );

    const totalRefundsIssued = bookings.reduce(
      (sum, b) => sum + (Number(b.refundAmount) || 0),
      0
    );

    const netRevenue = Math.max(0, totalRevenue - totalRefundsIssued);

    // Last 6 months revenue trend
    const now = new Date();
    const monthlyTrend = [];
    for (let i = 5; i >= 0; i--) {
      const target = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const nextMonth = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
      const label = target.toLocaleString("en-US", {
        month: "short",
        year: "2-digit",
      });

      const monthBookings = validRevenueBookings.filter((b) => {
        const created = new Date(b.createdAt);
        return created >= target && created < nextMonth;
      });

      const revenue = monthBookings.reduce(
        (sum, b) => sum + (Number(b.price) || 0),
        0
      );

      monthlyTrend.push({
        month: label,
        revenue,
        bookingsCount: monthBookings.length,
      });
    }

    // Booking status counts
    const statusBreakdown = bookings.reduce(
      (acc, b) => {
        const key = b.status || "pending";
        acc[key] = (acc[key] || 0) + 1;
        return acc;
      },
      {
        pending: 0,
        confirmed: 0,
        active: 0,
        completed: 0,
        cancelled: 0,
      }
    );

    // Per-car revenue & booking performance
    const carStatsMap = new Map();
    for (const car of cars) {
      carStatsMap.set(String(car._id), {
        carId: car._id,
        name: `${car.brand} ${car.model}`,
        category: car.category || "General",
        averageRating: Number(car.averageRating) || 0,
        totalReviews: Number(car.totalReviews) || 0,
        bookingsCount: 0,
        revenue: 0,
      });
    }

    for (const booking of bookings) {
      const carId = booking.car?._id ? String(booking.car._id) : String(booking.car);
      if (carStatsMap.has(carId)) {
        const entry = carStatsMap.get(carId);
        entry.bookingsCount += 1;
        if (revenueStatuses.includes(booking.status)) {
          entry.revenue += Number(booking.price) || 0;
        }
      }
    }

    const topCars = Array.from(carStatsMap.values())
      .sort((a, b) => b.revenue - a.revenue || b.bookingsCount - a.bookingsCount)
      .slice(0, 5);

    const activeCars = cars.filter((c) => c.isAvaliable).length;
    const fleetUtilization =
      cars.length > 0
        ? Math.round(((cars.length - activeCars) / cars.length) * 100)
        : 0;

    return res.json({
      success: true,
      analytics: {
        totalCars: cars.length,
        totalBookings: bookings.length,
        totalReviews: reviews.length,
        totalRevenue,
        totalRefundsIssued,
        netRevenue,
        fleetUtilization,
        statusBreakdown,
        monthlyTrend,
        topCars,
      },
    });
  } catch (error) {
    console.log(error.message);
    return res.json({ success: false, message: error.message });
  }
};