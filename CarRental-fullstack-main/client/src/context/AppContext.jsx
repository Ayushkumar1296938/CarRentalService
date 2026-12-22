import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { toast } from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import { AppContext } from "./appContextInstance";

axios.defaults.baseURL =
  import.meta.env.VITE_BASE_URL || "http://localhost:3000";

const applyAuthHeader = (rawToken) => {
  if (rawToken) {
    axios.defaults.headers.common["Authorization"] = rawToken.startsWith(
      "Bearer "
    )
      ? rawToken
      : `Bearer ${rawToken}`;
  } else {
    delete axios.defaults.headers.common["Authorization"];
  }
};

const buildQueryString = (filters = {}) => {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, val]) => {
    if (
      val !== undefined &&
      val !== null &&
      val !== "" &&
      String(val).toLowerCase() !== "all"
    ) {
      params.append(key, val);
    }
  });
  return params.toString();
};

export const AppProvider = ({ children }) => {
  const navigate = useNavigate();
  const currency = import.meta.env.VITE_CURRENCY || "₹";

  const [token, setToken] = useState(() => {
    const saved = localStorage.getItem("token") || null;
    applyAuthHeader(saved);
    return saved;
  });
  const [user, setUser] = useState(null);
  const [isOwner, setIsOwner] = useState(false);
  const [showLogin, setShowLogin] = useState(false);

  const [pickupDate, setPickupDate] = useState("");
  const [returnDate, setReturnDate] = useState("");
  const [pickupLocation, setPickupLocation] = useState("");

  const [cars, setCars] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const logout = useCallback(() => {
    localStorage.removeItem("token");
    applyAuthHeader(null);
    setToken(null);
    setUser(null);
    setIsOwner(false);
    setRecommendations([]);
    setNotifications([]);
    setUnreadCount(0);
    toast.success("You have been logged out", { id: "auth-logout" });
  }, []);

  const fetchUser = useCallback(async () => {
    if (!token) {
      setUser(null);
      setIsOwner(false);
      return;
    }
    try {
      const { data } = await axios.get("/api/user/data");
      if (data.success) {
        setUser(data.user);
        setIsOwner(
          data.user?.role === "owner" || data.user?.role === "admin"
        );
      } else {
        setUser(null);
        setIsOwner(false);
      }
    } catch (error) {
      if (error.response?.status === 401) {
        localStorage.removeItem("token");
        applyAuthHeader(null);
        setToken(null);
      }
      setUser(null);
      setIsOwner(false);
    }
  }, [token]);

  const fetchCars = useCallback(async (filters = {}) => {
    try {
      const queryString = buildQueryString(filters);
      const url = queryString
        ? `/api/user/cars?${queryString}`
        : "/api/user/cars";
      const { data } = await axios.get(url);
      if (data.success) {
        setCars(Array.isArray(data.cars) ? data.cars : []);
      } else {
        toast.error(data.message || "Failed to load cars", {
          id: "fetch-cars-error",
        });
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message, {
        id: "fetch-cars-error",
      });
    }
  }, []);

  const fetchRecommendations = useCallback(
    async (filters = {}) => {
      if (!token) {
        setRecommendations([]);
        return;
      }
      try {
        const queryString = buildQueryString(filters);
        const url = queryString
          ? `/api/user/recommendations?${queryString}`
          : "/api/user/recommendations";
        const { data } = await axios.get(url);
        if (data.success) {
          setRecommendations(data.recommendations || []);
        }
      } catch (error) {
        console.error("Recommendations error:", error.message);
      }
    },
    [token]
  );

  const updateProfileAndPreferences = useCallback(
    async (payload) => {
      try {
        const { data } = await axios.post("/api/user/update-profile", payload);
        if (data.success) {
          setUser(data.user);
          toast.success(data.message || "Preferences updated", {
            id: "profile-update",
          });
          fetchRecommendations();
          return true;
        }
        toast.error(data.message || "Could not update preferences", {
          id: "profile-update",
        });
        return false;
      } catch (error) {
        toast.error(error.response?.data?.message || error.message, {
          id: "profile-update",
        });
        return false;
      }
    },
    [fetchRecommendations]
  );

  const cancelUserBooking = useCallback(async (bookingId, reason = "") => {
    try {
      const { data } = await axios.post("/api/bookings/cancel", {
        bookingId,
        reason,
      });
      if (data.success) {
        toast.success(data.message || "Booking cancelled", {
          id: "booking-cancel",
        });
        return data;
      }
      toast.error(data.message || "Unable to cancel booking", {
        id: "booking-cancel",
      });
      return null;
    } catch (error) {
      toast.error(error.response?.data?.message || error.message, {
        id: "booking-cancel",
      });
      return null;
    }
  }, []);

  const fetchNotifications = useCallback(async () => {
    if (!token) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }
    try {
      const { data } = await axios.get("/api/notifications");
      if (data.success) {
        const list = data.notifications || [];
        setNotifications(list);
        setUnreadCount(list.filter((item) => !item.isRead).length);
      }
    } catch {
      // Safe fallback if notifications route is not mounted yet
    }
  }, [token]);

  const markNotificationRead = useCallback(async (notificationId) => {
    setNotifications((prev) =>
      prev.map((item) =>
        item._id === notificationId ? { ...item, isRead: true } : item
      )
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));
    try {
      await axios.patch(`/api/notifications/${notificationId}/read`);
    } catch {
      // Ignore if endpoint is not yet active
    }
  }, []);

  const markAllNotificationsRead = useCallback(async () => {
    setNotifications((prev) => prev.map((item) => ({ ...item, isRead: true })));
    setUnreadCount(0);
    try {
      await axios.patch("/api/notifications/read-all");
    } catch {
      // Ignore if endpoint is not yet active
    }
  }, []);

  useEffect(() => {
    if (token) {
      localStorage.setItem("token", token);
    } else {
      localStorage.removeItem("token");
    }
    applyAuthHeader(token);
  }, [token]);

  useEffect(() => {
    fetchCars();
  }, [fetchCars]);

  useEffect(() => {
    if (token) {
      fetchUser();
      fetchRecommendations();
      fetchNotifications();
    } else {
      setUser(null);
      setIsOwner(false);
      setRecommendations([]);
      setNotifications([]);
      setUnreadCount(0);
    }
  }, [token, fetchUser, fetchRecommendations, fetchNotifications]);

  const value = {
    navigate,
    currency,
    axios,
    user,
    setUser,
    token,
    setToken,
    isOwner,
    setIsOwner,
    fetchUser,
    showLogin,
    setShowLogin,
    logout,
    fetchCars,
    cars,
    setCars,
    recommendations,
    fetchRecommendations,
    updateProfileAndPreferences,
    cancelUserBooking,
    notifications,
    unreadCount,
    fetchNotifications,
    markNotificationRead,
    markAllNotificationsRead,
    pickupDate,
    setPickupDate,
    returnDate,
    setReturnDate,
    pickupLocation,
    setPickupLocation,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};