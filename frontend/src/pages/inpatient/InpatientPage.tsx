
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import {
  Activity,
  BedDouble,
  Building2,
  CheckCircle2,
  ClipboardList,
  Clock,
  DoorOpen,
  RefreshCw,
  Search,
  Users,
  ArrowRightLeft,
  Plus,
  X,
} from "lucide-react";

import DashboardLayout from "../../components/layout/DashboardLayout";
import { useAuth } from "../../context/AuthContext";
import { USER_ROLES } from "../../utils/roles";

import type {
  Ward,
  Room,
  Bed,
  InpatientAdmission,
  BedAllocation,
  BedTransfer,
  InpatientDashboard,
} from "../../types/inpatient";

import type { Patient } from "../../types/patient";
import type { DoctorProfile } from "../../types/staff";

import {
  getInpatientDashboard,
  getWards,
  createWard,
  getRooms,
  createRoom,
  getBeds,
  createBed,
  getAdmissions,
  createAdmission,
  updateAdmissionStatus,
  dischargeAdmission as dischargeAdmissionApi,
  getAllocations,
  createAllocation,
  releaseAllocation,
  getTransfers,
  createTransfer,
  getBedAvailability,
} from "../../services/inpatientService";

import { getFilteredPatients } from "../../services/patientService";
import { getDoctors } from "../../services/staffService";

type Tab =
  | "overview"
  | "admissions"
  | "beds"
  | "wards"
  | "allocations"
  | "transfers";

const tabs: { id: Tab; label: string; icon: typeof Activity }[] = [
  { id: "overview", label: "Overview", icon: Activity },
  { id: "admissions", label: "Admissions", icon: ClipboardList },
  { id: "beds", label: "Beds", icon: BedDouble },
  { id: "wards", label: "Wards & Rooms", icon: Building2 },
  { id: "allocations", label: "Allocations", icon: DoorOpen },
  { id: "transfers", label: "Transfers", icon: ArrowRightLeft },
];

function getErrorMessage(error: unknown): string {
  const err = error as {
    response?: {
      data?: Record<string, unknown> | string;
    };
    message?: string;
  };

  const data = err.response?.data;

  if (typeof data === "string") return data;

  if (data && typeof data === "object") {
    const firstValue = Object.values(data)[0];

    if (Array.isArray(firstValue)) {
      return String(firstValue[0]);
    }

    if (typeof firstValue === "string") {
      return firstValue;
    }

    if (typeof data.detail === "string") {
      return data.detail;
    }
  }

  return err.message || "Something went wrong. Please try again.";
}

function formatDate(value?: string | null): string {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatDateTime(value?: string | null): string {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    AVAILABLE: "bg-green-100 text-green-800",
    OCCUPIED: "bg-red-100 text-red-800",
    RESERVED: "bg-yellow-100 text-yellow-800",
    MAINTENANCE: "bg-orange-100 text-orange-800",
    INACTIVE: "bg-gray-100 text-gray-600",
    ADMITTED: "bg-blue-100 text-blue-800",
    UNDER_TREATMENT: "bg-emerald-100 text-emerald-800",
    DISCHARGE_PENDING: "bg-amber-100 text-amber-800",
    DISCHARGED: "bg-gray-100 text-gray-700",
    CANCELLED: "bg-red-100 text-red-700",
    ACTIVE: "bg-green-100 text-green-800",
    RELEASED: "bg-gray-100 text-gray-700",
    TRANSFERRED: "bg-purple-100 text-purple-800",
    COMPLETED: "bg-green-100 text-green-800",
    PENDING: "bg-yellow-100 text-yellow-800",
  };

  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
        styles[status] || "bg-gray-100 text-gray-700"
      }`}
    >
      {status.replaceAll("_", " ")}
    </span>
  );
}

function StatCard({
  title,
  value,
  icon: Icon,
  description,
}: {
  title: string;
  value: number;
  icon: typeof Activity;
  description: string;
}) {
  return (
    <div className="rounded-2xl border border-green-100 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500">{title}</p>
          <p className="mt-2 text-3xl font-bold text-[#164B36]">{value}</p>
          <p className="mt-1 text-xs text-gray-500">{description}</p>
        </div>

        <div className="rounded-xl bg-[#E7F2E9] p-3">
          <Icon className="h-6 w-6 text-[#267653]" />
        </div>
      </div>
    </div>
  );
}

function SectionHeader({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h2 className="text-lg font-bold text-[#164B36]">{title}</h2>
        <p className="mt-1 text-sm text-gray-500">{description}</p>
      </div>
      {action}
    </div>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-dashed border-green-200 bg-[#F7FAF7] px-5 py-12 text-center">
      <ClipboardList className="mx-auto h-9 w-9 text-[#70A987]" />
      <p className="mt-3 text-sm text-gray-500">{message}</p>
    </div>
  );
}

function FormInput({
  label,
  name,
  type = "text",
  required = false,
  placeholder,
  defaultValue,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  placeholder?: string;
  defaultValue?: string | number;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-gray-700">
        {label}
      </span>
      <input
        name={name}
        type={type}
        required={required}
        placeholder={placeholder}
        defaultValue={defaultValue}
        className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-[#267653] focus:ring-2 focus:ring-green-100"
      />
    </label>
  );
}

function FormSelect({
  label,
  name,
  options,
  required = false,
}: {
  label: string;
  name: string;
  options: { value: string | number; label: string }[];
  required?: boolean;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-gray-700">
        {label}
      </span>
      <select
        name={name}
        required={required}
        defaultValue=""
        className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#267653] focus:ring-2 focus:ring-green-100"
      >
        <option value="">Select {label.toLowerCase()}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function SubmitButton({ children = "Save" }: { children?: ReactNode }) {
  return (
    <button
      type="submit"
      className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#267653] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#164B36]"
    >
      <Plus className="h-4 w-4" />
      {children}
    </button>
  );
}

export default function InpatientPage() {
  const { user } = useAuth();

  const roles = user?.roles || [];

  const isAdmin = roles.includes(USER_ROLES.SUPER_ADMIN);
  const isReceptionist = roles.includes(USER_ROLES.RECEPTIONIST);
  const isDoctor = roles.includes(USER_ROLES.DOCTOR);
  const isNurse = roles.includes(USER_ROLES.NURSE);

  const canManageWards = isAdmin;
  const canManageBeds = isAdmin || isReceptionist;
  const canManageAdmissions = isAdmin || isReceptionist || isDoctor;
  const canManageAllocations = isAdmin || isReceptionist || isNurse;
  const canManageTransfers =
    isAdmin || isReceptionist || isNurse || isDoctor;
  const canDischarge = isAdmin || isDoctor;

  const [activeTab, setActiveTab] = useState<Tab>("overview");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [dashboard, setDashboard] = useState<InpatientDashboard | null>(null);
  const [wards, setWards] = useState<Ward[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [beds, setBeds] = useState<Bed[]>([]);
  const [availableBeds, setAvailableBeds] = useState<Bed[]>([]);
  const [admissions, setAdmissions] = useState<InpatientAdmission[]>([]);
  const [allocations, setAllocations] = useState<BedAllocation[]>([]);
  const [transfers, setTransfers] = useState<BedTransfer[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [doctors, setDoctors] = useState<DoctorProfile[]>([]);

  const [search, setSearch] = useState("");
  const [dischargeAdmission, setDischargeAdmission] =
    useState<InpatientAdmission | null>(null);
  const [dischargeError, setDischargeError] = useState("");

  const loadData = async () => {
    setLoading(true);
    setError("");

    try {
      const [
        dashboardData,
        wardData,
        roomData,
        bedData,
        admissionData,
        allocationData,
        transferData,
        availabilityData,
      ] = await Promise.all([
        getInpatientDashboard(),
        getWards(),
        getRooms(),
        getBeds(),
        getAdmissions(),
        getAllocations(),
        getTransfers(),
        getBedAvailability(),
      ]);

      setDashboard(dashboardData);
      setWards(wardData);
      setRooms(roomData);
      setBeds(bedData);
      setAdmissions(admissionData);
      setAllocations(allocationData);
      setTransfers(transferData);
      setAvailableBeds(availabilityData.beds || []);

      if (canManageAdmissions) {
        const [patientResponse, doctorResponse] = await Promise.all([
          getFilteredPatients({ is_active: true }),
          getDoctors(),
        ]);

        setPatients(patientResponse.results || []);
        setDoctors(doctorResponse);
      } else if (canDischarge) {
        setDoctors(await getDoctors());
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
    // Role flags are derived from the authenticated user's role list.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const notifySuccess = (message: string) => {
    setError("");
    setSuccess(message);
    window.setTimeout(() => setSuccess(""), 4000);
  };

  const runAction = async (
    action: () => Promise<unknown>,
    message: string
  ) => {
    setSubmitting(true);
    setError("");
    setSuccess("");

    try {
      await action();
      notifySuccess(message);
      await loadData();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleForm = async (
    event: FormEvent<HTMLFormElement>,
    action: (data: FormData) => Promise<unknown>,
    message: string
  ) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);

    await runAction(async () => {
      await action(data);
      form.reset();
    }, message);
  };

  const filteredAdmissions = admissions.filter((admission) => {
    const value = search.toLowerCase();

    return (
      admission.admission_number.toLowerCase().includes(value) ||
      admission.patient_name.toLowerCase().includes(value) ||
      admission.doctor_name.toLowerCase().includes(value)
    );
  });

  const filteredBeds = beds.filter((bed) => {
    const value = search.toLowerCase();

    return (
      bed.bed_number.toLowerCase().includes(value) ||
      bed.room_number.toLowerCase().includes(value) ||
      bed.ward_name.toLowerCase().includes(value)
    );
  });

  const handleAdmissionStatus = async (
    admission: InpatientAdmission,
    nextStatus: string
  ) => {
    const notes = window.prompt(
      `Add notes for changing ${admission.admission_number} to ${nextStatus.replaceAll("_", " ")}:`
    );

    if (notes === null) return;

    await runAction(
      () => updateAdmissionStatus(admission.id, nextStatus, notes),
      "Admission status updated successfully."
    );
  };

  const renderAdmissionActions = (admission: InpatientAdmission) => {
    if (!canManageAdmissions) return null;

    return (
      <div className="flex flex-wrap gap-2">
        {admission.admission_status === "ADMITTED" && (
          <>
            <button
              onClick={() =>
                void handleAdmissionStatus(admission, "UNDER_TREATMENT")
              }
              className="rounded-lg bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-700 hover:bg-green-100"
            >
              Start Treatment
            </button>

            <button
              onClick={() =>
                void handleAdmissionStatus(admission, "CANCELLED")
              }
              className="rounded-lg bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
            >
              Cancel
            </button>
          </>
        )}

        {admission.admission_status === "UNDER_TREATMENT" && (
          <button
            onClick={() =>
              void handleAdmissionStatus(admission, "DISCHARGE_PENDING")
            }
            className="rounded-lg bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700 hover:bg-amber-100"
          >
            Mark Discharge Pending
          </button>
        )}

        {admission.admission_status === "DISCHARGE_PENDING" && (
          <button
            onClick={() =>
              void handleAdmissionStatus(admission, "UNDER_TREATMENT")
            }
            className="rounded-lg bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-700 hover:bg-green-100"
          >
            Resume Treatment
          </button>
        )}

        {canDischarge &&
          ["ADMITTED", "UNDER_TREATMENT", "DISCHARGE_PENDING"].includes(
            admission.admission_status
          ) && (
            <button
              onClick={() => {
                setDischargeAdmission(admission);
                setDischargeError("");
              }}
              className="rounded-lg bg-[#267653] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#164B36]"
            >
              Discharge
            </button>
          )}
      </div>
    );
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <div className="rounded-xl bg-[#E7F2E9] p-2.5">
              <BedDouble className="h-6 w-6 text-[#267653]" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[#164B36]">
                Inpatient Management
              </h1>
              <p className="mt-1 text-sm text-gray-500">
                Manage admissions, wards, rooms, beds and patient transfers.
              </p>
            </div>
          </div>

          <button
            onClick={() => void loadData()}
            disabled={loading || submitting}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-green-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#267653] hover:bg-green-50 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <X className="mt-0.5 h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        {success && (
          <div className="flex items-start gap-2 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            {success}
          </div>
        )}

        <div className="overflow-x-auto rounded-xl border border-green-100 bg-white p-2 shadow-sm">
          <div className="flex min-w-max gap-1">
            {tabs.map((tab) => {
              const Icon = tab.icon;

              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    setActiveTab(tab.id);
                    setSearch("");
                  }}
                  className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition ${
                    activeTab === tab.id
                      ? "bg-[#267653] text-white shadow-sm"
                      : "text-gray-600 hover:bg-[#F1F7F1] hover:text-[#164B36]"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {loading ? (
          <div className="flex min-h-64 items-center justify-center">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-green-100 border-t-[#267653]" />
          </div>
        ) : (
          <>
            {/* OVERVIEW */}
            {activeTab === "overview" && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  <StatCard
                    title="Total Beds"
                    value={dashboard?.total_beds || 0}
                    icon={BedDouble}
                    description="Registered beds"
                  />
                  <StatCard
                    title="Available Beds"
                    value={dashboard?.available_beds || 0}
                    icon={CheckCircle2}
                    description="Ready for allocation"
                  />
                  <StatCard
                    title="Occupied Beds"
                    value={dashboard?.occupied_beds || 0}
                    icon={Users}
                    description="Currently occupied"
                  />
                  <StatCard
                    title="Reserved Beds"
                    value={dashboard?.reserved_beds || 0}
                    icon={Clock}
                    description="Reserved inventory"
                  />
                  <StatCard
                    title="Maintenance Beds"
                    value={dashboard?.maintenance_beds || 0}
                    icon={Activity}
                    description="Unavailable for allocation"
                  />
                  <StatCard
                    title="Active Admissions"
                    value={dashboard?.active_admissions || 0}
                    icon={ClipboardList}
                    description="Currently admitted patients"
                  />
                </div>

                <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                  <div className="rounded-2xl border border-green-100 bg-white p-5 shadow-sm">
                    <SectionHeader
                      title="Bed Availability"
                      description="Current distribution of bed statuses"
                    />

                    {[
                      {
                        label: "Available",
                        value: dashboard?.available_beds || 0,
                        color: "bg-green-500",
                      },
                      {
                        label: "Occupied",
                        value: dashboard?.occupied_beds || 0,
                        color: "bg-red-400",
                      },
                      {
                        label: "Reserved",
                        value: dashboard?.reserved_beds || 0,
                        color: "bg-yellow-400",
                      },
                      {
                        label: "Maintenance",
                        value: dashboard?.maintenance_beds || 0,
                        color: "bg-orange-400",
                      },
                    ].map((item) => {
                      const total = dashboard?.total_beds || 0;
                      const percentage =
                        total > 0 ? (item.value / total) * 100 : 0;

                      return (
                        <div key={item.label} className="mb-5 last:mb-0">
                          <div className="mb-2 flex justify-between text-sm">
                            <span className="font-medium text-gray-700">
                              {item.label}
                            </span>
                            <span className="font-semibold text-gray-800">
                              {item.value}
                            </span>
                          </div>
                          <div className="h-2.5 overflow-hidden rounded-full bg-gray-100">
                            <div
                              className={`h-full rounded-full ${item.color}`}
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="rounded-2xl border border-green-100 bg-white p-5 shadow-sm">
                    <SectionHeader
                      title="Recent Admissions"
                      description="Latest inpatient registrations"
                      action={
                        <button
                          onClick={() => setActiveTab("admissions")}
                          className="text-sm font-semibold text-[#267653] hover:underline"
                        >
                          View all
                        </button>
                      }
                    />

                    {admissions.length === 0 ? (
                      <EmptyState message="No admissions found." />
                    ) : (
                      <div className="space-y-3">
                        {admissions.slice(0, 5).map((admission) => (
                          <div
                            key={admission.id}
                            className="flex flex-col gap-2 rounded-xl bg-[#F7FAF7] p-3 sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div>
                              <p className="font-semibold text-[#164B36]">
                                {admission.patient_name}
                              </p>
                              <p className="mt-1 text-xs text-gray-500">
                                {admission.admission_number} · Dr.{" "}
                                {admission.doctor_name}
                              </p>
                            </div>
                            <StatusBadge status={admission.admission_status} />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* ADMISSIONS */}
            {activeTab === "admissions" && (
              <div className="space-y-5">
                {canManageAdmissions && (
                  <div className="rounded-2xl border border-green-100 bg-white p-5 shadow-sm">
                    <SectionHeader
                      title="Register New Admission"
                      description="Create an inpatient admission for a registered patient."
                    />

                    <form
                      onSubmit={(event) =>
                        void handleForm(
                          event,
                          async (data) => {
                            await createAdmission({
                              patient: Number(data.get("patient")),
                              attending_doctor: Number(
                                data.get("attending_doctor")
                              ),
                              appointment: data.get("appointment")
                                ? Number(data.get("appointment"))
                                : null,
                              admission_type: data.get("admission_type"),
                              admission_date: data.get("admission_date"),
                              expected_discharge_date:
                                data.get("expected_discharge_date") || null,
                              admission_reason: data.get("admission_reason"),
                              clinical_notes: data.get("clinical_notes"),
                            });
                          },
                          "Admission created successfully."
                        )
                      }
                      className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
                    >
                      <FormSelect
                        label="Patient"
                        name="patient"
                        required
                        options={patients
                          .filter((patient) => patient.is_active)
                          .map((patient) => ({
                            value: patient.id,
                            label: `${patient.full_name} (${patient.patient_number})`,
                          }))}
                      />

                      <FormSelect
                        label="Attending Doctor"
                        name="attending_doctor"
                        required
                        options={doctors.map((doctor) => ({
                          value: doctor.id,
                          label: `${doctor.specialization} · ${doctor.license_number}`,
                        }))}
                      />

                      <FormSelect
                        label="Admission Type"
                        name="admission_type"
                        required
                        options={[
                          { value: "PLANNED", label: "Planned" },
                          { value: "EMERGENCY", label: "Emergency" },
                          { value: "REFERRAL", label: "Referral" },
                        ]}
                      />

                      <FormInput
                        label="Admission Date & Time"
                        name="admission_date"
                        type="datetime-local"
                        required
                      />

                      <FormInput
                        label="Expected Discharge Date"
                        name="expected_discharge_date"
                        type="date"
                      />

                      <FormInput
                        label="Appointment ID (Optional)"
                        name="appointment"
                        type="number"
                        placeholder="Enter appointment ID"
                      />

                      <div className="md:col-span-2 xl:col-span-3">
                        <FormInput
                          label="Admission Reason"
                          name="admission_reason"
                          required
                          placeholder="Reason for hospital admission"
                        />
                      </div>

                      <div className="md:col-span-2 xl:col-span-3">
                        <label className="block">
                          <span className="mb-1.5 block text-sm font-medium text-gray-700">
                            Clinical Notes
                          </span>
                          <textarea
                            name="clinical_notes"
                            rows={3}
                            className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-[#267653] focus:ring-2 focus:ring-green-100"
                            placeholder="Initial clinical notes..."
                          />
                        </label>
                      </div>

                      <div className="md:col-span-2 xl:col-span-3">
                        <SubmitButton>
                          {submitting ? "Creating..." : "Create Admission"}
                        </SubmitButton>
                      </div>
                    </form>
                  </div>
                )}

                <div className="rounded-2xl border border-green-100 bg-white p-5 shadow-sm">
                  <SectionHeader
                    title="Admission Records"
                    description="View and manage inpatient admissions."
                  />

                  <div className="relative mb-4 max-w-md">
                    <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                    <input
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="Search patient, doctor or admission number..."
                      className="w-full rounded-lg border border-gray-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#267653]"
                    />
                  </div>

                  {filteredAdmissions.length === 0 ? (
                    <EmptyState message="No matching admissions found." />
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[850px] text-left text-sm">
                        <thead>
                          <tr className="border-b border-green-100 bg-[#F7FAF7] text-xs uppercase text-gray-500">
                            <th className="px-4 py-3">Admission</th>
                            <th className="px-4 py-3">Patient</th>
                            <th className="px-4 py-3">Attending Doctor</th>
                            <th className="px-4 py-3">Admission Date</th>
                            <th className="px-4 py-3">Expected Discharge</th>
                            <th className="px-4 py-3">Status</th>
                            <th className="px-4 py-3">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {filteredAdmissions.map((admission) => (
                            <tr
                              key={admission.id}
                              className="hover:bg-[#F7FAF7]"
                            >
                              <td className="px-4 py-4 font-semibold text-[#164B36]">
                                {admission.admission_number}
                              </td>
                              <td className="px-4 py-4">
                                {admission.patient_name}
                              </td>
                              <td className="px-4 py-4">
                                {admission.doctor_name}
                              </td>
                              <td className="px-4 py-4">
                                {formatDateTime(admission.admission_date)}
                              </td>
                              <td className="px-4 py-4">
                                {formatDate(admission.expected_discharge_date)}
                              </td>
                              <td className="px-4 py-4">
                                <StatusBadge
                                  status={admission.admission_status}
                                />
                              </td>
                              <td className="px-4 py-4">
                                {renderAdmissionActions(admission) || "—"}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {dischargeAdmission && (
                  <div className="rounded-2xl border border-green-200 bg-white p-5 shadow-sm">
                    <div className="mb-5 flex items-start justify-between">
                      <div>
                        <h3 className="font-bold text-[#164B36]">
                          Discharge Summary
                        </h3>
                        <p className="mt-1 text-sm text-gray-500">
                          {dischargeAdmission.admission_number} ·{" "}
                          {dischargeAdmission.patient_name}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setDischargeAdmission(null)}
                        className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                      >
                        <X className="h-5 w-5" />
                      </button>
                    </div>

                    {dischargeError && (
                      <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                        {dischargeError}
                      </p>
                    )}

                    <form
                      onSubmit={async (event) => {
                        event.preventDefault();
                        const data = new FormData(event.currentTarget);

                        setSubmitting(true);
                        setDischargeError("");

                        try {
                          await dischargeAdmissionApi(dischargeAdmission.id, {
                            discharge_type: data.get("discharge_type") as string,
                            final_diagnosis: data.get("final_diagnosis") as string,
                            treatment_summary: data.get("treatment_summary") as string,
                            procedures_performed: data.get("procedures_performed") as string,
                            medications_on_discharge: data.get("medications_on_discharge") as string,
                            follow_up_instructions: data.get("follow_up_instructions") as string,
                            discharge_notes: data.get("discharge_notes") as string,
                            discharged_by: Number(data.get("discharged_by")),
                          });

                          setDischargeAdmission(null);
                          notifySuccess("Patient discharged successfully.");
                          await loadData();
                        } catch (err) {
                          setDischargeError(getErrorMessage(err));
                        } finally {
                          setSubmitting(false);
                        }
                      }}
                      className="grid grid-cols-1 gap-4 md:grid-cols-2"
                    >
                      <FormSelect
                        label="Discharge Type"
                        name="discharge_type"
                        required
                        options={[
                          { value: "NORMAL", label: "Normal" },
                          { value: "REFERRED", label: "Referred" },
                          { value: "LAMA", label: "LAMA" },
                          { value: "TRANSFERRED", label: "Transferred" },
                          { value: "DEATH", label: "Death" },
                        ]}
                      />

                      <FormSelect
                        label="Discharged By (Doctor)"
                        name="discharged_by"
                        required
                        options={doctors.map((doctor) => ({
                          value: doctor.id,
                          label: `${doctor.specialization} · ${doctor.license_number}`,
                        }))}
                      />

                      <div className="md:col-span-2">
                        <label className="block">
                          <span className="mb-1.5 block text-sm font-medium text-gray-700">
                            Final Diagnosis
                          </span>
                          <textarea
                            name="final_diagnosis"
                            rows={2}
                            required
                            className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-[#267653] focus:ring-2 focus:ring-green-100"
                          />
                        </label>
                      </div>

                      <div className="md:col-span-2">
                        <label className="block">
                          <span className="mb-1.5 block text-sm font-medium text-gray-700">
                            Treatment Summary
                          </span>
                          <textarea
                            name="treatment_summary"
                            rows={3}
                            required
                            className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-[#267653] focus:ring-2 focus:ring-green-100"
                          />
                        </label>
                      </div>

                      <div className="md:col-span-2">
                        <label className="block">
                          <span className="mb-1.5 block text-sm font-medium text-gray-700">
                            Procedures Performed
                          </span>
                          <textarea
                            name="procedures_performed"
                            rows={2}
                            className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-[#267653] focus:ring-2 focus:ring-green-100"
                          />
                        </label>
                      </div>

                      <div className="md:col-span-2">
                        <label className="block">
                          <span className="mb-1.5 block text-sm font-medium text-gray-700">
                            Medications on Discharge
                          </span>
                          <textarea
                            name="medications_on_discharge"
                            rows={2}
                            className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-[#267653] focus:ring-2 focus:ring-green-100"
                          />
                        </label>
                      </div>

                      <div className="md:col-span-2">
                        <label className="block">
                          <span className="mb-1.5 block text-sm font-medium text-gray-700">
                            Follow-up Instructions
                          </span>
                          <textarea
                            name="follow_up_instructions"
                            rows={2}
                            className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-[#267653] focus:ring-2 focus:ring-green-100"
                          />
                        </label>
                      </div>

                      <div className="md:col-span-2">
                        <label className="block">
                          <span className="mb-1.5 block text-sm font-medium text-gray-700">
                            Discharge Notes
                          </span>
                          <textarea
                            name="discharge_notes"
                            rows={2}
                            className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-[#267653] focus:ring-2 focus:ring-green-100"
                          />
                        </label>
                      </div>

                      <div className="md:col-span-2">
                        <button
                          type="submit"
                          disabled={submitting}
                          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#267653] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#164B36] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {submitting ? "Processing Discharge..." : "Confirm Discharge"}
                        </button>
                      </div>
                    </form>
                  </div>
                )}
              </div>
            )}

            {/* BEDS */}
            {activeTab === "beds" && (
              <div className="space-y-5">
                {canManageBeds && (
                  <div className="rounded-2xl border border-green-100 bg-white p-5 shadow-sm">
                    <SectionHeader
                      title="Add New Bed"
                      description="Register a bed in an active hospital room."
                    />

                    <form
                      onSubmit={(event) =>
                        void handleForm(
                          event,
                          async (data) => {
                            await createBed({
                              room: Number(data.get("room")),
                              bed_number: data.get("bed_number") as string,
                              bed_type: data.get("bed_type") as string,
                              daily_charge: data.get("daily_charge") as string,
                              status: "AVAILABLE",
                              is_active: true,
                            });
                          },
                          "Bed created successfully."
                        )
                      }
                      className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4"
                    >
                      <FormSelect
                        label="Room"
                        name="room"
                        required
                        options={rooms
                          .filter((room) => room.is_active)
                          .map((room) => ({
                            value: room.id,
                            label: `${room.ward_name} · ${room.room_number}`,
                          }))}
                      />

                      <FormInput
                        label="Bed Number"
                        name="bed_number"
                        required
                      />

                      <FormSelect
                        label="Bed Type"
                        name="bed_type"
                        options={[
                          { value: "STANDARD", label: "Standard" },
                          { value: "GENERAL", label: "General" },
                          { value: "PRIVATE", label: "Private" },
                          { value: "ICU", label: "ICU" },
                        ]}
                      />

                      <FormInput
                        label="Daily Charge (₹)"
                        name="daily_charge"
                        type="number"
                        required
                        placeholder="0.00"
                      />

                      <div className="md:col-span-2 xl:col-span-4">
                        <SubmitButton>
                          {submitting ? "Adding..." : "Add Bed"}
                        </SubmitButton>
                      </div>
                    </form>
                  </div>
                )}

                <div className="rounded-2xl border border-green-100 bg-white p-5 shadow-sm">
                  <SectionHeader
                    title="Bed Inventory"
                    description="Search beds and view their current availability."
                  />

                  <div className="relative mb-4 max-w-md">
                    <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                    <input
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="Search bed, room or ward..."
                      className="w-full rounded-lg border border-gray-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#267653]"
                    />
                  </div>

                  {filteredBeds.length === 0 ? (
                    <EmptyState message="No beds found." />
                  ) : (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                      {filteredBeds.map((bed) => (
                        <div
                          key={bed.id}
                          className="rounded-xl border border-green-100 bg-[#FAFCFA] p-4"
                        >
                          <div className="flex items-start justify-between">
                            <div className="rounded-lg bg-[#E7F2E9] p-2">
                              <BedDouble className="h-5 w-5 text-[#267653]" />
                            </div>
                            <StatusBadge status={bed.status} />
                          </div>

                          <h3 className="mt-3 text-lg font-bold text-[#164B36]">
                            Bed {bed.bed_number}
                          </h3>
                          <p className="mt-1 text-sm text-gray-500">
                            Room {bed.room_number} · {bed.ward_name}
                          </p>
                          <div className="mt-3 flex justify-between border-t border-green-100 pt-3 text-sm">
                            <span className="text-gray-500">
                              {bed.bed_type}
                            </span>
                            <span className="font-semibold text-[#164B36]">
                              ₹{bed.daily_charge}/day
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* WARDS & ROOMS */}
            {activeTab === "wards" && (
              <div className="space-y-5">
                {canManageWards && (
                  <>
                    <div className="rounded-2xl border border-green-100 bg-white p-5 shadow-sm">
                      <SectionHeader
                        title="Create Ward"
                        description="Add a new hospital ward."
                      />

                      <form
                        onSubmit={(event) =>
                          void handleForm(
                            event,
                            async (data) => {
                              await createWard({
                                name: data.get("name") as string,
                                code: data.get("code") as string,
                                ward_type: data.get("ward_type") as Ward["ward_type"],
                                floor_number: Number(data.get("floor_number")),
                                description: data.get("description") as string,
                                is_active: true,
                              });
                            },
                            "Ward created successfully."
                          )
                        }
                        className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4"
                      >
                        <FormInput label="Ward Name" name="name" required />
                        <FormInput label="Ward Code" name="code" required />

                        <FormSelect
                          label="Ward Type"
                          name="ward_type"
                          required
                          options={[
                            { value: "GENERAL", label: "General" },
                            { value: "PRIVATE", label: "Private" },
                            { value: "ICU", label: "ICU" },
                            { value: "NICU", label: "NICU" },
                            { value: "PEDIATRIC", label: "Pediatric" },
                            { value: "MATERNITY", label: "Maternity" },
                            { value: "EMERGENCY", label: "Emergency" },
                            { value: "SURGICAL", label: "Surgical" },
                            { value: "OTHER", label: "Other" },
                          ]}
                        />

                        <FormInput
                          label="Floor Number"
                          name="floor_number"
                          type="number"
                          required
                          defaultValue={0}
                        />

                        <div className="md:col-span-2 xl:col-span-4">
                          <FormInput label="Description" name="description" />
                        </div>

                        <div className="md:col-span-2 xl:col-span-4">
                          <SubmitButton>Create Ward</SubmitButton>
                        </div>
                      </form>
                    </div>

                    <div className="rounded-2xl border border-green-100 bg-white p-5 shadow-sm">
                      <SectionHeader
                        title="Create Room"
                        description="Add a room to an existing ward."
                      />

                      <form
                        onSubmit={(event) =>
                          void handleForm(
                            event,
                            async (data) => {
                              await createRoom({
                                ward: Number(data.get("ward")),
                                room_number: data.get("room_number") as string,
                                room_type: data.get("room_type") as string,
                                capacity: Number(data.get("capacity")),
                                is_active: true,
                              });
                            },
                            "Room created successfully."
                          )
                        }
                        className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4"
                      >
                        <FormSelect
                          label="Ward"
                          name="ward"
                          required
                          options={wards
                            .filter((ward) => ward.is_active)
                            .map((ward) => ({
                              value: ward.id,
                              label: ward.name,
                            }))}
                        />

                        <FormInput
                          label="Room Number"
                          name="room_number"
                          required
                        />

                        <FormInput
                          label="Room Type"
                          name="room_type"
                          defaultValue="STANDARD"
                        />

                        <FormInput
                          label="Capacity"
                          name="capacity"
                          type="number"
                          required
                          defaultValue={1}
                        />

                        <div className="md:col-span-2 xl:col-span-4">
                          <SubmitButton>Create Room</SubmitButton>
                        </div>
                      </form>
                    </div>
                  </>
                )}

                <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                  <div className="rounded-2xl border border-green-100 bg-white p-5 shadow-sm">
                    <SectionHeader
                      title="Hospital Wards"
                      description={`${wards.length} wards registered`}
                    />

                    {wards.length === 0 ? (
                      <EmptyState message="No wards found." />
                    ) : (
                      <div className="space-y-3">
                        {wards.map((ward) => (
                          <div
                            key={ward.id}
                            className="flex items-center justify-between rounded-xl bg-[#F7FAF7] p-3"
                          >
                            <div>
                              <p className="font-semibold text-[#164B36]">
                                {ward.name}
                              </p>
                              <p className="mt-1 text-xs text-gray-500">
                                {ward.code} · {ward.ward_type} · Floor{" "}
                                {ward.floor_number}
                              </p>
                            </div>
                            <StatusBadge
                              status={ward.is_active ? "ACTIVE" : "INACTIVE"}
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="rounded-2xl border border-green-100 bg-white p-5 shadow-sm">
                    <SectionHeader
                      title="Hospital Rooms"
                      description={`${rooms.length} rooms registered`}
                    />

                    {rooms.length === 0 ? (
                      <EmptyState message="No rooms found." />
                    ) : (
                      <div className="space-y-3">
                        {rooms.map((room) => (
                          <div
                            key={room.id}
                            className="flex items-center justify-between rounded-xl bg-[#F7FAF7] p-3"
                          >
                            <div>
                              <p className="font-semibold text-[#164B36]">
                                Room {room.room_number}
                              </p>
                              <p className="mt-1 text-xs text-gray-500">
                                {room.ward_name} · {room.room_type} · Capacity{" "}
                                {room.capacity}
                              </p>
                            </div>
                            <StatusBadge
                              status={room.is_active ? "ACTIVE" : "INACTIVE"}
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* ALLOCATIONS */}
            {activeTab === "allocations" && (
              <div className="space-y-5">
                {canManageAllocations && (
                  <div className="rounded-2xl border border-green-100 bg-white p-5 shadow-sm">
                    <SectionHeader
                      title="Allocate Bed"
                      description="Assign an available bed to an active admission."
                    />

                    <form
                      onSubmit={(event) =>
                        void handleForm(
                          event,
                          async (data) => {
                            await createAllocation(
                              Number(data.get("admission")),
                              Number(data.get("bed"))
                            );
                          },
                          "Bed allocated successfully."
                        )
                      }
                      className="grid grid-cols-1 gap-4 md:grid-cols-2"
                    >
                      <FormSelect
                        label="Admission"
                        name="admission"
                        required
                        options={admissions
                          .filter((admission) =>
                            ["ADMITTED", "UNDER_TREATMENT"].includes(
                              admission.admission_status
                            )
                          )
                          .map((admission) => ({
                            value: admission.id,
                            label: `${admission.admission_number} · ${admission.patient_name}`,
                          }))}
                      />

                      <FormSelect
                        label="Available Bed"
                        name="bed"
                        required
                        options={availableBeds.map((bed) => ({
                          value: bed.id,
                          label: `${bed.ward_name} · Room ${bed.room_number} · Bed ${bed.bed_number}`,
                        }))}
                      />

                      <div className="md:col-span-2">
                        <SubmitButton>Allocate Bed</SubmitButton>
                      </div>
                    </form>
                  </div>
                )}

                <div className="rounded-2xl border border-green-100 bg-white p-5 shadow-sm">
                  <SectionHeader
                    title="Bed Allocations"
                    description="Current and previous bed assignments."
                  />

                  {allocations.length === 0 ? (
                    <EmptyState message="No bed allocations found." />
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[750px] text-left text-sm">
                        <thead>
                          <tr className="border-b border-green-100 bg-[#F7FAF7] text-xs uppercase text-gray-500">
                            <th className="px-4 py-3">Admission</th>
                            <th className="px-4 py-3">Bed</th>
                            <th className="px-4 py-3">Allocated At</th>
                            <th className="px-4 py-3">Released At</th>
                            <th className="px-4 py-3">Status</th>
                            <th className="px-4 py-3">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {allocations.map((allocation) => (
                            <tr key={allocation.id}>
                              <td className="px-4 py-4 font-semibold text-[#164B36]">
                                {allocation.admission_number}
                              </td>
                              <td className="px-4 py-4">
                                {allocation.bed_number}
                              </td>
                              <td className="px-4 py-4">
                                {formatDateTime(allocation.allocated_at)}
                              </td>
                              <td className="px-4 py-4">
                                {formatDateTime(allocation.released_at)}
                              </td>
                              <td className="px-4 py-4">
                                <StatusBadge
                                  status={allocation.allocation_status}
                                />
                              </td>
                              <td className="px-4 py-4">
                                {canManageAllocations &&
                                allocation.allocation_status === "ACTIVE" ? (
                                  <button
                                    onClick={() => {
                                      const notes = window.prompt(
                                        "Enter bed release notes:"
                                      );

                                      if (notes !== null) {
                                        void runAction(
                                          () =>
                                            releaseAllocation(
                                              allocation.id,
                                              notes
                                            ),
                                          "Bed released successfully."
                                        );
                                      }
                                    }}
                                    className="rounded-lg bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700 hover:bg-amber-100"
                                  >
                                    Release Bed
                                  </button>
                                ) : (
                                  "—"
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TRANSFERS */}
            {activeTab === "transfers" && (
              <div className="space-y-5">
                {canManageTransfers && (
                  <div className="rounded-2xl border border-green-100 bg-white p-5 shadow-sm">
                    <SectionHeader
                      title="Transfer Patient"
                      description="Transfer a patient from their current bed to another available bed."
                    />

                    <form
                      onSubmit={(event) =>
                        void handleForm(
                          event,
                          async (data) => {
                            await createTransfer({
                              admission: Number(data.get("admission")),
                              from_bed: Number(data.get("from_bed")),
                              to_bed: Number(data.get("to_bed")),
                              transfer_reason: data.get("transfer_reason") as string,
                            });
                          },
                          "Bed transfer completed successfully."
                        )
                      }
                      className="grid grid-cols-1 gap-4 md:grid-cols-2"
                    >
                      <FormSelect
                        label="Admission"
                        name="admission"
                        required
                        options={admissions
                          .filter((admission) =>
                            ["ADMITTED", "UNDER_TREATMENT"].includes(
                              admission.admission_status
                            )
                          )
                          .map((admission) => ({
                            value: admission.id,
                            label: `${admission.admission_number} · ${admission.patient_name}`,
                          }))}
                      />

                      <FormSelect
                        label="Current Bed"
                        name="from_bed"
                        required
                        options={allocations
                          .filter(
                            (allocation) =>
                              allocation.allocation_status === "ACTIVE"
                          )
                          .map((allocation) => ({
                            value: allocation.bed,
                            label: `${allocation.admission_number} · Bed ${allocation.bed_number}`,
                          }))}
                      />

                      <FormSelect
                        label="Destination Bed"
                        name="to_bed"
                        required
                        options={availableBeds.map((bed) => ({
                          value: bed.id,
                          label: `${bed.ward_name} · Room ${bed.room_number} · Bed ${bed.bed_number}`,
                        }))}
                      />

                      <FormInput
                        label="Transfer Reason"
                        name="transfer_reason"
                        required
                        placeholder="Reason for transfer"
                      />

                      <div className="md:col-span-2">
                        <SubmitButton>Complete Transfer</SubmitButton>
                      </div>
                    </form>
                  </div>
                )}

                <div className="rounded-2xl border border-green-100 bg-white p-5 shadow-sm">
                  <SectionHeader
                    title="Transfer History"
                    description="Review completed and pending bed transfers."
                  />

                  {transfers.length === 0 ? (
                    <EmptyState message="No bed transfers found." />
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[750px] text-left text-sm">
                        <thead>
                          <tr className="border-b border-green-100 bg-[#F7FAF7] text-xs uppercase text-gray-500">
                            <th className="px-4 py-3">Transfer Number</th>
                            <th className="px-4 py-3">Admission ID</th>
                            <th className="px-4 py-3">From Bed ID</th>
                            <th className="px-4 py-3">To Bed ID</th>
                            <th className="px-4 py-3">Reason</th>
                            <th className="px-4 py-3">Status</th>
                            <th className="px-4 py-3">Requested At</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {transfers.map((transfer: BedTransfer) => (
                            <tr key={transfer.id}>
                              <td className="px-4 py-4 font-semibold text-[#164B36]">
                                {transfer.transfer_number}
                              </td>
                              <td className="px-4 py-4">
                                {transfer.admission}
                              </td>
                              <td className="px-4 py-4">
                                {transfer.from_bed}
                              </td>
                              <td className="px-4 py-4">
                                {transfer.to_bed}
                              </td>
                              <td className="px-4 py-4">
                                {transfer.transfer_reason}
                              </td>
                              <td className="px-4 py-4">
                                <StatusBadge
                                  status={transfer.transfer_status}
                                />
                              </td>
                              <td className="px-4 py-4">
                                {formatDateTime(transfer.requested_at)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
