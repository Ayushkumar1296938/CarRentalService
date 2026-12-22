import User from "../models/User.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import fs from "fs";
import Car from "../models/Car.js";
import imagekit from "../configs/imageKit.js";
import { getRecommendedCars } from "../services/recommendationService.js";
import { notifyKycStatus } from "../services/notificationService.js";

function safeUnlink(filePath) {
  if (!filePath) return;
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  } catch {
    // Ignore cleanup errors
  }
}

// Generate JWT Token
const generateToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: "7d" });
};

// Register User
export const registerUser = async (req, res) => {
  try {
    const { name, email, password, phone = "", preferences } = req.body;

    if (!name || !email || !password || password.length < 8) {
      return res.json({
        success: false,
        message: "Please provide name, valid email, and password (min 8 chars)",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const userExists = await User.findOne({ email: normalizedEmail });
    if (userExists) {
      return res.json({ success: false, message: "User already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      phone: phone.trim(),
      ...(preferences && typeof preferences === "object" ? { preferences } : {}),
    });

    const token = generateToken(user._id.toString());
    res.json({ success: true, token });
  } catch (error) {
    console.error("registerUser error:", error.message || error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Login User
export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;
    const normalizedEmail = (email || "").trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.json({ success: false, message: "User not found" });
    }
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.json({ success: false, message: "Invalid Credentials" });
    }
    const token = generateToken(user._id.toString());
    res.json({ success: true, token });
  } catch (error) {
    console.error("loginUser error:", error.message || error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get User data using Token (JWT)
export const getUserData = async (req, res) => {
  try {
    const { user } = req;
    res.json({ success: true, user });
  } catch (error) {
    console.error("getUserData error:", error.message || error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Update User Profile & Smart Recommendation Preferences
export const updateUserProfileAndPreferences = async (req, res) => {
  try {
    const { _id } = req.user;
    const { name, phone, preferences } = req.body;

    const user = await User.findById(_id);
    if (!user) {
      return res.json({ success: false, message: "User not found" });
    }

    if (typeof name === "string" && name.trim()) {
      user.name = name.trim();
    }
    if (typeof phone === "string") {
      user.phone = phone.trim();
    }
    if (preferences && typeof preferences === "object") {
      user.preferences = {
        ...user.preferences?.toObject?.(),
        ...preferences,
      };
    }

    await user.save();
    res.json({
      success: true,
      message: "Profile & Preferences Updated",
      user,
    });
  } catch (error) {
    console.error("updateUserProfileAndPreferences error:", error.message || error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Submit Driving License KYC Document
export const submitKyc = async (req, res) => {
  const imageFile = req.file;
  try {
    const { _id } = req.user;
    const { drivingLicenseNumber = "" } = req.body;

    if (!imageFile) {
      return res.json({
        success: false,
        message: "Driving license image is required",
      });
    }

    const fileBuffer = fs.readFileSync(imageFile.path);
    const response = await imagekit.upload({
      file: fileBuffer,
      fileName: imageFile.originalname,
      folder: "/kyc",
    });

    const optimizedUrl = imagekit.url({
      path: response.filePath,
      transformation: [
        { width: "1000" },
        { quality: "auto" },
        { format: "webp" },
      ],
    });

    const updatedUser = await User.findByIdAndUpdate(
      _id,
      {
        drivingLicenseNumber: drivingLicenseNumber.trim().toUpperCase(),
        drivingLicenseUrl: optimizedUrl,
        kycStatus: "pending",
        kycRejectionReason: "",
      },
      { new: true }
    ).select("-password");

    safeUnlink(imageFile.path);
    await notifyKycStatus({ userId: _id, status: "pending" });

    res.json({
      success: true,
      message: "KYC submitted for verification",
      user: updatedUser,
    });
  } catch (error) {
    safeUnlink(imageFile?.path);
    console.error("submitKyc error:", error.message || error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get All Cars for the Frontend (with optional filtering, search & sorting)
export const getCars = async (req, res) => {
  try {
    const {
      q,
      location,
      category,
      fuel_type,
      transmission,
      minSeats,
      maxPrice,
      sortBy,
      includeUnavailable,
    } = req.query;

    const filter = {
      maintenanceStatus: { $ne: "retired" },
    };

    if (includeUnavailable !== "true") {
      filter.isAvaliable = true;
      filter.maintenanceStatus = "active";
    }

    if (q && String(q).trim()) {
      const regex = new RegExp(String(q).trim(), "i");
      filter.$or = [{ brand: regex }, { model: regex }, { location: regex }];
    }
    if (location && String(location).trim()) {
      filter.location = new RegExp(String(location).trim(), "i");
    }
    if (category && category !== "All") {
      filter.category = category;
    }
    if (fuel_type && fuel_type !== "All") {
      filter.fuel_type = fuel_type;
    }
    if (transmission && transmission !== "All") {
      filter.transmission = transmission;
    }

    const seatsNum = Number(minSeats);
    if (minSeats !== undefined && minSeats !== "" && Number.isFinite(seatsNum)) {
      filter.seating_capacity = { $gte: seatsNum };
    }

    const priceNum = Number(maxPrice);
    if (maxPrice !== undefined && maxPrice !== "" && Number.isFinite(priceNum)) {
      filter.pricePerDay = { $lte: priceNum };
    }

    const sortMap = {
      price_asc: { pricePerDay: 1 },
      price_desc: { pricePerDay: -1 },
      rating_desc: { averageRating: -1 },
      popular: { totalBookings: -1 },
    };
    const sortOption = sortMap[sortBy] || { createdAt: -1 };

    const cars = await Car.find(filter).sort(sortOption);
    res.json({ success: true, cars });
  } catch (error) {
    console.error("getCars error:", error.message || error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get Smart Recommended Cars for User
export const getRecommendedCarsController = async (req, res) => {
  try {
    const cars = await Car.find({
      isAvaliable: true,
      maintenanceStatus: "active",
    });
    const recommendations = getRecommendedCars(cars, req.user, req.query);
    res.json({ success: true, recommendations });
  } catch (error) {
    console.error("getRecommendedCarsController error:", error.message || error);
    res.status(500).json({ success: false, message: error.message });
  }
};