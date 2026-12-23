
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  Clock,
  Search,
  Plus,
  RefreshCw,
  Eye,
  X,
  CheckCircle,
  History,
} from "lucide-react";

import DashboardLayout from "../../components/layout/DashboardLayout";
import api from "../../services/api";

import {
  getAppointments,
  createAppointment,
  cancelAppointment,
  rescheduleAppointment,
  checkInAppointment,
  getAppointmentHistory,
} from "../../services/appointmentService";

import type {
  Appointment,
  AppointmentHistory,
  AppointmentCreateData,
  AppointmentStatus,
  AppointmentType,
  DoctorOption,
  PatientOption,
} from "../../types/appointment";

const initialForm: AppointmentCreateData = {
  patient: 0,
  doctor: 0,
  appointment_date: "",
  start_time: "",
  end_time: "",
  appointment_type: "CONSULTATION",
  reason: "",
  notes: "",
};

const statusStyles: Record<AppointmentStatus, string> = {
  SCHEDULED: "bg-blue-100 text-blue-800",
  CONFIRMED: "bg-green-100 text-green-800",
  CHECKED_IN: "bg-emerald-100 text-emerald-800",
  IN_PROGRESS: "bg-amber-100 text-amber-800",
  COMPLETED: "bg-gray-100 text-gray-700",
  CANCELLED: "bg-red-100 text-red-800",
  NO_SHOW: "bg-orange-100 text-orange-800",
  RESCHEDULED: "bg-purple-100 text-purple-800",
};

function getErrorMessage(error: unknown): string {
  const err = error as {
    response?: {
      data?: Record<string, unknown>;
    };
    message?: string;
  };

  const data = err.response?.data;

  if (data) {
    if (typeof data.detail === "string") return data.detail;

    const first = Object.values(data)[0];

    if (Array.isArray(first)) return String(first[0]);
    if (typeof first === "string") return first;
  }

  return err.message || "Something went wrong.";
}

function formatDate(value: string) {
  if (!value) return "—";

  return new Date(`${value}T00:00:00`).toLocaleDateString(
    "en-IN",
    {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }
  );
}

function StatusPill({ status }: { status: AppointmentStatus }) {
  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${statusStyles[status]}`}
    >
      {status.replaceAll("_", " ")}
    </span>
  );
}

function AppointmentsPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [patients, setPatients] = useState<PatientOption[]>([]);
  const [doctors, setDoctors] = useState<DoctorOption[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingAppointment, setEditingAppointment] =
    useState<Appointment | null>(null);

  const [selectedAppointment, setSelectedAppointment] =
    useState<Appointment | null>(null);

  const [history, setHistory] = useState<AppointmentHistory[]>([]);
  const [showHistory, setShowHistory] = useState(false);

  const [form, setForm] =
    useState<AppointmentCreateData>(initialForm);

  const [cancelReason, setCancelReason] = useState("");
  const [showCancel, setShowCancel] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadAppointments = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await getAppointments({
        search: search || undefined,
        status: statusFilter || undefined,
        appointment_date: dateFilter || undefined,
        ordering: "appointment_date",
      });

      setAppointments(response.results ?? []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, dateFilter]);

  const loadOptions = useCallback(async () => {
    try {
      const [patientResponse, doctorResponse] =
        await Promise.all([
          api.get("/patients/", {
            params: { page: 1, is_active: true },
          }),
          api.get("/staff/doctors/"),
        ]);

      const patientData = patientResponse.data;
      const doctorData = doctorResponse.data;

      setPatients(
        (patientData.results ?? patientData).filter(
          (patient: PatientOption) =>
            patient.is_active !== false
        )
      );

      setDoctors(doctorData.results ?? doctorData);
    } catch (err) {
      setError(
        `Unable to load patient/doctor options: ${getErrorMessage(err)}`
      );
    }
  }, []);

  useEffect(() => {
    loadAppointments();
  }, [loadAppointments]);

  useEffect(() => {
    loadOptions();
  }, [loadOptions]);

  const stats = useMemo(() => {
    return {
      total: appointments.length,
      scheduled: appointments.filter(
        (a) => a.status === "SCHEDULED"
      ).length,
      confirmed: appointments.filter(
        (a) => a.status === "CONFIRMED"
      ).length,
      completed: appointments.filter(
        (a) => a.status === "COMPLETED"
      ).length,
      cancelled: appointments.filter(
        (a) => a.status === "CANCELLED"
      ).length,
    };
  }, [appointments]);

  const openCreateForm = () => {
    setEditingAppointment(null);
    setForm(initialForm);
    setError("");
    setShowForm(true);
  };

  const openRescheduleForm = (appointment: Appointment) => {
    setEditingAppointment(appointment);

    setForm({
      patient: appointment.patient,
      doctor: appointment.doctor,
      appointment_date: appointment.appointment_date,
      start_time: appointment.start_time.slice(0, 5),
      end_time: appointment.end_time.slice(0, 5),
      appointment_type: appointment.appointment_type,
      reason: appointment.reason,
      notes: appointment.notes || "",
    });

    setSelectedAppointment(null);
    setShowForm(true);
  };

  const updateForm = (
    field: keyof AppointmentCreateData,
    value: string | number
  ) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      if (editingAppointment) {
        await rescheduleAppointment(
          editingAppointment.id,
          {
            appointment_date: form.appointment_date,
            start_time: form.start_time,
            end_time: form.end_time,
            doctor: form.doctor,
            patient: form.patient,
            appointment_type: form.appointment_type,
            reason: form.reason,
            notes: form.notes,
          }
        );

        setSuccess("Appointment rescheduled successfully.");
      } else {
        await createAppointment(form);
        setSuccess("Appointment booked successfully.");
      }

      setShowForm(false);
      setEditingAppointment(null);
      setForm(initialForm);
      await loadAppointments();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = async () => {
    if (!selectedAppointment) return;

    setSaving(true);
    setError("");

    try {
      await cancelAppointment(
        selectedAppointment.id,
        cancelReason
      );

      setSuccess("Appointment cancelled successfully.");
      setShowCancel(false);
      setCancelReason("");
      setSelectedAppointment(null);
      await loadAppointments();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleCheckIn = async (appointment: Appointment) => {
    setSaving(true);
    setError("");

    try {
      await checkInAppointment(appointment.id);
      setSuccess("Patient checked in successfully.");
      setSelectedAppointment(null);
      await loadAppointments();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const openHistory = async (appointment: Appointment) => {
    setSelectedAppointment(appointment);
    setShowHistory(true);
    setHistory([]);
    setError("");

    try {
      const result = await getAppointmentHistory(
        appointment.id
      );

      setHistory(result);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const getDoctorLabel = (doctor: DoctorOption) => {
    return (
      doctor.doctor_name ||
      doctor.staff_name ||
      `Doctor #${doctor.id}`
    );
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-[#164B36]">
              Appointment Management
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              Book, monitor and manage hospital appointments.
            </p>
          </div>

          <button
            onClick={openCreateForm}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#164B36] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#267653]"
          >
            <Plus size={18} />
            Book Appointment
          </button>
        </div>

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800">
            {success}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {[
            { label: "Total", value: stats.total, icon: CalendarDays },
            { label: "Scheduled", value: stats.scheduled, icon: Clock },
            { label: "Confirmed", value: stats.confirmed, icon: CheckCircle },
            { label: "Completed", value: stats.completed, icon: CheckCircle },
            { label: "Cancelled", value: stats.cancelled, icon: X },
          ].map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.label}
                className="rounded-xl border border-[#DCEBDD] bg-white p-4 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm text-gray-500">
                    {item.label}
                  </p>
                  <Icon className="text-[#267653]" size={20} />
                </div>

                <p className="mt-2 text-2xl font-bold text-[#164B36]">
                  {item.value}
                </p>
              </div>
            );
          })}
        </div>

        <div className="rounded-xl border border-[#DCEBDD] bg-white p-4 shadow-sm">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search
                size={18}
                className="absolute left-3 top-3 text-gray-400"
              />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search appointment number, patient or doctor..."
                className="w-full rounded-lg border border-gray-200 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-[#267653]"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-[#267653]"
            >
              <option value="">All statuses</option>
              {Object.keys(statusStyles).map((status) => (
                <option key={status} value={status}>
                  {status.replaceAll("_", " ")}
                </option>
              ))}
            </select>

            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-[#267653]"
            />

            <button
              onClick={() => {
                setSearch("");
                setStatusFilter("");
                setDateFilter("");
              }}
              className="rounded-lg border border-gray-200 px-3 py-2.5 text-sm text-gray-600 hover:bg-gray-50"
            >
              Clear filters
            </button>

            <button
              onClick={loadAppointments}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#DCEBDD] px-3 py-2.5 text-sm font-medium text-[#164B36]"
            >
              <RefreshCw size={16} />
              Refresh
            </button>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-[#DCEBDD] bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-gray-100 p-4">
            <h2 className="font-semibold text-[#164B36]">
              Appointments
            </h2>
            <span className="text-sm text-gray-500">
              {appointments.length} records
            </span>
          </div>

          {loading ? (
            <div className="p-12 text-center text-sm text-gray-500">
              Loading appointments...
            </div>
          ) : appointments.length === 0 ? (
            <div className="p-12 text-center">
              <CalendarDays
                className="mx-auto mb-3 text-gray-300"
                size={36}
              />
              <p className="font-medium text-gray-600">
                No appointments found
              </p>
              <p className="mt-1 text-sm text-gray-400">
                Try changing your filters or book a new appointment.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[950px] text-left text-sm">
                <thead className="bg-[#F1F7F1] text-xs uppercase text-[#164B36]">
                  <tr>
                    <th className="px-4 py-3">Appointment</th>
                    <th className="px-4 py-3">Patient</th>
                    <th className="px-4 py-3">Doctor</th>
                    <th className="px-4 py-3">Date & Time</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                  {appointments.map((appointment) => (
                    <tr
                      key={appointment.id}
                      className="hover:bg-[#F8FBF8]"
                    >
                      <td className="px-4 py-4 font-semibold text-[#164B36]">
                        {appointment.appointment_number}
                      </td>

                      <td className="px-4 py-4">
                        {appointment.patient_name}
                      </td>

                      <td className="px-4 py-4">
                        {appointment.doctor_name}
                      </td>

                      <td className="px-4 py-4">
                        <p>{formatDate(appointment.appointment_date)}</p>
                        <p className="mt-1 text-xs text-gray-500">
                          {appointment.start_time.slice(0, 5)} –{" "}
                          {appointment.end_time.slice(0, 5)}
                        </p>
                      </td>

                      <td className="px-4 py-4">
                        {appointment.appointment_type.replaceAll("_", " ")}
                      </td>

                      <td className="px-4 py-4">
                        <StatusPill status={appointment.status} />
                      </td>

                      <td className="px-4 py-4">
                        <div className="flex items-center gap-2">
                          <button
                            title="View details"
                            onClick={() =>
                              setSelectedAppointment(appointment)
                            }
                            className="rounded-md p-2 text-[#267653] hover:bg-[#DCEBDD]"
                          >
                            <Eye size={17} />
                          </button>

                          <button
                            title="View status history"
                            onClick={() => openHistory(appointment)}
                            className="rounded-md p-2 text-gray-600 hover:bg-gray-100"
                          >
                            <History size={17} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {showForm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4">
            <div className="my-6 w-full max-w-2xl rounded-xl bg-white shadow-xl">
              <div className="flex items-center justify-between border-b p-5">
                <div>
                  <h2 className="text-lg font-bold text-[#164B36]">
                    {editingAppointment
                      ? "Reschedule Appointment"
                      : "Book New Appointment"}
                  </h2>
                  <p className="mt-1 text-xs text-gray-500">
                    Enter the appointment details below.
                  </p>
                </div>

                <button
                  onClick={() => setShowForm(false)}
                  className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4 p-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="text-sm font-medium text-gray-700">
                    Patient *
                    <select
                      required
                      value={form.patient}
                      disabled={!!editingAppointment}
                      onChange={(e) =>
                        updateForm("patient", Number(e.target.value))
                      }
                      className="mt-1.5 w-full rounded-lg border border-gray-200 p-2.5 font-normal"
                    >
                      <option value={0}>Select patient</option>
                      {patients.map((patient) => (
                        <option key={patient.id} value={patient.id}>
                          {patient.first_name} {patient.last_name}
                          {patient.patient_number
                            ? ` (${patient.patient_number})`
                            : ""}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="text-sm font-medium text-gray-700">
                    Doctor *
                    <select
                      required
                      value={form.doctor}
                      onChange={(e) =>
                        updateForm("doctor", Number(e.target.value))
                      }
                      className="mt-1.5 w-full rounded-lg border border-gray-200 p-2.5 font-normal"
                    >
                      <option value={0}>Select doctor</option>
                      {doctors.map((doctor) => (
                        <option key={doctor.id} value={doctor.id}>
                          {getDoctorLabel(doctor)}
                          {doctor.specialization
                            ? ` – ${doctor.specialization}`
                            : ""}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="text-sm font-medium text-gray-700">
                    Appointment date *
                    <input
                      required
                      type="date"
                      min={new Date().toLocaleDateString("en-CA")}
                      value={form.appointment_date}
                      onChange={(e) =>
                        updateForm("appointment_date", e.target.value)
                      }
                      className="mt-1.5 w-full rounded-lg border border-gray-200 p-2.5 font-normal"
                    />
                  </label>

                  <label className="text-sm font-medium text-gray-700">
                    Appointment type *
                    <select
                      value={form.appointment_type}
                      onChange={(e) =>
                        updateForm(
                          "appointment_type",
                          e.target.value as AppointmentType
                        )
                      }
                      className="mt-1.5 w-full rounded-lg border border-gray-200 p-2.5 font-normal"
                    >
                      <option value="CONSULTATION">Consultation</option>
                      <option value="FOLLOW_UP">Follow Up</option>
                      <option value="EMERGENCY">Emergency</option>
                    </select>
                  </label>

                  <label className="text-sm font-medium text-gray-700">
                    Start time *
                    <input
                      required
                      type="time"
                      value={form.start_time}
                      onChange={(e) =>
                        updateForm("start_time", e.target.value)
                      }
                      className="mt-1.5 w-full rounded-lg border border-gray-200 p-2.5 font-normal"
                    />
                  </label>

                  <label className="text-sm font-medium text-gray-700">
                    End time *
                    <input
                      required
                      type="time"
                      value={form.end_time}
                      onChange={(e) =>
                        updateForm("end_time", e.target.value)
                      }
                      className="mt-1.5 w-full rounded-lg border border-gray-200 p-2.5 font-normal"
                    />
                  </label>
                </div>

                <label className="block text-sm font-medium text-gray-700">
                  Reason for appointment *
                  <textarea
                    required
                    rows={3}
                    value={form.reason}
                    onChange={(e) =>
                      updateForm("reason", e.target.value)
                    }
                    className="mt-1.5 w-full rounded-lg border border-gray-200 p-3 font-normal"
                    placeholder="Describe the reason for consultation..."
                  />
                </label>

                <label className="block text-sm font-medium text-gray-700">
                  Additional notes
                  <textarea
                    rows={2}
                    value={form.notes}
                    onChange={(e) =>
                      updateForm("notes", e.target.value)
                    }
                    className="mt-1.5 w-full rounded-lg border border-gray-200 p-3 font-normal"
                    placeholder="Optional notes..."
                  />
                </label>

                <div className="flex justify-end gap-3 border-t pt-4">
                  <button
                    type="button"
                    onClick={() => setShowForm(false)}
                    className="rounded-lg border px-4 py-2 text-sm"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-lg bg-[#164B36] px-5 py-2 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    {saving
                      ? "Saving..."
                      : editingAppointment
                      ? "Save Changes"
                      : "Book Appointment"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {selectedAppointment && !showHistory && !showCancel && (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4">
            <div className="my-6 w-full max-w-xl rounded-xl bg-white shadow-xl">
              <div className="flex items-center justify-between border-b p-5">
                <div>
                  <h2 className="font-bold text-[#164B36]">
                    Appointment Details
                  </h2>
                  <p className="mt-1 text-xs text-gray-500">
                    {selectedAppointment.appointment_number}
                  </p>
                </div>

                <button
                  onClick={() => setSelectedAppointment(null)}
                  className="rounded-lg p-2 hover:bg-gray-100"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="space-y-4 p-5">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-500">Status</span>
                  <StatusPill status={selectedAppointment.status} />
                </div>

                {[
                  ["Patient", selectedAppointment.patient_name],
                  ["Doctor", selectedAppointment.doctor_name],
                  ["Date", formatDate(selectedAppointment.appointment_date)],
                  ["Time", `${selectedAppointment.start_time} – ${selectedAppointment.end_time}`],
                  ["Type", selectedAppointment.appointment_type],
                  ["Reason", selectedAppointment.reason],
                  ["Notes", selectedAppointment.notes || "—"],
                ].map(([label, value]) => (
                  <div
                    key={label}
                    className="grid grid-cols-3 gap-3 border-b border-gray-100 pb-3 text-sm"
                  >
                    <span className="text-gray-500">{label}</span>
                    <span className="col-span-2 font-medium text-gray-800">
                      {value}
                    </span>
                  </div>
                ))}

                <div className="flex flex-wrap justify-end gap-2 pt-2">
                  {["SCHEDULED", "CONFIRMED"].includes(
                    selectedAppointment.status
                  ) && (
                    <>
                      <button
                        onClick={() =>
                          openRescheduleForm(selectedAppointment)
                        }
                        className="rounded-lg border border-[#267653] px-3 py-2 text-sm text-[#164B36]"
                      >
                        Reschedule
                      </button>

                      <button
                        onClick={() => setShowCancel(true)}
                        className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
                      >
                        Cancel appointment
                      </button>

                      <button
                        onClick={() =>
                          handleCheckIn(selectedAppointment)
                        }
                        disabled={
                          selectedAppointment.appointment_date !==
                          new Date().toLocaleDateString("en-CA")
                        }
                        className="rounded-lg bg-[#164B36] px-3 py-2 text-sm text-white disabled:cursor-not-allowed disabled:opacity-40"
                        title="Check-in is available on the appointment date only"
                      >
                        Check in
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {showCancel && selectedAppointment && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4">
            <div className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl">
              <h2 className="font-bold text-red-700">
                Cancel Appointment
              </h2>

              <p className="mt-2 text-sm text-gray-500">
                Enter the reason for cancellation.
              </p>

              <textarea
                rows={3}
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                className="mt-4 w-full rounded-lg border p-3 text-sm"
                placeholder="Cancellation reason..."
              />

              <div className="mt-4 flex justify-end gap-2">
                <button
                  onClick={() => setShowCancel(false)}
                  className="rounded-lg border px-4 py-2 text-sm"
                >
                  Back
                </button>

                <button
                  onClick={handleCancel}
                  disabled={saving}
                  className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {saving ? "Cancelling..." : "Confirm Cancellation"}
                </button>
              </div>
            </div>
          </div>
        )}

        {showHistory && selectedAppointment && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
            <div className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-xl bg-white shadow-xl">
              <div className="flex items-center justify-between border-b p-5">
                <div>
                  <h2 className="font-bold text-[#164B36]">
                    Appointment History
                  </h2>
                  <p className="mt-1 text-xs text-gray-500">
                    {selectedAppointment.appointment_number}
                  </p>
                </div>

                <button
                  onClick={() => {
                    setShowHistory(false);
                    setSelectedAppointment(null);
                  }}
                  className="rounded-lg p-2 hover:bg-gray-100"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="space-y-4 p-5">
                {history.length === 0 ? (
                  <p className="py-8 text-center text-sm text-gray-500">
                    No history records found.
                  </p>
                ) : (
                  history.map((entry) => (
                    <div
                      key={entry.id}
                      className="border-l-2 border-[#70A987] pl-4"
                    >
                      <p className="font-semibold text-[#164B36]">
                        {entry.previous_status || "Created"} →{" "}
                        {entry.new_status}
                      </p>

                      {entry.remarks && (
                        <p className="mt-1 text-sm text-gray-600">
                          {entry.remarks}
                        </p>
                      )}

                      <p className="mt-1 text-xs text-gray-400">
                        {new Date(entry.changed_at).toLocaleString()}
                        {entry.changed_by_email
                          ? ` · ${entry.changed_by_email}`
                          : ""}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

export default AppointmentsPage;
