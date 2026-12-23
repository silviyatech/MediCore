
import { useEffect, useMemo, useState } from "react";
import type { FormEvent, ReactNode } from "react";

import {
  Activity,
  FileText,
  Plus,
  Search,
  Trash2,
  X,
  RefreshCw,
  FilePlus,
  CheckCircle2,
  XCircle,
  Pill,
} from "lucide-react";

import DashboardLayout from "../../components/layout/DashboardLayout";
import { useAuth } from "../../context/AuthContext";
import { USER_ROLES } from "../../utils/roles";

import type {
  MedicalRecord,
  Prescription,
  PrescriptionItemPayload,
  PrescriptionStatus,
} from "../../types/medicalRecord";

import { getMedicalRecords } from "../../services/medicalRecordService";

import {
  createPrescription,
  updatePrescription,
  createPrescriptionItem,
  deletePrescriptionItem,
} from "../../services/prescriptionService";
type StatusFilter = "ALL" | PrescriptionStatus;

const initialMedicine: PrescriptionItemPayload = {
  medicine_name: "",
  dosage: "",
  frequency: "",
  duration: "",
  quantity: 1,
  instructions: "",
};

function getErrorMessage(error: unknown): string {
  const err = error as {
    response?: { data?: Record<string, unknown> | string };
    message?: string;
  };

  const data = err.response?.data;

  if (typeof data === "string") return data;

  if (data && typeof data === "object") {
    return Object.entries(data)
      .map(([key, value]) => {
        const message = Array.isArray(value)
          ? value.join(", ")
          : String(value);

        return `${key}: ${message}`;
      })
      .join(" | ");
  }

  return err.message || "Something went wrong.";
}

function PrescriptionStatusBadge({
  status,
}: {
  status: PrescriptionStatus;
}) {
  const styles: Record<PrescriptionStatus, string> = {
    ACTIVE: "bg-emerald-50 text-emerald-800",
    COMPLETED: "bg-blue-50 text-blue-800",
    CANCELLED: "bg-red-50 text-red-700",
  };

  return (
    <span
      className={
        "inline-flex rounded-full px-3 py-1 text-xs font-semibold " +
        styles[status]
      }
    >
      {status}
    </span>
  );
}

function PrescriptionsPage() {
  const { user } = useAuth();
  const roles = user?.roles ?? [];

  const canManage =
    roles.includes(USER_ROLES.SUPER_ADMIN) ||
    roles.includes(USER_ROLES.DOCTOR);

  const [records, setRecords] = useState<MedicalRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] =
    useState<StatusFilter>("ALL");

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [selectedRecordId, setSelectedRecordId] = useState("");
  const [prescriptionInstructions, setPrescriptionInstructions] =
    useState("");

  const [selectedPrescription, setSelectedPrescription] =
    useState<Prescription | null>(null);

  const [showMedicineForm, setShowMedicineForm] = useState(false);
  const [medicineForm, setMedicineForm] =
    useState<PrescriptionItemPayload>(initialMedicine);

  const [saving, setSaving] = useState(false);

  const loadRecords = async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getMedicalRecords();
      setRecords(data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadRecords();
  }, []);

  const prescriptions = useMemo(() => {
    return records.flatMap((record) =>
      (record.prescriptions ?? []).map((prescription) => ({
        ...prescription,
        medical_record: record.id,
        medical_record_number:
          prescription.medical_record_number || record.record_number,
        patient_name: record.patient_name,
        patient_id: record.patient,
        doctor_name: prescription.doctor_name || record.doctor_name,
      }))
    );
  }, [records]);

  const filteredPrescriptions = useMemo(() => {
    const term = search.trim().toLowerCase();

    return prescriptions.filter((prescription) => {
      const matchesStatus =
        statusFilter === "ALL" ||
        prescription.status === statusFilter;

      const matchesSearch =
        !term ||
        prescription.prescription_number.toLowerCase().includes(term) ||
        prescription.medical_record_number.toLowerCase().includes(term) ||
        prescription.patient_name.toLowerCase().includes(term) ||
        prescription.doctor_name.toLowerCase().includes(term) ||
        prescription.items.some((item) =>
          item.medicine_name.toLowerCase().includes(term)
        );

      return matchesStatus && matchesSearch;
    });
  }, [prescriptions, search, statusFilter]);

  const statistics = {
    total: prescriptions.length,
    active: prescriptions.filter((item) => item.status === "ACTIVE").length,
    completed: prescriptions.filter(
      (item) => item.status === "COMPLETED"
    ).length,
    cancelled: prescriptions.filter(
      (item) => item.status === "CANCELLED"
    ).length,
  };

  const refreshData = async () => {
    await loadRecords();
  };

  const handleCreatePrescription = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (!selectedRecordId) {
      setActionError("Please select a medical record.");
      return;
    }

    setSaving(true);
    setActionError("");
    setSuccessMessage("");

    try {
      await createPrescription(Number(selectedRecordId), {
        instructions: prescriptionInstructions,
      });

      setShowCreateForm(false);
      setSelectedRecordId("");
      setPrescriptionInstructions("");

      setSuccessMessage("Prescription created successfully.");
      await refreshData();
    } catch (err) {
      setActionError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleAddMedicine = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (!selectedPrescription) return;

    setSaving(true);
    setActionError("");
    setSuccessMessage("");

    try {
      await createPrescriptionItem(
        selectedPrescription.medical_record,
        selectedPrescription.id,
        medicineForm
      );

      setMedicineForm(initialMedicine);
      setShowMedicineForm(false);
      setSuccessMessage("Medicine added successfully.");

      await refreshData();
    } catch (err) {
      setActionError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (
    prescription: Prescription,
    status: PrescriptionStatus
  ) => {
    if (
      !window.confirm(
        `Change prescription status to ${status}?`
      )
    ) {
      return;
    }

    setSaving(true);
    setActionError("");
    setSuccessMessage("");

    try {
      await updatePrescription(
        prescription.medical_record,
        prescription.id,
        { status }
      );

      if (selectedPrescription?.id === prescription.id) {
        setSelectedPrescription({
          ...selectedPrescription,
          status,
        });
      }

      setSuccessMessage(
        `Prescription marked as ${status.toLowerCase()}.`
      );

      await refreshData();
    } catch (err) {
      setActionError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteMedicine = async (
    prescription: Prescription,
    itemId: number
  ) => {
    if (!window.confirm("Remove this medicine item?")) return;

    setSaving(true);
    setActionError("");
    setSuccessMessage("");

    try {
      await deletePrescriptionItem(
        prescription.medical_record,
        prescription.id,
        itemId
      );

      setSuccessMessage("Medicine item removed.");
      await refreshData();
    } catch (err) {
      setActionError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const getRecordLabel = (record: MedicalRecord) => {
    return (
      `${record.record_number} — ${record.patient_name} — ` +
      `${record.doctor_name}`
    );
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 p-4 md:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold text-emerald-700">
              MEDICAL MANAGEMENT
            </p>
            <h1 className="mt-1 text-2xl font-bold text-gray-900">
              Prescription Management
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              View and manage patient prescriptions and medicines.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void refreshData()}
              className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
            >
              <RefreshCw size={16} />
              Refresh
            </button>

            {canManage && (
              <button
                type="button"
                onClick={() => {
                  setActionError("");
                  setShowCreateForm((current) => !current);
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-800"
              >
                <FilePlus size={17} />
                Create Prescription
              </button>
            )}
          </div>
        </div>

        {error && (
          <div className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {actionError && (
          <div className="flex items-start justify-between gap-3 rounded-xl bg-red-50 p-4 text-sm text-red-700">
            <span>{actionError}</span>
            <button
              type="button"
              onClick={() => setActionError("")}
              aria-label="Dismiss error"
            >
              <X size={17} />
            </button>
          </div>
        )}

        {successMessage && (
          <div className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800">
            {successMessage}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Total Prescriptions"
            value={statistics.total}
            icon={<FileText size={21} />}
          />
          <StatCard
            title="Active"
            value={statistics.active}
            icon={<Activity size={21} />}
          />
          <StatCard
            title="Completed"
            value={statistics.completed}
            icon={<CheckCircle2 size={21} />}
          />
          <StatCard
            title="Cancelled"
            value={statistics.cancelled}
            icon={<XCircle size={21} />}
          />
        </div>

        {showCreateForm && canManage && (
          <section className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="font-semibold text-gray-900">
                  Create New Prescription
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Select an existing medical record.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                aria-label="Close form"
              >
                <X size={19} />
              </button>
            </div>

            <form
              onSubmit={handleCreatePrescription}
              className="space-y-4"
            >
              <label className="block text-sm font-medium text-gray-700">
                Medical Record
                <select
                  required
                  value={selectedRecordId}
                  onChange={(event) =>
                    setSelectedRecordId(event.target.value)
                  }
                  className="mt-1.5 w-full rounded-xl border border-gray-200 bg-white px-3 py-3 text-sm outline-none focus:border-emerald-600"
                >
                  <option value="">Select medical record</option>
                  {records.map((record) => (
                    <option key={record.id} value={record.id}>
                      {getRecordLabel(record)}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-sm font-medium text-gray-700">
                Prescription Instructions
                <textarea
                  rows={3}
                  value={prescriptionInstructions}
                  onChange={(event) =>
                    setPrescriptionInstructions(event.target.value)
                  }
                  placeholder="Enter general prescription instructions..."
                  className="mt-1.5 w-full rounded-xl border border-gray-200 p-3 text-sm outline-none focus:border-emerald-600"
                />
              </label>

              <div className="flex flex-wrap gap-2">
                <button
                  type="submit"
                  disabled={saving || records.length === 0}
                  className="rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {saving ? "Creating..." : "Create Prescription"}
                </button>

                <button
                  type="button"
                  onClick={() => setShowCreateForm(false)}
                  className="rounded-xl border border-gray-200 px-5 py-2.5 text-sm font-semibold text-gray-700"
                >
                  Cancel
                </button>
              </div>

              {records.length === 0 && (
                <p className="text-sm text-amber-700">
                  No medical records are available. Create a medical
                  record before creating a prescription.
                </p>
              )}
            </form>
          </section>
        )}

        <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="font-semibold text-gray-900">
                Prescription Records
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                {filteredPrescriptions.length} prescription(s) found
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative">
                <Search
                  size={17}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search prescriptions..."
                  className="w-full rounded-xl border border-gray-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-emerald-600 sm:w-64"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(event) =>
                  setStatusFilter(event.target.value as StatusFilter)
                }
                className="rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-emerald-600"
              >
                <option value="ALL">All statuses</option>
                <option value="ACTIVE">Active</option>
                <option value="COMPLETED">Completed</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="py-12 text-center text-sm text-gray-500">
              Loading prescriptions...
            </div>
          ) : filteredPrescriptions.length === 0 ? (
            <div className="rounded-xl bg-gray-50 px-4 py-12 text-center">
              <Pill
                size={36}
                className="mx-auto mb-3 text-emerald-700"
              />
              <h3 className="font-semibold text-gray-800">
                No prescriptions found
              </h3>
              <p className="mt-1 text-sm text-gray-500">
                Prescriptions will appear here when they are created
                within medical records.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredPrescriptions.map((prescription) => (
                <div
                  key={prescription.id}
                  className="rounded-xl border border-gray-100 p-4 transition hover:border-emerald-200"
                >
                  <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-bold text-gray-900">
                          {prescription.prescription_number}
                        </h3>
                        <PrescriptionStatusBadge
                          status={prescription.status}
                        />
                      </div>

                      <div className="mt-3 grid gap-2 text-sm text-gray-600 sm:grid-cols-2">
                        <p>
                          <span className="text-gray-400">Patient: </span>
                          <strong>{prescription.patient_name}</strong>
                        </p>
                        <p>
                          <span className="text-gray-400">Doctor: </span>
                          <strong>{prescription.doctor_name}</strong>
                        </p>
                        <p>
                          <span className="text-gray-400">Medical record: </span>
                          {prescription.medical_record_number}
                        </p>
                        <p>
                          <span className="text-gray-400">Date: </span>
                          {new Date(
                            prescription.prescribed_at
                          ).toLocaleDateString()}
                        </p>
                      </div>

                      {prescription.instructions && (
                        <p className="mt-3 whitespace-pre-wrap text-sm text-gray-600">
                          {prescription.instructions}
                        </p>
                      )}

                      <div className="mt-4 space-y-2">
                        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                          Medicines ({prescription.items.length})
                        </p>

                        {prescription.items.length === 0 ? (
                          <p className="text-sm text-gray-400">
                            No medicine items added yet.
                          </p>
                        ) : (
                          prescription.items.map((item) => (
                            <div
                              key={item.id}
                              className="flex flex-col justify-between gap-2 rounded-lg bg-emerald-50/60 p-3 sm:flex-row sm:items-center"
                            >
                              <div className="min-w-0">
                                <p className="font-semibold text-emerald-950">
                                  {item.medicine_name}
                                </p>
                                <p className="mt-1 text-xs text-gray-600">
                                  {item.dosage} · {item.frequency} ·{" "}
                                  {item.duration} · Qty: {item.quantity}
                                </p>
                                {item.instructions && (
                                  <p className="mt-1 text-xs text-gray-500">
                                    {item.instructions}
                                  </p>
                                )}
                              </div>

                              {canManage &&
                                prescription.status === "ACTIVE" && (
                                  <button
                                    type="button"
                                    disabled={saving}
                                    onClick={() =>
                                      void handleDeleteMedicine(
                                        prescription,
                                        item.id
                                      )
                                    }
                                    className="inline-flex items-center gap-1 self-start rounded-lg px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                                  >
                                    <Trash2 size={14} />
                                    Remove
                                  </button>
                                )}
                            </div>
                          ))
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 lg:w-48 lg:flex-col">
                      {canManage && (
                        <>
                          {prescription.status === "ACTIVE" && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedPrescription(prescription);
                                  setMedicineForm(initialMedicine);
                                  setShowMedicineForm(true);
                                  setActionError("");
                                }}
                                className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
                              >
                                <Plus size={15} />
                                Add Medicine
                              </button>

                              <button
                                type="button"
                                disabled={saving}
                                onClick={() =>
                                  void handleStatusChange(
                                    prescription,
                                    "COMPLETED"
                                  )
                                }
                                className="inline-flex items-center justify-center gap-2 rounded-lg border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-50 disabled:opacity-50"
                              >
                                <CheckCircle2 size={15} />
                                Complete
                              </button>

                              <button
                                type="button"
                                disabled={saving}
                                onClick={() =>
                                  void handleStatusChange(
                                    prescription,
                                    "CANCELLED"
                                  )
                                }
                                className="inline-flex items-center justify-center gap-2 rounded-lg border border-red-100 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                              >
                                <XCircle size={15} />
                                Cancel
                              </button>
                            </>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {showMedicineForm && selectedPrescription && canManage && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-black/40 p-4">
            <div className="my-auto w-full max-w-2xl rounded-2xl bg-white p-5 shadow-xl">
              <div className="mb-5 flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-gray-900">
                    Add Medicine
                  </h2>
                  <p className="mt-1 text-xs text-gray-500">
                    {selectedPrescription.prescription_number}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowMedicineForm(false)}
                  className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                  aria-label="Close medicine form"
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleAddMedicine} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField label="Medicine Name">
                    <input
                      required
                      value={medicineForm.medicine_name}
                      onChange={(event) =>
                        setMedicineForm((current) => ({
                          ...current,
                          medicine_name: event.target.value,
                        }))
                      }
                      placeholder="Medicine name"
                      className="form-input"
                    />
                  </FormField>

                  <FormField label="Dosage">
                    <input
                      required
                      value={medicineForm.dosage}
                      onChange={(event) =>
                        setMedicineForm((current) => ({
                          ...current,
                          dosage: event.target.value,
                        }))
                      }
                      placeholder="e.g. 500 mg"
                      className="form-input"
                    />
                  </FormField>

                  <FormField label="Frequency">
                    <input
                      required
                      value={medicineForm.frequency}
                      onChange={(event) =>
                        setMedicineForm((current) => ({
                          ...current,
                          frequency: event.target.value,
                        }))
                      }
                      placeholder="e.g. Twice daily"
                      className="form-input"
                    />
                  </FormField>

                  <FormField label="Duration">
                    <input
                      required
                      value={medicineForm.duration}
                      onChange={(event) =>
                        setMedicineForm((current) => ({
                          ...current,
                          duration: event.target.value,
                        }))
                      }
                      placeholder="e.g. 5 days"
                      className="form-input"
                    />
                  </FormField>

                  <FormField label="Quantity">
                    <input
                      required
                      type="number"
                      min="1"
                      value={medicineForm.quantity}
                      onChange={(event) =>
                        setMedicineForm((current) => ({
                          ...current,
                          quantity: Math.max(
                            1,
                            Number(event.target.value)
                          ),
                        }))
                      }
                      className="form-input"
                    />
                  </FormField>

                  <FormField label="Medicine Instructions">
                    <input
                      value={medicineForm.instructions}
                      onChange={(event) =>
                        setMedicineForm((current) => ({
                          ...current,
                          instructions: event.target.value,
                        }))
                      }
                      placeholder="Additional instructions"
                      className="form-input"
                    />
                  </FormField>
                </div>

                <div className="flex flex-wrap gap-2 pt-2">
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    {saving ? "Adding..." : "Add Medicine"}
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowMedicineForm(false)}
                    className="rounded-xl border border-gray-200 px-5 py-2.5 text-sm font-semibold text-gray-700"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

function StatCard({
  title,
  value,
  icon,
}: {
  title: string;
  value: number;
  icon: ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-gray-500">{title}</p>
        <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700">
          {icon}
        </div>
      </div>
      <p className="mt-4 text-3xl font-bold text-gray-900">{value}</p>
    </div>
  );
}

function FormField({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="block text-sm font-medium text-gray-700">
      {label}
      {children}
    </label>
  );
}

export default PrescriptionsPage;
