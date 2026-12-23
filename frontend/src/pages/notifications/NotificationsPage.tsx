import { useCallback, useEffect, useState } from "react";
import {
  Bell,
  Check,
  CheckCheck,
  Trash2,
  RefreshCw,
  ExternalLink,
  CalendarDays,
  BedDouble,
  FlaskConical,
  Pill,
  CreditCard,
  FileText,
  Settings,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Inbox,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import DashboardLayout from "../../components/layout/DashboardLayout";

import {
  getNotifications,
  markNotificationRead,
  markNotificationUnread,
  markAllNotificationsRead,
  deleteNotification,
} from "../../services/notificationService";

import type {
  Notification,
  NotificationType,
  NotificationPriority,
} from "../../types/notification";

type FilterType = "ALL" | "UNREAD" | "READ";

const categoryIcons: Record<NotificationType, typeof Bell> = {
  APPOINTMENT: CalendarDays,
  ADMISSION: BedDouble,
  DISCHARGE: BedDouble,
  LABORATORY: FlaskConical,
  PHARMACY: Pill,
  BILLING: CreditCard,
  PRESCRIPTION: FileText,
  SYSTEM: Settings,
  GENERAL: Bell,
};

const priorityStyles: Record<NotificationPriority, string> = {
  LOW: "bg-gray-100 text-gray-600",
  NORMAL: "bg-green-100 text-green-700",
  HIGH: "bg-amber-100 text-amber-700",
  URGENT: "bg-red-100 text-red-700",
};

function formatDate(date: string) {
  return new Date(date).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function NotificationsPage() {
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [filter, setFilter] = useState<FilterType>("ALL");
  const [category, setCategory] = useState("ALL");
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [next, setNext] = useState<string | null>(null);
  const [previous, setPrevious] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionLoading, setActionLoading] = useState<number | null>(null);
  const [markingAll, setMarkingAll] = useState(false);

  const unreadCount = notifications.filter(
    (notification) => !notification.is_read
  ).length;

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const filters: {
        page: number;
        is_read?: boolean;
        notification_type?: NotificationType;
      } = { page };

      if (filter === "UNREAD") filters.is_read = false;
      if (filter === "READ") filters.is_read = true;

      if (category !== "ALL") {
        filters.notification_type = category as NotificationType;
      }

      const response = await getNotifications(filters);

      setNotifications(response.results);
      setTotalCount(response.count);
      setNext(response.next);
      setPrevious(response.previous);
    } catch {
      setError("Unable to load notifications. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [page, filter, category]);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  const refresh = () => {
    void loadNotifications();
  };

  const notifyHeader = () => {
    window.dispatchEvent(new Event("notifications:updated"));
  };

  const handleReadToggle = async (notification: Notification) => {
    setActionLoading(notification.id);

    try {
      if (notification.is_read) {
        await markNotificationUnread(notification.id);
      } else {
        await markNotificationRead(notification.id);
      }

      await loadNotifications();
      notifyHeader();
    } catch {
      setError("Unable to update notification status.");
    } finally {
      setActionLoading(null);
    }
  };

  const handleMarkAllRead = async () => {
    setMarkingAll(true);

    try {
      await markAllNotificationsRead();
      await loadNotifications();
      notifyHeader();
    } catch {
      setError("Unable to mark notifications as read.");
    } finally {
      setMarkingAll(false);
    }
  };

  const handleDelete = async (id: number) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this notification?"
    );

    if (!confirmed) return;

    setActionLoading(id);

    try {
      await deleteNotification(id);
      await loadNotifications();
      notifyHeader();
    } catch {
      setError("Unable to delete notification.");
    } finally {
      setActionLoading(null);
    }
  };

  const handleOpenNotification = async (notification: Notification) => {
    if (!notification.is_read) {
      try {
        await markNotificationRead(notification.id);
        notifyHeader();
      } catch {
        setError("Unable to update notification status.");
        return;
      }
    }

    if (notification.action_url) {
      if (notification.action_url.startsWith("/")) {
        navigate(notification.action_url);
      } else {
        setError("This notification has an unsupported action link.");
      }
    } else {
      await loadNotifications();
    }
  };

  const changeFilter = (value: FilterType) => {
    setFilter(value);
    setPage(1);
  };

  const changeCategory = (value: string) => {
    setCategory(value);
    setPage(1);
  };

  const getCategoryLabel = (value: string) =>
    value.charAt(0) + value.slice(1).toLowerCase();

  return (
    <DashboardLayout>
      <div className="space-y-6">

        {/* Page heading */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-[#DCEBDD] p-3 text-[#164B36]">
                <Bell size={25} />
              </div>

              <div>
                <h1 className="text-2xl font-bold text-[#164B36]">
                  Notifications
                </h1>
                <p className="text-sm text-[#718078]">
                  Stay updated with your hospital activities.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => navigate("/notification-preferences")}
              className="flex items-center gap-2 rounded-xl border border-[#DCEBDD] bg-white px-4 py-2.5 text-sm font-medium text-[#164B36] hover:bg-[#F1F7F1]"
            >
              <Settings size={17} />
              Preferences
            </button>

            <button
              type="button"
              onClick={refresh}
              className="flex items-center gap-2 rounded-xl border border-[#DCEBDD] bg-white px-4 py-2.5 text-sm font-medium text-[#164B36] hover:bg-[#F1F7F1]"
            >
              <RefreshCw size={17} />
              Refresh
            </button>
          </div>
        </div>

        {/* Statistics */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-[#DCEBDD] bg-white p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-[#718078]">Total notifications</p>
              <Bell className="text-[#267653]" size={21} />
            </div>
            <p className="mt-3 text-3xl font-bold text-[#164B36]">
              {totalCount}
            </p>
          </div>

          <div className="rounded-2xl border border-[#DCEBDD] bg-white p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-[#718078]">Unread on this page</p>
              <AlertCircle className="text-amber-600" size={21} />
            </div>
            <p className="mt-3 text-3xl font-bold text-[#164B36]">
              {unreadCount}
            </p>
          </div>

          <div className="rounded-2xl border border-[#DCEBDD] bg-white p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm text-[#718078]">Read on this page</p>
              <CheckCheck className="text-[#267653]" size={21} />
            </div>
            <p className="mt-3 text-3xl font-bold text-[#164B36]">
              {notifications.filter((item) => item.is_read).length}
            </p>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-col gap-4 rounded-2xl border border-[#DCEBDD] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2">
            {(["ALL", "UNREAD", "READ"] as FilterType[]).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => changeFilter(item)}
                className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                  filter === item
                    ? "bg-[#164B36] text-white"
                    : "bg-[#F1F7F1] text-[#52665A] hover:bg-[#DCEBDD]"
                }`}
              >
                {item.charAt(0) + item.slice(1).toLowerCase()}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={category}
              onChange={(event) => changeCategory(event.target.value)}
              className="rounded-lg border border-[#DCEBDD] bg-white px-3 py-2 text-sm text-[#26352D] outline-none focus:border-[#267653]"
            >
              <option value="ALL">All categories</option>
              <option value="APPOINTMENT">Appointment</option>
              <option value="ADMISSION">Admission</option>
              <option value="DISCHARGE">Discharge</option>
              <option value="LABORATORY">Laboratory</option>
              <option value="PHARMACY">Pharmacy</option>
              <option value="BILLING">Billing</option>
              <option value="PRESCRIPTION">Prescription</option>
              <option value="SYSTEM">System</option>
              <option value="GENERAL">General</option>
            </select>

            <button
              type="button"
              disabled={markingAll || unreadCount === 0}
              onClick={handleMarkAllRead}
              className="flex items-center gap-2 rounded-lg bg-[#E5F2E8] px-3 py-2 text-sm font-semibold text-[#164B36] hover:bg-[#DCEBDD] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <CheckCheck size={16} />
              {markingAll ? "Updating..." : "Mark all read"}
            </button>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Notification list */}
        <div className="overflow-hidden rounded-2xl border border-[#DCEBDD] bg-white">
          {loading ? (
            <div className="flex min-h-64 items-center justify-center">
              <div className="h-9 w-9 animate-spin rounded-full border-4 border-[#DCEBDD] border-t-[#267653]" />
            </div>
          ) : notifications.length === 0 ? (
            <div className="flex min-h-72 flex-col items-center justify-center px-6 text-center">
              <div className="rounded-full bg-[#F1F7F1] p-5 text-[#267653]">
                <Inbox size={35} />
              </div>
              <h3 className="mt-4 text-lg font-semibold text-[#164B36]">
                No notifications found
              </h3>
              <p className="mt-1 text-sm text-[#718078]">
                You're all caught up. New notifications will appear here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#E8F0E9]">
              {notifications.map((notification) => {
                const Icon =
                  categoryIcons[notification.notification_type] ?? Bell;

                return (
                  <div
                    key={notification.id}
                    className={`p-5 transition hover:bg-[#F8FBF8] ${
                      !notification.is_read ? "bg-[#F4FAF4]" : "bg-white"
                    }`}
                  >
                    <div className="flex items-start gap-3 sm:gap-4">
                      <div className="mt-1 rounded-xl bg-[#DCEBDD] p-3 text-[#164B36]">
                        <Icon size={21} />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-semibold text-[#26352D]">
                            {notification.title}
                          </h3>

                          {!notification.is_read && (
                            <span className="h-2 w-2 rounded-full bg-[#267653]" />
                          )}

                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                              priorityStyles[notification.priority]
                            }`}
                          >
                            {notification.priority}
                          </span>
                        </div>

                        <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[#52665A]">
                          {notification.message}
                        </p>

                        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#718078]">
                          <span>
                            {getCategoryLabel(notification.notification_type)}
                          </span>
                          <span>{formatDate(notification.created_at)}</span>
                          {notification.is_expired && (
                            <span className="font-semibold text-red-600">
                              Expired
                            </span>
                          )}
                        </div>

                        <div className="mt-4 flex flex-wrap gap-2">
                          {notification.action_url && (
                            <button
                              type="button"
                              onClick={() =>
                                void handleOpenNotification(notification)
                              }
                              className="flex items-center gap-1.5 rounded-lg bg-[#164B36] px-3 py-2 text-xs font-semibold text-white hover:bg-[#267653]"
                            >
                              Open
                              <ExternalLink size={14} />
                            </button>
                          )}

                          <button
                            type="button"
                            disabled={actionLoading === notification.id}
                            onClick={() => void handleReadToggle(notification)}
                            className="flex items-center gap-1.5 rounded-lg border border-[#DCEBDD] px-3 py-2 text-xs font-semibold text-[#164B36] hover:bg-[#F1F7F1] disabled:opacity-50"
                          >
                            <Check size={14} />
                            {notification.is_read ? "Mark unread" : "Mark read"}
                          </button>

                          <button
                            type="button"
                            disabled={actionLoading === notification.id}
                            onClick={() => void handleDelete(notification.id)}
                            className="flex items-center gap-1.5 rounded-lg border border-red-100 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                          >
                            <Trash2 size={14} />
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Pagination */}
          {!loading && totalCount > 0 && (
            <div className="flex flex-col gap-3 border-t border-[#E8F0E9] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-[#718078]">
                Page {page} · {totalCount} notification(s)
              </p>

              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={!previous}
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  className="flex items-center gap-1 rounded-lg border border-[#DCEBDD] px-3 py-2 text-sm text-[#164B36] hover:bg-[#F1F7F1] disabled:opacity-40"
                >
                  <ChevronLeft size={17} />
                  Previous
                </button>

                <button
                  type="button"
                  disabled={!next}
                  onClick={() => setPage((current) => current + 1)}
                  className="flex items-center gap-1 rounded-lg border border-[#DCEBDD] px-3 py-2 text-sm text-[#164B36] hover:bg-[#F1F7F1] disabled:opacity-40"
                >
                  Next
                  <ChevronRight size={17} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}

export default NotificationsPage;