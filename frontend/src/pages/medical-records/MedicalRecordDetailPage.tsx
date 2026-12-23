
import { useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import {
  Activity,
  ArrowLeft,
  FileText,
  Plus,
  Trash2,
  Upload,
  UserRound,
  Stethoscope,
  CalendarDays,
  Pencil,
} from "lucide-react";

import DashboardLayout from "../../components/layout/DashboardLayout";
import { useAuth } from "../../context/AuthContext";
import { USER_ROLES } from "../../utils/roles";

import {
  createDiagnosis,
  deleteMedicalAttachment,
  deleteDiagnosis,
  getMedicalRecord,
  uploadMedicalAttachment,
  updateMedicalRecord,
} from "../../services/medicalRecordService";

import type {
  DiagnosisPayload,
  MedicalRecord,
  VitalSigns,
} from "../../types/medicalRecord";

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

const initialDiagnosis: DiagnosisPayload = {
  diagnosis_name: "",
  diagnosis_code: "",
  diagnosis_type: "PRIMARY",
  description: "",
};

function MedicalRecordDetailPage() {
  const { id } = useParams<{ id: string }>();
  const recordId = Number(id);

  const { user } = useAuth();
  const roles = user?.roles ?? [];

  const canManage =
    roles.includes(USER_ROLES.SUPER_ADMIN) ||
    roles.includes(USER_ROLES.DOCTOR);

  const [record, setRecord] = useState<MedicalRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [saving, setSaving] = useState(false);

  const [showDiagnosisForm, setShowDiagnosisForm] = useState(false);
  const [diagnosisForm, setDiagnosisForm] =
    useState<DiagnosisPayload>(initialDiagnosis);

  const [attachmentFile, setAttachmentFile] = useState<File | null>(null);
  const [attachmentType, setAttachmentType] = useState("OTHER");
  const [attachmentDescription, setAttachmentDescription] = useState("");

  const [editingNotes, setEditingNotes] = useState(false);
  const [doctorNotes, setDoctorNotes] = useState("");

  const loadRecord = async () => {
    try {
      setLoading(true);
      setError("");
      const data = await getMedicalRecord(recordId);
      setRecord(data);
      setDoctorNotes(data.doctor_notes || "");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (Number.isInteger(recordId) && recordId > 0) {
      void loadRecord();
    } else {
      setError("Invalid medical record ID.");
      setLoading(false);
    }
  }, [recordId]);

  const handleDiagnosisSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setActionError("");

    try {
      await createDiagnosis(recordId, diagnosisForm);
      setDiagnosisForm(initialDiagnosis);
      setShowDiagnosisForm(false);
      await loadRecord();
    } catch (err) {
      setActionError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDiagnosisDelete = async (diagnosisId: number) => {
    if (!window.confirm("Delete this diagnosis?")) return;

    try {
      setActionError("");
      await deleteDiagnosis(recordId, diagnosisId);
      await loadRecord();
    } catch (err) {
      setActionError(getErrorMessage(err));
    }
  };

  const handleAttachmentUpload = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (!attachmentFile) {
      setActionError("Please select a file to upload.");
      return;
    }

    setSaving(true);
    setActionError("");

    try {
      await uploadMedicalAttachment(
        recordId,
        attachmentFile,
        attachmentType,
        attachmentDescription
      );

      setAttachmentFile(null);
      setAttachmentType("OTHER");
      setAttachmentDescription("");

      const input = document.getElementById(
        "medical-attachment-file"
      ) as HTMLInputElement | null;

      if (input) input.value = "";

      await loadRecord();
    } catch (err) {
      setActionError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleAttachmentDelete = async (attachmentId: number) => {
    if (!window.confirm("Delete this attachment?")) return;

    try {
      setActionError("");
      await deleteMedicalAttachment(recordId, attachmentId);
      await loadRecord();
    } catch (err) {
      setActionError(getErrorMessage(err));
    }
  };

  const handleNotesSave = async () => {
    setSaving(true);
    setActionError("");

    try {
      await updateMedicalRecord(recordId, {
        doctor_notes: doctorNotes,
      });

      setEditingNotes(false);
      await loadRecord();
    } catch (err) {
      setActionError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const vitalLabels: {
    key: keyof VitalSigns;
    label: string;
    unit: string;
  }[] = [
    { key: "temperature", label: "Temperature", unit: "°C" },
    { key: "blood_pressure", label: "Blood Pressure", unit: "" },
    { key: "heart_rate", label: "Heart Rate", unit: "bpm" },
    { key: "respiratory_rate", label: "Respiratory Rate", unit: "/min" },
    { key: "oxygen_saturation", label: "Oxygen Saturation", unit: "%" },
    { key: "weight", label: "Weight", unit: "kg" },
    { key: "height", label: "Height", unit: "cm" },
    { key: "bmi", label: "BMI", unit: "" },
  ];

  if (loading) {
    return (
      <DashboardLayout>
        <div className="p-8 text-center text-sm text-gray-500">
          Loading medical record...
        </div>
      </DashboardLayout>
    );
  }

  if (error || !record) {
    return (
      <DashboardLayout>
        <div className="space-y-4 p-6">
          <Link
            to="/medical-records"
            className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-700"
          >
            <ArrowLeft size={17} />
            Back to Medical Records
          </Link>
          <div className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
            {error || "Medical record not found."}
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6 p-4 md:p-6">
        <Link
          to="/medical-records"
          className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-700 hover:text-emerald-900"
        >
          <ArrowLeft size={17} />
          Back to Medical Records
        </Link>

        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
              Medical Record
            </p>
            <h1 className="mt-1 text-2xl font-bold text-gray-900">
              {record.record_number}
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              Created {new Date(record.created_at).toLocaleString()}
            </p>
          </div>

          <div className="rounded-xl bg-emerald-50 px-4 py-3">
            <p className="text-xs text-emerald-700">Patient</p>
            <p className="font-semibold text-emerald-950">
              {record.patient_name}
            </p>
          </div>
        </div>

        {actionError && (
          <div className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
            {actionError}
          </div>
        )}

        <div className="grid gap-4 md:grid-cols-2">
          <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <h2 className="mb-4 flex items-center gap-2 font-semibold text-gray-900">
              <UserRound size={19} className="text-emerald-700" />
              Patient Information
            </h2>
            <InfoRow label="Patient" value={record.patient_name} />
            <InfoRow label="Patient ID" value={String(record.patient)} />
            <InfoRow
              label="Appointment ID"
              value={record.appointment ? String(record.appointment) : "Not linked"}
            />
          </section>

          <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <h2 className="mb-4 flex items-center gap-2 font-semibold text-gray-900">
              <Stethoscope size={19} className="text-emerald-700" />
              Doctor Information
            </h2>
            <InfoRow label="Doctor" value={record.doctor_name} />
            <InfoRow label="Doctor Profile ID" value={String(record.doctor)} />
            <InfoRow
              label="Follow-up"
              value={
                record.follow_up_date
                  ? new Date(record.follow_up_date).toLocaleDateString()
                  : "Not scheduled"
              }
            />
          </section>
        </div>

        <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <h2 className="mb-4 flex items-center gap-2 font-semibold text-gray-900">
            <FileText size={19} className="text-emerald-700" />
            Clinical Information
          </h2>

          <div className="grid gap-5 md:grid-cols-2">
            <InfoBlock
              label="Chief Complaint"
              value={record.chief_complaint}
            />
            <InfoBlock label="Symptoms" value={record.symptoms} />
            <InfoBlock
              label="Medical History"
              value={record.medical_history}
            />
            <InfoBlock
              label="Clinical Examination"
              value={record.clinical_examination}
            />
          </div>
        </section>

        <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <h2 className="mb-4 flex items-center gap-2 font-semibold text-gray-900">
            <Activity size={19} className="text-emerald-700" />
            Vital Signs
          </h2>

          {Object.keys(record.vital_signs || {}).length === 0 ? (
            <p className="text-sm text-gray-500">
              No vital signs have been recorded.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {vitalLabels.map((item) => {
                const value = record.vital_signs?.[item.key];

                if (value === undefined || value === null || value === "") {
                  return null;
                }

                return (
                  <div
                    key={item.key}
                    className="rounded-xl bg-emerald-50/70 p-4"
                  >
                    <p className="text-xs text-gray-500">{item.label}</p>
                    <p className="mt-2 text-xl font-bold text-emerald-900">
                      {value}
                      {item.unit ? ` ${item.unit}` : ""}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="font-semibold text-gray-900">Doctor Notes</h2>

            {canManage && !editingNotes && (
              <button
                type="button"
                onClick={() => setEditingNotes(true)}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-800"
              >
                <Pencil size={15} />
                Edit Notes
              </button>
            )}
          </div>

          {editingNotes ? (
            <div className="space-y-3">
              <textarea
                rows={5}
                value={doctorNotes}
                onChange={(event) => setDoctorNotes(event.target.value)}
                className="w-full rounded-xl border border-gray-200 p-3 text-sm outline-none focus:border-emerald-600"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => void handleNotesSave()}
                  disabled={saving}
                  className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
                >
                  {saving ? "Saving..." : "Save Notes"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDoctorNotes(record.doctor_notes || "");
                    setEditingNotes(false);
                  }}
                  className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <p className="whitespace-pre-wrap text-sm leading-6 text-gray-600">
              {record.doctor_notes || "No doctor notes available."}
            </p>
          )}
        </section>

        <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold text-gray-900">Diagnoses</h2>
              <p className="mt-1 text-sm text-gray-500">
                {record.diagnoses.length} diagnosis(es) recorded
              </p>
            </div>

            {canManage && (
              <button
                type="button"
                onClick={() => setShowDiagnosisForm((current) => !current)}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
              >
                <Plus size={16} />
                Add Diagnosis
              </button>
            )}
          </div>

          {showDiagnosisForm && canManage && (
            <form
              onSubmit={handleDiagnosisSubmit}
              className="mb-5 grid gap-3 rounded-xl bg-emerald-50/60 p-4 sm:grid-cols-2"
            >
              <input
                required
                value={diagnosisForm.diagnosis_name}
                onChange={(event) =>
                  setDiagnosisForm((current) => ({
                    ...current,
                    diagnosis_name: event.target.value,
                  }))
                }
                placeholder="Diagnosis name"
                className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-600"
              />

              <input
                value={diagnosisForm.diagnosis_code}
                onChange={(event) =>
                  setDiagnosisForm((current) => ({
                    ...current,
                    diagnosis_code: event.target.value,
                  }))
                }
                placeholder="Diagnosis code (optional)"
                className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-600"
              />

              <select
                value={diagnosisForm.diagnosis_type}
                onChange={(event) =>
                  setDiagnosisForm((current) => ({
                    ...current,
                    diagnosis_type: event.target.value as
                      | "PRIMARY"
                      | "SECONDARY",
                  }))
                }
                className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-600"
              >
                <option value="PRIMARY">Primary</option>
                <option value="SECONDARY">Secondary</option>
              </select>

              <input
                value={diagnosisForm.description}
                onChange={(event) =>
                  setDiagnosisForm((current) => ({
                    ...current,
                    description: event.target.value,
                  }))
                }
                placeholder="Description (optional)"
                className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-600"
              />

              <div className="flex gap-2 sm:col-span-2">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
                >
                  {saving ? "Saving..." : "Save Diagnosis"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowDiagnosisForm(false)}
                  className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-gray-700"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {record.diagnoses.length === 0 ? (
            <p className="py-5 text-sm text-gray-500">
              No diagnoses have been added.
            </p>
          ) : (
            <div className="space-y-3">
              {record.diagnoses.map((diagnosis) => (
                <div
                  key={diagnosis.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-gray-100 p-4 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-gray-900">
                        {diagnosis.diagnosis_name}
                      </p>
                      <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                        {diagnosis.diagnosis_type}
                      </span>
                    </div>
                    {diagnosis.diagnosis_code && (
                      <p className="mt-1 text-xs text-gray-500">
                        Code: {diagnosis.diagnosis_code}
                      </p>
                    )}
                    {diagnosis.description && (
                      <p className="mt-2 text-sm text-gray-600">
                        {diagnosis.description}
                      </p>
                    )}
                  </div>

                  {canManage && (
                    <button
                      type="button"
                      onClick={() => void handleDiagnosisDelete(diagnosis.id)}
                      className="inline-flex items-center gap-2 self-start rounded-lg px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50"
                    >
                      <Trash2 size={15} />
                      Delete
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="mb-4">
            <h2 className="font-semibold text-gray-900">Medical Attachments</h2>
            <p className="mt-1 text-sm text-gray-500">
              Reports, scans, and other files associated with this record.
            </p>
          </div>

          {canManage && (
            <form
              onSubmit={handleAttachmentUpload}
              className="mb-5 space-y-3 rounded-xl bg-emerald-50/60 p-4"
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-sm font-medium text-gray-700">
                  Attachment Type
                  <select
                    value={attachmentType}
                    onChange={(event) => setAttachmentType(event.target.value)}
                    className="mt-1 w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm"
                  >
                    <option value="LAB_REPORT">Lab Report</option>
                    <option value="SCAN">Scan</option>
                    <option value="PRESCRIPTION">Prescription</option>
                    <option value="OTHER">Other</option>
                  </select>
                </label>

                <label className="text-sm font-medium text-gray-700">
                  Description
                  <input
                    value={attachmentDescription}
                    onChange={(event) =>
                      setAttachmentDescription(event.target.value)
                    }
                    placeholder="File description"
                    className="mt-1 w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm"
                  />
                </label>
              </div>

              <input
                id="medical-attachment-file"
                type="file"
                required
                onChange={(event) =>
                  setAttachmentFile(event.target.files?.[0] ?? null)
                }
                className="block w-full text-sm text-gray-600 file:mr-3 file:rounded-lg file:border-0 file:bg-white file:px-4 file:py-2 file:font-semibold file:text-emerald-800"
              />

              <button
                type="submit"
                disabled={saving || !attachmentFile}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
              >
                <Upload size={16} />
                {saving ? "Uploading..." : "Upload Attachment"}
              </button>
            </form>
          )}

          {record.attachments.length === 0 ? (
            <p className="py-5 text-sm text-gray-500">
              No attachments uploaded.
            </p>
          ) : (
            <div className="space-y-3">
              {record.attachments.map((attachment) => (
                <div
                  key={attachment.id}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-gray-100 p-4 sm:flex-row sm:items-center"
                >
                  <div className="flex items-start gap-3">
                    <div className="rounded-lg bg-emerald-50 p-2 text-emerald-700">
                      <FileText size={20} />
                    </div>
                    <div>
                      <a
                        href={attachment.file}
                        target="_blank"
                        rel="noreferrer"
                        className="font-semibold text-emerald-800 hover:underline"
                      >
                        {attachment.description || "View attachment"}
                      </a>
                      <p className="mt-1 text-xs text-gray-500">
                        {attachment.attachment_type.replace("_", " ")} ·{" "}
                        {new Date(attachment.uploaded_at).toLocaleDateString()}
                      </p>
                      <p className="mt-1 text-xs text-gray-400">
                        Uploaded by {attachment.uploaded_by_email}
                      </p>
                    </div>
                  </div>

                  {canManage && (
                    <button
                      type="button"
                      onClick={() =>
                        void handleAttachmentDelete(attachment.id)
                      }
                      className="inline-flex items-center gap-2 self-start rounded-lg px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50"
                    >
                      <Trash2 size={15} />
                      Delete
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        <div className="flex items-center gap-2 text-xs text-gray-400">
          <CalendarDays size={14} />
          Last updated: {new Date(record.updated_at).toLocaleString()}
        </div>
      </div>
    </DashboardLayout>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 border-b border-gray-50 py-2.5 text-sm last:border-0">
      <span className="text-gray-500">{label}</span>
      <span className="text-right font-medium text-gray-800">{value}</span>
    </div>
  );
}

function InfoBlock({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-gray-500">
        {label}
      </p>
      <p className="whitespace-pre-wrap text-sm leading-6 text-gray-700">
        {value || "Not recorded"}
      </p>
    </div>
  );
}

export default MedicalRecordDetailPage;
