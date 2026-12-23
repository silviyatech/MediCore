
import { useEffect, useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Save, UserRound } from "lucide-react";

import DashboardLayout from "../../components/layout/DashboardLayout";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import LoadingSpinner from "../../components/ui/LoadingSpinner";
import ErrorState from "../../components/ui/ErrorState";

import {
  getPatientById,
  updatePatient,
} from "../../services/patientService";

import type {
  Patient,
  PatientCreateData,
} from "../../types/patient";

const initialForm: PatientCreateData = {
  first_name: "",
  last_name: "",
  date_of_birth: null,
  gender: "MALE",
  blood_group: "UNKNOWN",
  phone: "",
  email: "",
  marital_status: "",
  occupation: "",
};

function PatientEditPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [patient, setPatient] = useState<Patient | null>(null);
  const [form, setForm] = useState<PatientCreateData>(initialForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadPatient = async () => {
    if (!id || !Number.isInteger(Number(id)) || Number(id) <= 0) {
      setError("Invalid patient ID.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const data = await getPatientById(Number(id));

      setPatient(data);
      setForm({
        first_name: data.first_name,
        last_name: data.last_name,
        date_of_birth: data.date_of_birth,
        gender: data.gender,
        blood_group: data.blood_group,
        phone: data.phone,
        email: data.email,
        marital_status: data.marital_status,
        occupation: data.occupation,
      });
    } catch (err) {
      console.error("Patient loading failed:", err);
      setError("Unable to load patient information.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadPatient();
  }, [id]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!id) return;

    if (!form.first_name.trim() || !form.last_name.trim()) {
      setError("First name and last name are required.");
      return;
    }

    if (form.phone.trim().length < 7) {
      setError("Please enter a valid phone number.");
      return;
    }

    if (form.date_of_birth) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const dob = new Date(`${form.date_of_birth}T00:00:00`);

      if (dob > today) {
        setError("Date of birth cannot be in the future.");
        return;
      }
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      await updatePatient(Number(id), {
        ...form,
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        occupation: form.occupation.trim(),
      });

      setSuccess("Patient information updated successfully.");

      navigate(`/patients/${id}`);
    } catch (err) {
      console.error("Patient update failed:", err);

      const apiError = err as {
        response?: {
          data?: Record<string, unknown>;
        };
      };

      const responseData = apiError.response?.data;

      if (responseData) {
        const firstError = Object.values(responseData)[0];

        setError(
          Array.isArray(firstError)
            ? String(firstError[0])
            : String(firstError)
        );
      } else {
        setError("Unable to update patient. Please try again.");
      }
    } finally {
      setSaving(false);
    }
  };

  const updateField = (
    field: keyof PatientCreateData,
    value: string | null
  ) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  if (loading) {
    return (
      <DashboardLayout>
        <LoadingSpinner message="Loading patient information..." fullScreen />
      </DashboardLayout>
    );
  }

  if (error && !patient) {
    return (
      <DashboardLayout>
        <ErrorState
          title="Unable to load patient"
          message={error}
          onRetry={loadPatient}
        />
        <Button
          variant="outline"
          className="mt-4"
          onClick={() => navigate("/patients")}
          leftIcon={<ArrowLeft size={16} />}
        >
          Back to Patients
        </Button>
      </DashboardLayout>
    );
  }

  if (!patient) return null;

  const today = new Date();
  const maxDate = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
  ].join("-");

  return (
    <DashboardLayout>
      <div className="mx-auto max-w-5xl space-y-6">
        <div>
          <button
            type="button"
            onClick={() => navigate(`/patients/${id}`)}
            className="mb-3 flex items-center gap-2 text-sm font-medium text-green-700 hover:text-green-900"
          >
            <ArrowLeft size={17} />
            Back to Patient Details
          </button>

          <h1 className="text-2xl font-bold text-gray-800">
            Edit Patient Information
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Update the patient's personal and contact information.
          </p>
        </div>

        <Card>
          <div className="flex items-center gap-3">
            <div className="rounded-full bg-green-100 p-3 text-green-800">
              <UserRound size={25} />
            </div>

            <div>
              <h2 className="font-semibold text-gray-800">
                {patient.full_name}
              </h2>
              <p className="text-sm text-gray-500">
                Patient ID: {patient.patient_number}
              </p>
            </div>
          </div>
        </Card>

        <form onSubmit={handleSubmit} className="space-y-6">
          <Card title="Personal Information">
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  First Name *
                </label>
                <input
                  type="text"
                  required
                  value={form.first_name}
                  onChange={(e) => updateField("first_name", e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Last Name *
                </label>
                <input
                  type="text"
                  required
                  value={form.last_name}
                  onChange={(e) => updateField("last_name", e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Date of Birth
                </label>
                <input
                  type="date"
                  max={maxDate}
                  value={form.date_of_birth || ""}
                  onChange={(e) =>
                    updateField("date_of_birth", e.target.value || null)
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 outline-none focus:border-green-600"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Gender *
                </label>
                <select
                  required
                  value={form.gender}
                  onChange={(e) =>
                    updateField("gender", e.target.value)
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 outline-none focus:border-green-600"
                >
                  <option value="MALE">Male</option>
                  <option value="FEMALE">Female</option>
                  <option value="OTHER">Other</option>
                  <option value="PREFER_NOT_TO_SAY">
                    Prefer not to say
                  </option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Blood Group
                </label>
                <select
                  value={form.blood_group}
                  onChange={(e) =>
                    updateField("blood_group", e.target.value)
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 outline-none focus:border-green-600"
                >
                  {[
                    "UNKNOWN",
                    "A+",
                    "A-",
                    "B+",
                    "B-",
                    "AB+",
                    "AB-",
                    "O+",
                    "O-",
                  ].map((group) => (
                    <option key={group} value={group}>
                      {group}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Marital Status
                </label>
                <select
                  value={form.marital_status}
                  onChange={(e) =>
                    updateField("marital_status", e.target.value)
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 outline-none focus:border-green-600"
                >
                  <option value="">Not specified</option>
                  <option value="SINGLE">Single</option>
                  <option value="MARRIED">Married</option>
                  <option value="DIVORCED">Divorced</option>
                  <option value="WIDOWED">Widowed</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Occupation
                </label>
                <input
                  type="text"
                  value={form.occupation}
                  onChange={(e) =>
                    updateField("occupation", e.target.value)
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 outline-none focus:border-green-600"
                />
              </div>
            </div>
          </Card>

          <Card title="Contact Information">
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  required
                  value={form.phone}
                  onChange={(e) => updateField("phone", e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 outline-none focus:border-green-600"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Email Address
                </label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => updateField("email", e.target.value)}
                  className="w-full rounded-lg border border-gray-300 px-3 py-2.5 outline-none focus:border-green-600"
                />
              </div>
            </div>
          </Card>

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {success && (
            <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
              {success}
            </div>
          )}

          <div className="flex flex-wrap justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate(`/patients/${id}`)}
            >
              Cancel
            </Button>

            <Button
              type="submit"
              loading={saving}
              leftIcon={<Save size={16} />}
            >
              Save Changes
            </Button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
}

export default PatientEditPage;
