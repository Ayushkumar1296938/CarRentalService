import jwt from "jsonwebtoken";
import User from "../models/User.js";

export const protect = async (req, res, next) => {
  const rawHeader = req.headers.authorization || req.headers.token;
  if (!rawHeader) {
    return res.json({ success: false, message: "not authorized" });
  }

  // Support both "Bearer <token>" and raw "<token>"
  const token = String(rawHeader).startsWith("Bearer ")
    ? String(rawHeader).slice(7).trim()
    : String(rawHeader).trim();

  if (!token) {
    return res.json({ success: false, message: "not authorized" });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const userId =
      typeof decoded === "string" ? decoded : decoded?.id || decoded?._id;

    if (!userId) {
      return res.json({ success: false, message: "not authorized" });
    }

    const user = await User.findById(userId).select("-password");
    if (!user) {
      return res.json({ success: false, message: "not authorized" });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.json({ success: false, message: "not authorized" });
  }
};

export const requireRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.json({ success: false, message: "Unauthorized" });
    }
    next();
  };
};