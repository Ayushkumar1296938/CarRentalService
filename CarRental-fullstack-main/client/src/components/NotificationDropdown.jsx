import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAppContext } from "../context/useAppContext";

const NotificationDropdown = () => {
  const {
    token,
    notifications = [],
    unreadCount = 0,
    fetchNotifications,
    markNotificationRead,
    markAllNotificationsRead,
  } = useAppContext();

  const [open, setOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    if (!open) return;

    const handleOutsideClick = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  if (!token) return null;

  const handleToggle = () => {
    const nextState = !open;
    setOpen(nextState);
    if (nextState && typeof fetchNotifications === "function") {
      fetchNotifications();
    }
  };

  const formatTime = (dateValue) => {
    if (!dateValue) return "";
    const parsed = new Date(dateValue);
    if (Number.isNaN(parsed.getTime())) return "";
    return parsed.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div ref={dropdownRef} className="relative z-50 shrink-0">
      <button
        type="button"
        onClick={handleToggle}
        aria-label="Notifications"
        aria-expanded={open}
        aria-haspopup="menu"
        className="relative flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] transition hover:bg-[var(--bg-surface-elevated)]"
      >
        <span className="text-base leading-none" aria-hidden="true">
          🔔
        </span>
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold tabular-nums-lining text-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="menu"
          className="agency-surface absolute right-0 top-full z-[60] mt-2 w-80 rounded-2xl p-3.5 text-[var(--text-primary)] sm:w-96"
        >
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5">
            <div>
              <h4 className="text-sm font-bold tracking-tight">Notifications</h4>
              <p className="text-xs tabular-nums-lining text-[var(--text-muted)]">
                {unreadCount} unread updates
              </p>
            </div>
            {unreadCount > 0 && typeof markAllNotificationsRead === "function" && (
              <button
                type="button"
                onClick={markAllNotificationsRead}
                className="cursor-pointer text-xs font-semibold text-[var(--accent)] hover:underline"
              >
                Mark all read
              </button>
            )}
          </div>

          <div className="mt-2.5 max-h-80 space-y-2 overflow-y-auto pr-0.5">
            {notifications.length === 0 ? (
              <p className="py-6 text-center text-xs text-[var(--text-muted)]">
                No notifications yet.
              </p>
            ) : (
              notifications.slice(0, 8).map((item, index) => {
                const isRead = Boolean(item.isRead);
                return (
                  <button
                    key={item._id || index}
                    type="button"
                    onClick={() => {
                      if (!isRead && item._id && typeof markNotificationRead === "function") {
                        markNotificationRead(item._id);
                      }
                    }}
                    className={`w-full cursor-pointer rounded-xl border p-3 text-left transition ${
                      isRead
                        ? "border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]"
                        : "border-[var(--border-strong)] bg-[var(--color-brand-soft)] text-[var(--text-primary)]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-semibold">
                        {item.title || "Trip & Account Alert"}
                      </span>
                      {!isRead && (
                        <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[var(--accent)]" />
                      )}
                    </div>
                    <p className="mt-1 text-xs text-[var(--text-secondary)]">
                      {item.message || item.body || ""}
                    </p>
                    {item.createdAt && (
                      <p className="mt-1.5 text-[11px] tabular-nums-lining text-[var(--text-muted)]">
                        {formatTime(item.createdAt)}
                      </p>
                    )}
                  </button>
                );
              })
            )}
          </div>

          <div className="mt-2.5 border-t border-[var(--border-subtle)] pt-2.5 text-center">
            <Link
              to="/notifications"
              onClick={() => setOpen(false)}
              className="text-xs font-semibold text-[var(--text-secondary)] transition hover:text-[var(--text-primary)]"
            >
              View all notifications
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationDropdown;