import api from "./api";

import type {
  Notification,
  NotificationPreference,
  NotificationFilters,
  NotificationListResponse,
} from "../types/notification";

export async function getNotifications(
  filters: NotificationFilters = {}
): Promise<NotificationListResponse> {
  const { data } = await api.get("/notifications/", {
    params: filters,
  });

  if (Array.isArray(data)) {
    return {
      results: data,
      count: data.length,
      next: null,
      previous: null,
    };
  }

  return {
    results: data.results ?? [],
    count: data.count ?? data.results?.length ?? 0,
    next: data.next ?? null,
    previous: data.previous ?? null,
  };
}

export async function getNotification(
  id: number
): Promise<Notification> {
  const { data } = await api.get(`/notifications/${id}/`);
  return data;
}

export async function markNotificationRead(id: number) {
  const { data } = await api.post(`/notifications/${id}/read/`);
  return data;
}

export async function markNotificationUnread(id: number) {
  const { data } = await api.post(`/notifications/${id}/unread/`);
  return data;
}

export async function markAllNotificationsRead() {
  const { data } = await api.post("/notifications/mark-all-read/");
  return data;
}

export async function deleteNotification(id: number) {
  const { data } = await api.delete(`/notifications/${id}/delete/`);
  return data;
}

export async function getNotificationPreferences(): Promise<NotificationPreference> {
  const { data } = await api.get("/notifications/preferences/");
  return data;
}

export async function updateNotificationPreferences(
  payload: Partial<NotificationPreference>
): Promise<NotificationPreference> {
  const { data } = await api.patch(
    "/notifications/preferences/",
    payload
  );

  return data;
}