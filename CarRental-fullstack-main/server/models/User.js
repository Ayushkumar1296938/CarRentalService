import mongoose from "mongoose";

const preferencesSchema = new mongoose.Schema(
  {
    preferredCategory: { type: String, default: "", trim: true }, // e.g., "SUV", "Sedan", "EV"
    preferredFuel: { type: String, default: "", trim: true },     // e.g., "Petrol", "Electric"
    preferredTransmission: { type: String, default: "", trim: true }, // e.g., "Automatic", "Manual"
    maxDailyBudget: { type: Number, default: null, min: 0 },      // e.g., 3000
    preferredCity: { type: String, default: "", trim: true },     // e.g., "Kochi", "Patna"
    tripStyle: [{ type: String, trim: true }],                    // e.g., ["Family", "Weekend"]
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: { type: String, required: true },
    role: { type: String, enum: ["owner", "user", "admin"], default: "user" },
    image: { type: String, default: "" },

    // Contact & KYC / Driving License Verification
    phone: { type: String, default: "", trim: true },
    drivingLicenseNumber: { type: String, default: "", trim: true, uppercase: true },
    drivingLicenseUrl: { type: String, default: "" },
    kycStatus: {
      type: String,
      enum: ["not_submitted", "pending", "verified", "rejected"],
      default: "not_submitted",
    },
    kycRejectionReason: { type: String, default: "", trim: true },

    // Smart Recommendation & Personalization Preferences
    preferences: {
      type: preferencesSchema,
      default: () => ({}),
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

userSchema.virtual("isKycVerified").get(function () {
  return this.kycStatus === "verified";
});

const User = mongoose.model("User", userSchema);

export default User;