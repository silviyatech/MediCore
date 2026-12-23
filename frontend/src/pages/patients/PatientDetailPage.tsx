
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  User,
  Phone,
  Mail,
  CalendarDays,
  Heart,
  Briefcase,
  Droplets,
  Users,
  RefreshCw,
  UserRound,
} from "lucide-react";

import DashboardLayout from "../../components/layout/DashboardLayout";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import StatusBadge from "../../components/ui/StatusBadge";
import LoadingSpinner from "../../components/ui/LoadingSpinner";
import ErrorState from "../../components/ui/ErrorState";

import PatientRelatedRecords from "./PatientRelatedRecords";

import {
  getPatientById,
  deactivatePatient,
} from "../../services/patientService";

import type { Patient } from "../../types/patient";

function PatientDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [patient, setPatient] = useState<Patient | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deactivating, setDeactivating] = useState(false);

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
    } catch (err) {
      console.error("Failed to load patient:", err);
      setError("Unable to load patient details. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadPatient();
  }, [id]);

  const handleDeactivate = async () => {
    if (!patient || !patient.is_active) return;

    const confirmed = window.confirm(
      `Deactivate ${patient.full_name}? This patient will no longer appear in the active patient list.`
    );

    if (!confirmed) return;

    try {
      setDeactivating(true);
      await deactivatePatient(patient.id);
      await loadPatient();
    } catch (err) {
      console.error("Patient deactivation failed:", err);
      window.alert("Unable to deactivate patient. Please try again.");
    } finally {
      setDeactivating(false);
    }
  };

  const formatDate = (date: string | null) => {
    if (!date) return "Not provided";

    return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  };

  const DetailItem = ({
    icon: Icon,
    label,
    value,
  }: {
    icon: React.ElementType;
    label: string;
    value: string | number | null | undefined;
  }) => (
    <div className="flex items-start gap-3 py-3">
      <div className="rounded-lg bg-green-50 p-2 text-green-700">
        <Icon size={18} />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-medium text-gray-500">{label}</p>
        <p className="mt-1 break-words text-sm font-semibold text-gray-800">
          {value || "Not provided"}
        </p>
      </div>
    </div>
  );

  if (loading) {
    return (
      <DashboardLayout>
        <LoadingSpinner message="Loading patient details..." fullScreen />
      </DashboardLayout>
    );
  }

  if (error || !patient) {
    return (
      <DashboardLayout>
        <ErrorState
          title="Patient details unavailable"
          message={error || "Patient record could not be found."}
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

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <button
              type="button"
              onClick={() => navigate("/patients")}
              className="mb-3 flex items-center gap-2 text-sm font-medium text-green-700 hover:text-green-900"
            >
              <ArrowLeft size={17} />
              Back to Patients
            </button>

            <h1 className="text-2xl font-bold text-gray-800">
              Patient Details
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              Complete patient information and records
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={() => navigate(`/patients/${id}/edit`)}
              leftIcon={<UserRound size={16} />}
            >
              Edit Patient
            </Button>

            <Button
              variant="outline"
              onClick={() => void loadPatient()}
              leftIcon={<RefreshCw size={16} />}
            >
              Refresh
            </Button>

            {patient.is_active && (
              <Button
                variant="danger"
                loading={deactivating}
                onClick={handleDeactivate}
              >
                Deactivate Patient
              </Button>
            )}
          </div>
        </div>

        <Card>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="rounded-full bg-green-100 p-4 text-green-800">
                <User size={30} />
              </div>

              <div>
                <h2 className="text-xl font-bold text-gray-800">
                  {patient.full_name}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Patient ID: {patient.patient_number}
                </p>
              </div>
            </div>

            <StatusBadge
              variant={patient.is_active ? "success" : "danger"}
              dot
            >
              {patient.is_active ? "Active" : "Inactive"}
            </StatusBadge>
          </div>
        </Card>

        <Card title="Personal Information">
          <div className="grid grid-cols-1 gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
            <DetailItem icon={User} label="First Name" value={patient.first_name} />
            <DetailItem icon={User} label="Last Name" value={patient.last_name} />
            <DetailItem
              icon={CalendarDays}
              label="Date of Birth"
              value={formatDate(patient.date_of_birth)}
            />
            <DetailItem icon={Users} label="Gender" value={patient.gender} />
            <DetailItem
              icon={Droplets}
              label="Blood Group"
              value={patient.blood_group}
            />
            <DetailItem
              icon={Heart}
              label="Marital Status"
              value={patient.marital_status}
            />
            <DetailItem
              icon={Briefcase}
              label="Occupation"
              value={patient.occupation}
            />
          </div>
        </Card>

        <Card title="Contact Information">
          <div className="grid grid-cols-1 gap-x-8 sm:grid-cols-2">
            <DetailItem icon={Phone} label="Phone Number" value={patient.phone} />
            <DetailItem icon={Mail} label="Email Address" value={patient.email} />
          </div>
        </Card>

        <PatientRelatedRecords
          patientId={patient.id}
          addresses={patient.addresses ?? []}
          contacts={patient.emergency_contacts ?? []}
          onChanged={() => void loadPatient()}
        />

        <p className="text-xs text-gray-400">
          Patient record created:{" "}
          {formatDate(patient.created_at.split("T")[0])}
        </p>
      </div>
    </DashboardLayout>
  );
}

export default PatientDetailPage;
