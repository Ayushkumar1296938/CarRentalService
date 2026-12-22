import express from "express";
import {
  getCars,
  getRecommendedCarsController,
  getUserData,
  loginUser,
  registerUser,
  submitKyc,
  updateUserProfileAndPreferences,
} from "../controllers/userController.js";
import { protect } from "../middleware/auth.js";
import upload from "../middleware/multer.js";

const userRouter = express.Router();

userRouter.post("/register", registerUser);
userRouter.post("/login", loginUser);
userRouter.get("/data", protect, getUserData);
userRouter.post("/update-profile", protect, updateUserProfileAndPreferences);
userRouter.post("/submit-kyc", protect, upload.single("license"), submitKyc);
userRouter.get("/cars", getCars);
userRouter.get("/recommendations", protect, getRecommendedCarsController);

export default userRouter;