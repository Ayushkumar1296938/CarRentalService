import React, { useEffect, useState } from "react";
import Title from "../components/Title";
import { useAppContext } from "../context/useAppContext";

const Notifications = () => {
  const {
    token,
    notifications = [],
    unreadCount = 0,
    fetchNotifications,
    markNotificationRead,
    markAllNotificationsRead,
    setShowLogin,
  } = useAppContext();

  const [filter, setFilter] = useState("all");
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (token && typeof fetchNotifications === "function") {
      fetchNotifications();
    }
  }, [token, fetchNotifications]);

  const handleRefresh = async () => {
    if (typeof fetchNotifications !== "function") return;
    setRefreshing(true);
    try {
      await fetchNotifications();
    } finally {
      setRefreshing(false);
    }
  };

  const formatDateTime = (dateValue) => {
    if (!dateValue) return "";
    const parsed = new Date(dateValue);
    if (Number.isNaN(parsed.getTime())) return "";
    return parsed.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const visibleNotifications =
    filter === "unread"
      ? notifications.filter((item) => !item.isRead)
      : notifications;

  if (!token) {
    return (
      <div className="mx-auto my-14 max-w-xl rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
        <h1 className="text-xl font-bold text-slate-900">Notifications</h1>
        <p className="mt-2 text-sm text-slate-600">
          Please log in to view your booking alerts, KYC updates, and trip notifications.
        </p>
        <button
          type="button"
          onClick={() => setShowLogin(true)}
          className="mt-4 rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-slate-800"
        >
          Login to View
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <Title
          title="Notifications"
          subTitle={`${unreadCount} unread out of ${notifications.length} total updates`}
          align="left"
        />

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
          >
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllNotificationsRead}
              className="rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Mark All Read
            </button>
          )}
        </div>
      </div>

      <div className="mt-6 flex items-center gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setFilter("all")}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
            filter === "all"
              ? "bg-slate-900 text-white"
              : "bg-slate-100 text-slate-700 hover:bg-slate-200"
          }`}
        >
          All ({notifications.length})
        </button>
        <button
          type="button"
          onClick={() => setFilter("unread")}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
            filter === "unread"
              ? "bg-slate-900 text-white"
              : "bg-slate-100 text-slate-700 hover:bg-slate-200"
          }`}
        >
          Unread ({unreadCount})
        </button>
      </div>

      <div className="mt-5 space-y-3">
        {visibleNotifications.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-10 text-center">
            <p className="text-sm font-semibold text-slate-800">
              {filter === "unread"
                ? "No unread notifications"
                : "No notifications yet"}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Booking confirmations, cancellations, and KYC updates will show up here.
            </p>
          </div>
        ) : (
          visibleNotifications.map((item, idx) => {
            const isRead = Boolean(item.isRead);
            return (
              <div
                key={item._id || idx}
                className={`flex flex-wrap items-start justify-between gap-4 rounded-xl border p-4 transition ${
                  isRead
                    ? "border-slate-200 bg-white"
                    : "border-blue-200 bg-blue-50/50"
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-semibold text-slate-900">
                      {item.title || "System Notification"}
                    </h3>
                    {!isRead && (
                      <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                        New
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-slate-700">
                    {item.message || item.body || ""}
                  </p>
                  {item.createdAt && (
                    <p className="text-xs text-slate-400">
                      {formatDateTime(item.createdAt)}
                    </p>
                  )}
                </div>

                {!isRead && item._id && (
                  <button
                    type="button"
                    onClick={() => markNotificationRead(item._id)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Mark as read
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default Notifications;