
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  ClipboardList,
  Plus,
  Search,
  FileText,

  UserRound,
  
  X,
} from "lucide-react";

import DashboardLayout from "../../components/layout/DashboardLayout";
import { useAuth } from "../../context/AuthContext";
import { USER_ROLES } from "../../utils/roles";

import {
  createMedicalRecord,
  getMedicalRecords,
} from "../../services/medicalRecordService";

import type {
  MedicalRecord,
  MedicalRecordPayload,
  VitalSigns,
} from "../../types/medicalRecord";

const emptyVitals: VitalSigns = {
  temperature: "",
  blood_pressure: "",
  heart_rate: "",
  respiratory_rate: "",
  oxygen_saturation: "",
  weight: "",
  height: "",
  bmi: "",
};

const initialForm = {
  patient: "",
  doctor: "",
  appointment: "",
  chief_complaint: "",
  symptoms: "",
  medical_history: "",
  clinical_examination: "",
  doctor_notes: "",
  follow_up_date: "",
};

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
    return Object.entries(data)
      .map(([key, value]) => {
        const message = Array.isArray(value)
          ? value.join(", ")
          : String(value);
        return `${key}: ${message}`;
      })
      .join(" | ");
  }

  return err.message || "Something went wrong. Please try again.";
}

function MedicalRecordsPage() {
  const { user } = useAuth();

  const roles = user?.roles ?? [];

  const canManage =
    roles.includes(USER_ROLES.SUPER_ADMIN) ||
    roles.includes(USER_ROLES.DOCTOR);

  const [records, setRecords] = useState<MedicalRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [form, setForm] = useState(initialForm);
  const [vitals, setVitals] = useState<VitalSigns>(emptyVitals);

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

  const filteredRecords = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return records;

    return records.filter((record) =>
      [
        record.record_number,
        record.patient_name,
        record.doctor_name,
        record.chief_complaint,
      ]
        .join(" ")
        .toLowerCase()
        .includes(query)
    );
  }, [records, search]);

  const updateForm = (
    field: keyof typeof initialForm,
    value: string
  ) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const updateVital = (field: keyof VitalSigns, value: string) => {
    setVitals((current) => ({ ...current, [field]: value }));
  };

  const handleCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setFormError("");

    const payload: MedicalRecordPayload = {
      patient: Number(form.patient),
      doctor: Number(form.doctor),
      appointment: form.appointment
        ? Number(form.appointment)
        : null,
      chief_complaint: form.chief_complaint.trim(),
      symptoms: form.symptoms.trim(),
      medical_history: form.medical_history.trim(),
      clinical_examination: form.clinical_examination.trim(),
      doctor_notes: form.doctor_notes.trim(),
      follow_up_date: form.follow_up_date || null,
      vital_signs: Object.fromEntries(
        Object.entries(vitals)
          .filter(([, value]) => value !== "")
          .map(([key, value]) => [
            key,
            key === "blood_pressure" ? value : Number(value),
          ])
      ),
    };

    if (
      !Number.isInteger(payload.patient) ||
      payload.patient <= 0 ||
      !Number.isInteger(payload.doctor) ||
      payload.doctor <= 0
    ) {
      setFormError("Enter valid Patient ID and Doctor Profile ID.");
      setSaving(false);
      return;
    }

    try {
      await createMedicalRecord(payload);
      setShowCreate(false);
      setForm(initialForm);
      setVitals(emptyVitals);
      await loadRecords();
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const stats = [
    {
      label: "Total Records",
      value: records.length,
      icon: ClipboardList,
    },
    {
      label: "With Diagnoses",
      value: records.filter((record) => record.diagnoses.length > 0).length,
      icon: Activity,
    },
    {
      label: "With Attachments",
      value: records.filter((record) => record.attachments.length > 0).length,
      icon: FileText,
    },
  ];

  return (
    <DashboardLayout>
      <div className="space-y-6 p-4 md:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-medium text-emerald-700">
              CLINICAL MANAGEMENT
            </p>
            <h1 className="mt-1 text-2xl font-bold text-gray-900">
              Medical Records
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              View and manage patient clinical records.
            </p>
          </div>

          {canManage && (
            <button
              type="button"
              onClick={() => {
                setFormError("");
                setShowCreate(true);
              }}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-800"
            >
              <Plus size={18} />
              Create Medical Record
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {stats.map((stat) => {
            const Icon = stat.icon;

            return (
              <div
                key={stat.label}
                className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">{stat.label}</p>
                    <p className="mt-2 text-2xl font-bold text-gray-900">
                      {stat.value}
                    </p>
                  </div>
                  <div className="rounded-xl bg-emerald-50 p-3 text-emerald-700">
                    <Icon size={22} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">
                Patient Records
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Search by record number, patient, doctor, or complaint.
              </p>
            </div>

            <div className="relative w-full sm:max-w-sm">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search medical records..."
                className="w-full rounded-xl border border-gray-200 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
              />
            </div>
          </div>

          {loading ? (
            <div className="py-12 text-center text-sm text-gray-500">
              Loading medical records...
            </div>
          ) : error ? (
            <div className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
              {error}
              <button
                type="button"
                onClick={() => void loadRecords()}
                className="ml-2 font-semibold underline"
              >
                Retry
              </button>
            </div>
          ) : filteredRecords.length === 0 ? (
            <div className="rounded-xl border border-dashed border-gray-200 px-4 py-12 text-center">
              <FileText className="mx-auto text-gray-300" size={36} />
              <p className="mt-3 font-medium text-gray-700">
                No medical records found
              </p>
              <p className="mt-1 text-sm text-gray-500">
                {search
                  ? "Try a different search term."
                  : "Medical records will appear here when available."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left">
                <thead>
                  <tr className="border-b border-gray-100 text-xs uppercase tracking-wide text-gray-500">
                    <th className="px-3 py-3 font-semibold">Record</th>
                    <th className="px-3 py-3 font-semibold">Patient</th>
                    <th className="px-3 py-3 font-semibold">Doctor</th>
                    <th className="px-3 py-3 font-semibold">Complaint</th>
                    <th className="px-3 py-3 font-semibold">Date</th>
                    <th className="px-3 py-3 text-right font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRecords.map((record) => (
                    <tr
                      key={record.id}
                      className="border-b border-gray-50 transition hover:bg-emerald-50/40"
                    >
                      <td className="px-3 py-4">
                        <span className="font-semibold text-emerald-800">
                          {record.record_number}
                        </span>
                      </td>
                      <td className="px-3 py-4">
                        <div className="flex items-center gap-2">
                          <UserRound size={16} className="text-gray-400" />
                          <span className="text-sm font-medium text-gray-800">
                            {record.patient_name}
                          </span>
                        </div>
                      </td>
                      <td className="px-3 py-4 text-sm text-gray-600">
                        {record.doctor_name}
                      </td>
                      <td className="max-w-[220px] truncate px-3 py-4 text-sm text-gray-600">
                        {record.chief_complaint}
                      </td>
                      <td className="px-3 py-4 text-sm text-gray-600">
                        {new Date(record.created_at).toLocaleDateString()}
                      </td>
                      <td className="px-3 py-4 text-right">
                        <Link
                          to={`/medical-records/${record.id}`}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-100"
                        >
                          View
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {!loading && !error && (
            <p className="mt-4 text-xs text-gray-400">
              Showing {filteredRecords.length} of {records.length} records
            </p>
          )}
        </div>
      </div>

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-6 w-full max-w-3xl rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-gray-100 px-6 py-4">
              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  Create Medical Record
                </h2>
                <p className="text-sm text-gray-500">
                  Enter the patient's clinical information.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreate} className="max-h-[75vh] space-y-5 overflow-y-auto p-6">
              {formError && (
                <div className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
                  {formError}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-3">
                <label className="text-sm font-medium text-gray-700">
                  Patient ID *
                  <input
                    required
                    type="number"
                    min="1"
                    value={form.patient}
                    onChange={(event) => updateForm("patient", event.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-gray-200 px-3 py-2.5 outline-none focus:border-emerald-600"
                    placeholder="Patient ID"
                  />
                </label>

                <label className="text-sm font-medium text-gray-700">
                  Doctor Profile ID *
                  <input
                    required
                    type="number"
                    min="1"
                    value={form.doctor}
                    onChange={(event) => updateForm("doctor", event.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-gray-200 px-3 py-2.5 outline-none focus:border-emerald-600"
                    placeholder="Doctor ID"
                  />
                </label>

                <label className="text-sm font-medium text-gray-700">
                  Appointment ID
                  <input
                    type="number"
                    min="1"
                    value={form.appointment}
                    onChange={(event) => updateForm("appointment", event.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-gray-200 px-3 py-2.5 outline-none focus:border-emerald-600"
                    placeholder="Optional"
                  />
                </label>
              </div>

              <label className="block text-sm font-medium text-gray-700">
                Chief Complaint *
                <textarea
                  required
                  rows={2}
                  value={form.chief_complaint}
                  onChange={(event) => updateForm("chief_complaint", event.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-gray-200 px-3 py-2.5 outline-none focus:border-emerald-600"
                  placeholder="Main reason for the visit..."
                />
              </label>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="text-sm font-medium text-gray-700">
                  Symptoms
                  <textarea
                    rows={3}
                    value={form.symptoms}
                    onChange={(event) => updateForm("symptoms", event.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-gray-200 px-3 py-2.5 outline-none focus:border-emerald-600"
                  />
                </label>

                <label className="text-sm font-medium text-gray-700">
                  Medical History
                  <textarea
                    rows={3}
                    value={form.medical_history}
                    onChange={(event) => updateForm("medical_history", event.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-gray-200 px-3 py-2.5 outline-none focus:border-emerald-600"
                  />
                </label>

                <label className="text-sm font-medium text-gray-700">
                  Clinical Examination
                  <textarea
                    rows={3}
                    value={form.clinical_examination}
                    onChange={(event) => updateForm("clinical_examination", event.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-gray-200 px-3 py-2.5 outline-none focus:border-emerald-600"
                  />
                </label>

                <label className="text-sm font-medium text-gray-700">
                  Doctor Notes
                  <textarea
                    rows={3}
                    value={form.doctor_notes}
                    onChange={(event) => updateForm("doctor_notes", event.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-gray-200 px-3 py-2.5 outline-none focus:border-emerald-600"
                  />
                </label>
              </div>

              <div>
                <h3 className="mb-3 flex items-center gap-2 font-semibold text-gray-800">
                  <Activity size={18} className="text-emerald-700" />
                  Vital Signs
                </h3>

                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {(
                    [
                      ["temperature", "Temperature (°C)"],
                      ["blood_pressure", "Blood Pressure"],
                      ["heart_rate", "Heart Rate"],
                      ["respiratory_rate", "Respiratory Rate"],
                      ["oxygen_saturation", "Oxygen Saturation (%)"],
                      ["weight", "Weight (kg)"],
                      ["height", "Height (cm)"],
                      ["bmi", "BMI"],
                    ] as [keyof VitalSigns, string][]
                  ).map(([key, label]) => (
                    <label key={key} className="text-xs font-medium text-gray-600">
                      {label}
                      <input
                        type="text"
                        value={String(vitals[key] ?? "")}
                        onChange={(event) => updateVital(key, event.target.value)}
                        className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-emerald-600"
                      />
                    </label>
                  ))}
                </div>
              </div>

              <label className="block max-w-xs text-sm font-medium text-gray-700">
                Follow-up Date
                <input
                  type="date"
                  min={new Date().toISOString().slice(0, 10)}
                  value={form.follow_up_date}
                  onChange={(event) => updateForm("follow_up_date", event.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-gray-200 px-3 py-2.5 outline-none focus:border-emerald-600"
                />
              </label>

              <div className="flex flex-col-reverse justify-end gap-3 border-t border-gray-100 pt-4 sm:flex-row">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="rounded-xl border border-gray-200 px-5 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? "Creating..." : "Create Record"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}

export default MedicalRecordsPage;
