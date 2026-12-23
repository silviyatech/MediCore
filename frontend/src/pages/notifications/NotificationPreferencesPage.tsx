import { useEffect, useState } from "react";
import {
  Bell,
  Mail,
  CalendarDays,
  BedDouble,
  FlaskConical,
  Pill,
  CreditCard,
  FileText,
  Settings,
  Save,
  ArrowLeft,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import DashboardLayout from "../../components/layout/DashboardLayout";

import {
  getNotificationPreferences,
  updateNotificationPreferences,
} from "../../services/notificationService";

import type { NotificationPreference } from "../../types/notification";

type PreferenceKey =
  | "in_app_enabled"
  | "email_enabled"
  | "appointment_notifications"
  | "admission_notifications"
  | "laboratory_notifications"
  | "pharmacy_notifications"
  | "billing_notifications"
  | "prescription_notifications"
  | "system_notifications"
  | "general_notifications";

const preferenceGroups: {
  title: string;
  description: string;
  icon: typeof Bell;
  items: {
    key: PreferenceKey;
    label: string;
    description: string;
  }[];
}[] = [
  {
    title: "Delivery Channels",
    description: "Choose how you want to receive notifications.",
    icon: Bell,
    items: [
      {
        key: "in_app_enabled",
        label: "In-app notifications",
        description: "Receive notifications inside MediCore.",
      },
      {
        key: "email_enabled",
        label: "Email notifications",
        description: "Enable email notifications where email delivery is configured.",
      },
    ],
  },
  {
    title: "Notification Categories",
    description: "Choose which types of notifications you want to receive.",
    icon: Settings,
    items: [
      {
        key: "appointment_notifications",
        label: "Appointments",
        description: "Appointment bookings, updates and cancellations.",
      },
      {
        key: "admission_notifications",
        label: "Admissions",
        description: "Patient admission-related updates.",
      },
      {
        key: "laboratory_notifications",
        label: "Laboratory",
        description: "Lab orders, samples and results.",
      },
      {
        key: "pharmacy_notifications",
        label: "Pharmacy",
        description: "Medicine and pharmacy-related updates.",
      },
      {
        key: "billing_notifications",
        label: "Billing",
        description: "Invoices, payments and refunds.",
      },
      {
        key: "prescription_notifications",
        label: "Prescriptions",
        description: "Prescription-related updates.",
      },
      {
        key: "system_notifications",
        label: "System",
        description: "System announcements and alerts.",
      },
      {
        key: "general_notifications",
        label: "General",
        description: "Other hospital notifications.",
      },
    ],
  },
];

function NotificationPreferencesPage() {
  const navigate = useNavigate();

  const [preferences, setPreferences] =
    useState<NotificationPreference | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const data = await getNotificationPreferences();
        setPreferences(data);
      } catch {
        setError("Unable to load notification preferences.");
      } finally {
        setLoading(false);
      }
    };

    void load();
  }, []);

  const handleToggle = (key: PreferenceKey) => {
    if (!preferences) return;

    setPreferences({
      ...preferences,
      [key]: !preferences[key],
    });

    setSuccess("");
  };

  const handleSave = async () => {
    if (!preferences) return;

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const updated = await updateNotificationPreferences({
        in_app_enabled: preferences.in_app_enabled,
        email_enabled: preferences.email_enabled,
        appointment_notifications: preferences.appointment_notifications,
        admission_notifications: preferences.admission_notifications,
        laboratory_notifications: preferences.laboratory_notifications,
        pharmacy_notifications: preferences.pharmacy_notifications,
        billing_notifications: preferences.billing_notifications,
        prescription_notifications: preferences.prescription_notifications,
        system_notifications: preferences.system_notifications,
        general_notifications: preferences.general_notifications,
      });

      setPreferences(updated);
      setSuccess("Notification preferences saved successfully.");
    } catch {
      setError("Unable to save preferences. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-5xl space-y-6">

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <button
              type="button"
              onClick={() => navigate("/notifications")}
              className="mb-3 flex items-center gap-2 text-sm font-medium text-[#267653] hover:text-[#164B36]"
            >
              <ArrowLeft size={17} />
              Back to notifications
            </button>

            <h1 className="text-2xl font-bold text-[#164B36]">
              Notification Preferences
            </h1>
            <p className="mt-1 text-sm text-[#718078]">
              Manage your notification delivery and category settings.
            </p>
          </div>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving || loading || !preferences}
            className="flex items-center justify-center gap-2 rounded-xl bg-[#164B36] px-5 py-3 text-sm font-semibold text-white hover:bg-[#267653] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Save size={17} />
            {saving ? "Saving..." : "Save preferences"}
          </button>
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
            {success}
          </div>
        )}

        {loading ? (
          <div className="flex min-h-64 items-center justify-center rounded-2xl bg-white">
            <div className="h-9 w-9 animate-spin rounded-full border-4 border-[#DCEBDD] border-t-[#267653]" />
          </div>
        ) : preferences ? (
          <div className="space-y-6">
            {preferenceGroups.map((group) => {
              const GroupIcon = group.icon;

              return (
                <section
                  key={group.title}
                  className="overflow-hidden rounded-2xl border border-[#DCEBDD] bg-white"
                >
                  <div className="flex items-start gap-3 border-b border-[#E8F0E9] p-5">
                    <div className="rounded-xl bg-[#DCEBDD] p-3 text-[#164B36]">
                      <GroupIcon size={21} />
                    </div>

                    <div>
                      <h2 className="font-semibold text-[#164B36]">
                        {group.title}
                      </h2>
                      <p className="mt-1 text-sm text-[#718078]">
                        {group.description}
                      </p>
                    </div>
                  </div>

                  <div className="divide-y divide-[#E8F0E9]">
                    {group.items.map((item) => {
                      const checked = preferences[item.key];

                      return (
                        <div
                          key={item.key}
                          className="flex items-center justify-between gap-4 p-5"
                        >
                          <div className="flex items-start gap-3">
                            <div className="mt-1 text-[#267653]">
                              {item.key === "email_enabled" ? (
                                <Mail size={19} />
                              ) : item.key === "appointment_notifications" ? (
                                <CalendarDays size={19} />
                              ) : item.key === "admission_notifications" ? (
                                <BedDouble size={19} />
                              ) : item.key === "laboratory_notifications" ? (
                                <FlaskConical size={19} />
                              ) : item.key === "pharmacy_notifications" ? (
                                <Pill size={19} />
                              ) : item.key === "billing_notifications" ? (
                                <CreditCard size={19} />
                              ) : item.key === "prescription_notifications" ? (
                                <FileText size={19} />
                              ) : (
                                <Bell size={19} />
                              )}
                            </div>

                            <div>
                              <p className="text-sm font-semibold text-[#26352D]">
                                {item.label}
                              </p>
                              <p className="mt-1 text-xs text-[#718078]">
                                {item.description}
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            role="switch"
                            aria-checked={checked}
                            aria-label={item.label}
                            onClick={() => handleToggle(item.key)}
                            className={`relative h-7 w-12 shrink-0 rounded-full transition ${
                              checked ? "bg-[#267653]" : "bg-gray-300"
                            }`}
                          >
                            <span
                              className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition ${
                                checked ? "left-6" : "left-1"
                              }`}
                            />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        ) : null}
      </div>
    </DashboardLayout>
  );
}

export default NotificationPreferencesPage;