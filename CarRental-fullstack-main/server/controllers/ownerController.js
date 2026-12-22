import imagekit from "../configs/imageKit.js";
import Booking from "../models/Booking.js";
import Car from "../models/Car.js";
import User from "../models/User.js";
import fs from "fs";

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

function parseJsonField(value, fallback) {
  if (Array.isArray(value) || (value && typeof value === "object")) {
    return value;
  }
  if (typeof value === "string") {
    try {
      return JSON.parse(value);
    } catch {
      return fallback;
    }
  }
  return fallback;
}

function parseCarPayload(body = {}) {
  let parsed = {};
  if (typeof body.carData === "string") {
    parsed = parseJsonField(body.carData, {});
  } else if (body.carData && typeof body.carData === "object") {
    parsed = body.carData;
  }

  const merged = { ...body, ...parsed };
  delete merged.carData;

  const fuelType = merged.fuel_type || merged.fuelType || "";
  const seatingCapacity =
    merged.seating_capacity ?? merged.seats ?? merged.seatingCapacity;

  const features = parseJsonField(merged.features, []);
  const idealFor = parseJsonField(merged.idealFor, []);
  const pricingRules = parseJsonField(merged.pricingRules, undefined);

  return {
    ...merged,
    year: merged.year !== undefined ? Number(merged.year) : merged.year,
    pricePerDay:
      merged.pricePerDay !== undefined
        ? Number(merged.pricePerDay)
        : merged.pricePerDay,
    fuel_type: fuelType,
    seating_capacity:
      seatingCapacity !== undefined ? Number(seatingCapacity) : seatingCapacity,
    features: Array.isArray(features) ? features : [],
    idealFor: Array.isArray(idealFor) ? idealFor : [],
    ...(pricingRules && typeof pricingRules === "object" ? { pricingRules } : {}),
  };
}

// API to Change Role of User
export const changeRoleToOwner = async (req, res) => {
  try {
    const { _id } = req.user;
    await User.findByIdAndUpdate(_id, { role: "owner" });
    res.json({ success: true, message: "Now you can list cars" });
  } catch (error) {
    console.log(error.message);
    res.json({ success: false, message: error.message });
  }
};

// API to List Car
export const addCar = async (req, res) => {
  const imageFile = req.file;
  try {
    const { _id } = req.user;
    const car = parseCarPayload(req.body || {});

    if (!imageFile) {
      return res.json({ success: false, message: "Car image is required" });
    }

    // Upload Image to ImageKit
    const fileBuffer = fs.readFileSync(imageFile.path);
    const response = await imagekit.upload({
      file: fileBuffer,
      fileName: imageFile.originalname,
      folder: "/cars",
    });

    // Optimization through ImageKit URL transformation
    const optimizedImageUrl = imagekit.url({
      path: response.filePath,
      transformation: [
        { width: "1280" },
        { quality: "auto" },
        { format: "webp" },
      ],
    });

    const newCar = await Car.create({
      ...car,
      owner: _id,
      image: optimizedImageUrl,
      maintenanceStatus: car.maintenanceStatus || "active",
    });

    safeUnlink(imageFile.path);
    res.json({ success: true, message: "Car Added", car: newCar });
  } catch (error) {
    safeUnlink(imageFile?.path);
    console.log(error.message);
    res.json({ success: false, message: error.message });
  }
};

// API to List Owner Cars
export const getOwnerCars = async (req, res) => {
  try {
    const { _id } = req.user;
    const cars = await Car.find({
      owner: _id,
      maintenanceStatus: { $ne: "retired" },
    }).sort({ createdAt: -1 });
    res.json({ success: true, cars });
  } catch (error) {
    console.log(error.message);
    res.json({ success: false, message: error.message });
  }
};

// API to Toggle Car Availability
export const toggleCarAvailability = async (req, res) => {
  try {
    const { _id } = req.user;
    const { carId } = req.body;
    const car = await Car.findById(carId);

    if (!car) {
      return res.json({ success: false, message: "Car not found" });
    }

    if (!car.owner || car.owner.toString() !== _id.toString()) {
      return res.json({ success: false, message: "Unauthorized" });
    }

    car.isAvaliable = !car.isAvaliable;
    if (car.isAvaliable && car.maintenanceStatus === "under_maintenance") {
      car.maintenanceStatus = "active";
    }
    await car.save();

    res.json({
      success: true,
      message: "Availability Toggled",
      isAvaliable: car.isAvaliable,
    });
  } catch (error) {
    console.log(error.message);
    res.json({ success: false, message: error.message });
  }
};

// API to Update Dynamic Pricing Rules & Maintenance Status
export const updateCarSmartSettings = async (req, res) => {
  try {
    const { _id } = req.user;
    const {
      carId,
      pricePerDay,
      pricingRules,
      maintenanceStatus,
      features,
      idealFor,
    } = req.body;

    const car = await Car.findById(carId);
    if (!car) {
      return res.json({ success: false, message: "Car not found" });
    }

    if (!car.owner || car.owner.toString() !== _id.toString()) {
      return res.json({ success: false, message: "Unauthorized" });
    }

    if (pricePerDay !== undefined && Number(pricePerDay) > 0) {
      car.pricePerDay = Number(pricePerDay);
    }

    if (pricingRules && typeof pricingRules === "object") {
      car.pricingRules = {
        ...car.pricingRules?.toObject?.(),
        ...pricingRules,
      };
    }

    if (maintenanceStatus) {
      car.maintenanceStatus = maintenanceStatus;
      if (
        maintenanceStatus === "under_maintenance" ||
        maintenanceStatus === "retired"
      ) {
        car.isAvaliable = false;
      } else if (maintenanceStatus === "active") {
        car.isAvaliable = true;
      }
    }

    if (Array.isArray(features)) {
      car.features = features;
    }

    if (Array.isArray(idealFor)) {
      car.idealFor = idealFor;
    }

    await car.save();
    res.json({ success: true, message: "Smart Car Settings Updated", car });
  } catch (error) {
    console.log(error.message);
    res.json({ success: false, message: error.message });
  }
};

// API to Delete (Soft-Retire) a Car
export const deleteCar = async (req, res) => {
  try {
    const { _id } = req.user;
    const { carId } = req.body;

    if (!carId) {
      return res.json({ success: false, message: "Car ID is required" });
    }

    const updated = await Car.findOneAndUpdate(
      { _id: carId, owner: _id },
      {
        $set: {
          isAvaliable: false,
          maintenanceStatus: "retired",
          retiredAt: new Date(),
        },
      },
      { new: true, runValidators: false }
    );

    if (!updated) {
      return res.json({
        success: false,
        message: "Car not found or unauthorized",
      });
    }

    res.json({ success: true, message: "Car Removed" });
  } catch (error) {
    console.log(error.message);
    res.json({ success: false, message: error.message });
  }
};

// API to get Dashboard Data
export const getDashboardData = async (req, res) => {
  try {
    const { _id, role } = req.user;

    if (role !== "owner") {
      return res.json({ success: false, message: "Unauthorized" });
    }

    const cars = await Car.find({
      owner: _id,
      maintenanceStatus: { $ne: "retired" },
    });
    const bookings = await Booking.find({ owner: _id })
      .populate("car")
      .sort({ createdAt: -1 });

    const pendingBookings = bookings.filter((b) => b.status === "pending");
    const completedBookings = bookings.filter(
      (b) => b.status === "confirmed" || b.status === "completed"
    );

    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const monthlyRevenue = bookings
      .filter(
        (booking) =>
          ["confirmed", "active", "completed"].includes(booking.status) &&
          new Date(booking.createdAt) >= startOfMonth
      )
      .reduce((acc, booking) => acc + (Number(booking.price) || 0), 0);

    const activeCarsCount = cars.filter((c) => c.isAvaliable).length;
    const fleetUtilization =
      cars.length > 0
        ? Math.round(((cars.length - activeCarsCount) / cars.length) * 100)
        : 0;

    const ratedCars = cars.filter((c) => Number(c.averageRating) > 0);
    const averageRating =
      ratedCars.length > 0
        ? Number(
            (
              ratedCars.reduce((sum, c) => sum + Number(c.averageRating), 0) /
              ratedCars.length
            ).toFixed(1)
          )
        : 0;

    const dashboardData = {
      totalCars: cars.length,
      totalBookings: bookings.length,
      pendingBookings: pendingBookings.length,
      completedBookings: completedBookings.length,
      recentBookings: bookings.slice(0, 3),
      monthlyRevenue,
      fleetUtilization,
      averageRating,
    };

    res.json({ success: true, dashboardData });
  } catch (error) {
    console.log(error.message);
    res.json({ success: false, message: error.message });
  }
};

// API to update user image
export const updateUserImage = async (req, res) => {
  const imageFile = req.file;
  try {
    const { _id } = req.user;

    if (!imageFile) {
      return res.json({ success: false, message: "Image file is required" });
    }

    const fileBuffer = fs.readFileSync(imageFile.path);
    const response = await imagekit.upload({
      file: fileBuffer,
      fileName: imageFile.originalname,
      folder: "/users",
    });

    const optimizedImageUrl = imagekit.url({
      path: response.filePath,
      transformation: [
        { width: "400" },
        { quality: "auto" },
        { format: "webp" },
      ],
    });

    const image = optimizedImageUrl;

    await User.findByIdAndUpdate(_id, { image });
    safeUnlink(imageFile.path);
    res.json({ success: true, message: "Image Updated", image });
  } catch (error) {
    safeUnlink(imageFile?.path);
    console.log(error.message);
    res.json({ success: false, message: error.message });
  }
};