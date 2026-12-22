import mongoose from "mongoose";
const { ObjectId } = mongoose.Schema.Types;

const pricingRulesSchema = new mongoose.Schema(
  {
    weekendSurgeMultiplier: { type: Number, default: 1.2, min: 1, max: 5 },
    weeklyDiscountPercent: { type: Number, default: 10, min: 0, max: 80 },
    monthlyDiscountPercent: { type: Number, default: 20, min: 0, max: 80 },
    securityDeposit: { type: Number, default: 2000, min: 0 },
  },
  { _id: false }
);

const carSchema = new mongoose.Schema(
  {
    owner: { type: ObjectId, ref: "User", required: true, index: true },
    brand: { type: String, required: true, trim: true, index: true },
    model: { type: String, required: true, trim: true },
    image: { type: String, required: true },
    gallery: [{ type: String }],
    year: { type: Number, required: true },
    category: {
      type: String,
      required: true,
      enum: ["Sedan", "SUV", "Hatchback", "Luxury", "EV", "Convertible", "Van"],
      index: true,
    },
    seating_capacity: { type: Number, required: true, min: 1, max: 20 },
    fuel_type: {
      type: String,
      required: true,
      enum: ["Petrol", "Diesel", "Electric", "Hybrid", "CNG", "Gas"],
      index: true,
    },
    transmission: {
      type: String,
      required: true,
      enum: ["Automatic", "Manual", "Semi-Automatic"],
      index: true,
    },
    pricePerDay: { type: Number, required: true, min: 0, index: true },
    location: { type: String, required: true, trim: true, index: true },
    description: { type: String, required: true },

    // Existing field kept for backward compatibility with controllers & client
    isAvaliable: { type: Boolean, default: true, index: true },

    // Smart Fleet Fields
    features: [{ type: String, trim: true }],
    idealFor: [{ type: String, trim: true }],
    pricingRules: {
      type: pricingRulesSchema,
      default: () => ({}),
    },
    maintenanceStatus: {
      type: String,
      enum: ["active", "under_maintenance", "retired"],
      default: "active",
      index: true,
    },
    retiredAt: { type: Date, default: null },
    averageRating: { type: Number, default: 0, min: 0, max: 5 },
    totalReviews: { type: Number, default: 0, min: 0 },
    totalBookings: { type: Number, default: 0, min: 0 },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

carSchema.virtual("isBookable").get(function () {
  return Boolean(this.isAvaliable) && this.maintenanceStatus === "active";
});

carSchema.index({ owner: 1, maintenanceStatus: 1, createdAt: -1 });
carSchema.index({ location: 1, isAvaliable: 1, pricePerDay: 1 });
carSchema.index({ brand: "text", model: "text", description: "text", location: "text" });

const Car = mongoose.models.Car || mongoose.model("Car", carSchema);

export default Car;