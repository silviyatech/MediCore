
import { useCallback, useEffect, useMemo, useState } from "react";

import {
  Activity,
  CheckCircle2,
  Clock,
  PhoneCall,
  RefreshCw,
  SkipForward,
  Stethoscope,
  Users,
} from "lucide-react";

import DashboardLayout from "../../components/layout/DashboardLayout";
import Card from "../../components/ui/Card";
import StatusBadge from "../../components/ui/StatusBadge";
import LoadingSpinner from "../../components/ui/LoadingSpinner";
import ErrorState from "../../components/ui/ErrorState";

import {
  getDailyQueue,
  performQueueAction,
} from "../../services/queueService";

import type {
  QueueEntry,
  QueueStatus,
} from "../../types/queue";

function getLocalToday(): string {
  const today = new Date();

  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");

  return year + "-" + month + "-" + day;
}

function QueuePage() {
  const [queue, setQueue] = useState<QueueEntry[]>([]);
  const [selectedDate, setSelectedDate] = useState(getLocalToday);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [processingId, setProcessingId] = useState<number | null>(null);
  const [error, setError] = useState("");

  // Load daily queue
  const loadQueue = useCallback(
    async (showLoader = true) => {
      try {
        if (showLoader) {
          setLoading(true);
        } else {
          setRefreshing(true);
        }

        setError("");

        const data = await getDailyQueue({
          date: selectedDate,
        });

        setQueue(data);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load the patient queue."
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [selectedDate]
  );

  useEffect(() => {
    void loadQueue();
  }, [loadQueue]);

  // Queue action handler
  const handleAction = async (
    entry: QueueEntry,
    action: "call" | "start" | "complete" | "skip"
  ) => {
    const actionLabels = {
      call: "call this patient",
      start: "start this consultation",
      complete: "complete this consultation",
      skip: "skip this patient",
    };

    const confirmed = window.confirm(
      "Are you sure you want to " + actionLabels[action] + "?"
    );

    if (!confirmed) return;

    try {
      setProcessingId(entry.id);
      setError("");

      await performQueueAction(entry.id, action);

      await loadQueue(false);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update the queue."
      );
    } finally {
      setProcessingId(null);
    }
  };

  // Queue statistics
  const counts = useMemo(
    () => ({
      total: queue.length,

      waiting: queue.filter(
        (item) => item.status === "WAITING"
      ).length,

      called: queue.filter(
        (item) => item.status === "CALLED"
      ).length,

      consulting: queue.filter(
        (item) => item.status === "IN_CONSULTATION"
      ).length,

      completed: queue.filter(
        (item) => item.status === "COMPLETED"
      ).length,
    }),
    [queue]
  );

  // Sort by queue number
  const sortedQueue = useMemo(
    () =>
      [...queue].sort(
        (a, b) => a.queue_number - b.queue_number
      ),
    [queue]
  );

  // Format status
  const getStatusLabel = (status: QueueStatus) =>
    status.replaceAll("_", " ");

  // Queue action buttons
  const renderActions = (entry: QueueEntry) => {
    const busy = processingId === entry.id;

    return (
      <div className="flex flex-wrap gap-2">
        {entry.status === "WAITING" && (
          <>
            <button
              type="button"
              disabled={busy}
              onClick={() => handleAction(entry, "call")}
              className="inline-flex items-center gap-1 rounded-lg bg-[#267653] px-3 py-2 text-xs font-semibold text-white hover:bg-[#164B36] disabled:opacity-50"
            >
              <PhoneCall size={14} />
              Call
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => handleAction(entry, "skip")}
              className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50"
            >
              <SkipForward size={14} />
              Skip
            </button>
          </>
        )}

        {entry.status === "CALLED" && (
          <>
            <button
              type="button"
              disabled={busy}
              onClick={() => handleAction(entry, "start")}
              className="inline-flex items-center gap-1 rounded-lg bg-[#267653] px-3 py-2 text-xs font-semibold text-white hover:bg-[#164B36] disabled:opacity-50"
            >
              <Stethoscope size={14} />
              Start Consultation
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => handleAction(entry, "skip")}
              className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50"
            >
              <SkipForward size={14} />
              Skip
            </button>
          </>
        )}

        {entry.status === "IN_CONSULTATION" && (
          <button
            type="button"
            disabled={busy}
            onClick={() => handleAction(entry, "complete")}
            className="inline-flex items-center gap-1 rounded-lg bg-green-700 px-3 py-2 text-xs font-semibold text-white hover:bg-green-800 disabled:opacity-50"
          >
            <CheckCircle2 size={14} />
            Complete
          </button>
        )}

        {busy && (
          <span className="self-center text-xs text-gray-500">
            Updating...
          </span>
        )}

        {(entry.status === "COMPLETED" ||
          entry.status === "SKIPPED") && (
          <span className="text-xs text-gray-400">
            No actions available
          </span>
        )}
      </div>
    );
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">

        {/* Page Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold text-[#164B36]">
              Queue Management
            </h1>

            <p className="mt-1 text-sm text-gray-500">
              Manage patient check-ins and consultation flow.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <input
              type="date"
              value={selectedDate}
              onChange={(event) =>
                setSelectedDate(event.target.value)
              }
              className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#267653]"
            />

            <button
              type="button"
              onClick={() => void loadQueue(false)}
              disabled={refreshing || loading}
              className="inline-flex items-center gap-2 rounded-lg bg-[#164B36] px-4 py-2 text-sm font-semibold text-white hover:bg-[#267653] disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={refreshing ? "animate-spin" : ""}
              />
              Refresh
            </button>
          </div>
        </div>

        {/* Error Message */}
        {error && <ErrorState message={error} />}

        {/* Statistics */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">

          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">
                  Total Patients
                </p>
                <p className="mt-2 text-2xl font-bold text-[#164B36]">
                  {counts.total}
                </p>
              </div>

              <Users size={25} className="text-[#267653]" />
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">
                  Waiting
                </p>
                <p className="mt-2 text-2xl font-bold text-amber-600">
                  {counts.waiting}
                </p>
              </div>

              <Clock size={25} className="text-amber-500" />
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">
                  Called
                </p>
                <p className="mt-2 text-2xl font-bold text-blue-600">
                  {counts.called}
                </p>
              </div>

              <PhoneCall size={25} className="text-blue-500" />
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">
                  In Consultation
                </p>
                <p className="mt-2 text-2xl font-bold text-purple-600">
                  {counts.consulting}
                </p>
              </div>

              <Activity size={25} className="text-purple-500" />
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">
                  Completed
                </p>
                <p className="mt-2 text-2xl font-bold text-green-700">
                  {counts.completed}
                </p>
              </div>

              <CheckCircle2 size={25} className="text-green-600" />
            </div>
          </Card>

        </div>

        {/* Daily Queue */}
        <Card>
          <div className="mb-5 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-bold text-[#164B36]">
                Daily Patient Queue
              </h2>

              <p className="mt-1 text-xs text-gray-500">
                Queue number order for the selected date.
              </p>
            </div>

            <span className="rounded-full bg-[#F1F7F1] px-3 py-1 text-xs font-semibold text-[#267653]">
              {queue.length} patients
            </span>
          </div>

          {loading ? (
            <LoadingSpinner />
          ) : sortedQueue.length === 0 ? (
            <div className="py-12 text-center">
              <Users
                size={38}
                className="mx-auto text-gray-300"
              />

              <h3 className="mt-3 font-semibold text-[#164B36]">
                No patients in this queue
              </h3>

              <p className="mt-1 text-sm text-gray-500">
                Patients will appear here after their appointments
                are checked in.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left">
                <thead>
                  <tr className="border-b border-gray-100 text-xs uppercase tracking-wide text-gray-500">
                    <th className="px-3 py-3">Queue No.</th>
                    <th className="px-3 py-3">Patient</th>
                    <th className="px-3 py-3">Appointment</th>
                    <th className="px-3 py-3">Doctor ID</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="px-3 py-3">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {sortedQueue.map((entry) => (
                    <tr
                      key={entry.id}
                      className="border-b border-gray-50 last:border-0 hover:bg-[#F8FBF8]"
                    >
                      <td className="px-3 py-4">
                        <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#DCEBDD] font-bold text-[#164B36]">
                          {entry.queue_number}
                        </span>
                      </td>

                      <td className="px-3 py-4">
                        <p className="font-semibold text-gray-800">
                          {entry.patient_name}
                        </p>

                        <p className="mt-1 text-xs text-gray-400">
                          Queue entry #{entry.id}
                        </p>
                      </td>

                      <td className="px-3 py-4 text-sm text-gray-600">
                        {entry.appointment_number}
                      </td>

                      <td className="px-3 py-4 text-sm text-gray-600">
                        {entry.doctor}
                      </td>

                      <td className="px-3 py-4">
                        <StatusBadge
  variant={
    entry.status === "COMPLETED"
      ? "success"
      : entry.status === "WAITING"
      ? "warning"
      : entry.status === "IN_CONSULTATION"
      ? "info"
      : entry.status === "SKIPPED"
      ? "danger"
      : "primary"
  }
  dot
>
  {getStatusLabel(entry.status)}
</StatusBadge>
                      </td>

                      <td className="px-3 py-4">
                        {renderActions(entry)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

      </div>
    </DashboardLayout>
  );
}

export default QueuePage;
