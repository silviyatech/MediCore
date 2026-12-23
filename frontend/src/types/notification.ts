export type NotificationType =
  | "APPOINTMENT"
  | "ADMISSION"
  | "DISCHARGE"
  | "LABORATORY"
  | "PHARMACY"
  | "BILLING"
  | "PRESCRIPTION"
  | "SYSTEM"
  | "GENERAL";

export type NotificationPriority = "LOW" | "NORMAL" | "HIGH" | "URGENT";

export interface Notification {
  id: number;
  recipient: number;
  recipient_name?: string;
  sender: number | null;
  sender_name?: string | null;
  notification_type: NotificationType;
  priority: NotificationPriority;
  title: string;
  message: string;
  action_url: string;
  metadata: Record<string, unknown>;
  is_read: boolean;
  read_at: string | null;
  expires_at: string | null;
  is_expired: boolean;
  created_at: string;
  updated_at: string;
}

export interface NotificationPreference {
  id: number;
  user: number;
  in_app_enabled: boolean;
  email_enabled: boolean;
  appointment_notifications: boolean;
  admission_notifications: boolean;
  laboratory_notifications: boolean;
  pharmacy_notifications: boolean;
  billing_notifications: boolean;
  prescription_notifications: boolean;
  system_notifications: boolean;
  general_notifications: boolean;
  created_at: string;
  updated_at: string;
}

export interface NotificationListResponse {
  results: Notification[];
  count: number;
  next: string | null;
  previous: string | null;
}

export interface NotificationFilters {
  is_read?: boolean;
  notification_type?: NotificationType;
  page?: number;
}