import express from "express";
import mongoose from "mongoose";
import { protect } from "../middleware/auth.js";
import {
  addCar,
  changeRoleToOwner,
  deleteCar,
  getDashboardData,
  getOwnerCars,
  toggleCarAvailability,
  updateCarSmartSettings,
  updateUserImage,
} from "../controllers/ownerController.js";
import upload from "../middleware/multer.js";

const ownerRouter = express.Router();

const validateCarId = (req, res, next) => {
  const carId = req.body?.carId || req.params?.carId;
  if (!carId || !mongoose.Types.ObjectId.isValid(String(carId))) {
    return res.status(400).json({
      success: false,
      message: "Valid carId is required",
    });
  }
  return next();
};

ownerRouter.post("/change-role", protect, changeRoleToOwner);
ownerRouter.post("/add-car", protect, upload.single("image"), addCar);
ownerRouter.get("/cars", protect, getOwnerCars);

ownerRouter.post("/toggle-car", protect, validateCarId, toggleCarAvailability);
ownerRouter.post("/smart-settings", protect, validateCarId, updateCarSmartSettings);
ownerRouter.post("/delete-car", protect, validateCarId, deleteCar);

ownerRouter.get("/dashboard", protect, getDashboardData);
ownerRouter.post("/update-image", protect, upload.single("image"), updateUserImage);

export default ownerRouter;