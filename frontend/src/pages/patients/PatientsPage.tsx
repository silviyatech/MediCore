
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Users,
  UserPlus,
  Eye,
  Pencil,
  Trash2,
  RefreshCw,
  Filter,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import DashboardLayout from "../../components/layout/DashboardLayout";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import SearchInput from "../../components/ui/SearchInput";
import DataTable from "../../components/ui/DataTable";
import StatusBadge from "../../components/ui/StatusBadge";
import LoadingSpinner from "../../components/ui/LoadingSpinner";
import ErrorState from "../../components/ui/ErrorState";

import PatientRegistrationModal from "./PatientRegistrationModal";

import {
  getFilteredPatients,
  deactivatePatient,
  type PatientFilters,
} from "../../services/patientService";

import type { Patient } from "../../types/patient";

function PatientsPage() {
  const navigate = useNavigate();

  const [patients, setPatients] = useState<Patient[]>([]);
  const [search, setSearch] = useState("");
  const [gender, setGender] = useState("");
  const [bloodGroup, setBloodGroup] = useState("");
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showRegistration, setShowRegistration] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [deactivatingId, setDeactivatingId] = useState<number | null>(null);

  const loadPatients = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const filters: PatientFilters = {
        page,
        ...(search.trim() && { search: search.trim() }),
        ...(gender && { gender }),
        ...(bloodGroup && { blood_group: bloodGroup }),
      };

      const response = await getFilteredPatients(filters);

      setPatients(response.results);
      setTotalCount(response.count);
    } catch (err) {
      console.error("Patient loading failed:", err);
      setError("Unable to load patient records. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [page, search, gender, bloodGroup]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadPatients();
    }, 350);

    return () => clearTimeout(timer);
  }, [loadPatients]);

  const handleRegistrationSuccess = () => {
    setShowRegistration(false);
    setSuccessMessage("Patient registered successfully!");

    setSearch("");
    setGender("");
    setBloodGroup("");
    setPage(1);

    if (!search && !gender && !bloodGroup && page === 1) {
      void loadPatients();
    }
  };

  const handleDeactivate = async (patient: Patient) => {
    if (
      !window.confirm(
        `Deactivate ${patient.full_name}? This patient will be removed from the active patient list.`
      )
    ) {
      return;
    }

    try {
      setDeactivatingId(patient.id);
      setError("");

      await deactivatePatient(patient.id);

      setSuccessMessage(
        `${patient.full_name} has been deactivated successfully.`
      );

      await loadPatients();
    } catch (err) {
      console.error("Patient deactivation failed:", err);
      setError("Unable to deactivate patient. Please try again.");
    } finally {
      setDeactivatingId(null);
    }
  };

  const totalPages = Math.max(1, Math.ceil(totalCount / 20));

  const columns = [
    {
      key: "patient_number",
      header: "Patient ID",
      render: (patient: Patient) => (
        <span className="font-semibold text-[#164B36]">
          {patient.patient_number}
        </span>
      ),
    },
    {
      key: "full_name",
      header: "Patient Name",
      render: (patient: Patient) => (
        <div>
          <p className="font-semibold text-[#26352D]">
            {patient.full_name}
          </p>
          <p className="text-xs text-[#718078]">
            {patient.email || "No email"}
          </p>
        </div>
      ),
    },
    {
      key: "phone",
      header: "Phone",
    },
    {
      key: "gender",
      header: "Gender",
      render: (patient: Patient) => (
        <span>{patient.gender.replaceAll("_", " ")}</span>
      ),
    },
    {
      key: "blood_group",
      header: "Blood Group",
      render: (patient: Patient) => (
        <span className="font-semibold text-[#267653]">
          {patient.blood_group}
        </span>
      ),
    },
    {
      key: "is_active",
      header: "Status",
      render: (patient: Patient) => (
        <StatusBadge
          variant={patient.is_active ? "success" : "danger"}
          dot
        >
          {patient.is_active ? "Active" : "Inactive"}
        </StatusBadge>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      render: (patient: Patient) => (
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            title="View patient"
            onClick={() => navigate(`/patients/${patient.id}`)}
            className="rounded-lg p-2 text-[#267653] hover:bg-[#F1F7F1]"
          >
            <Eye size={16} />
          </button>

          <button
            type="button"
            title="Edit patient"
            onClick={() => navigate(`/patients/${patient.id}/edit`)}
            className="rounded-lg p-2 text-[#267653] hover:bg-[#F1F7F1]"
          >
            <Pencil size={16} />
          </button>

          {patient.is_active && (
            <button
              type="button"
              title="Deactivate patient"
              disabled={deactivatingId === patient.id}
              onClick={() => void handleDeactivate(patient)}
              className="rounded-lg p-2 text-red-600 hover:bg-red-50 disabled:opacity-50"
            >
              {deactivatingId === patient.id ? (
                <RefreshCw size={16} className="animate-spin" />
              ) : (
                <Trash2 size={16} />
              )}
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Users className="text-[#267653]" size={25} />
              <h1 className="text-2xl font-bold text-[#164B36]">
                Patient Management
              </h1>
            </div>

            <p className="mt-1 text-sm text-[#718078]">
              Manage hospital patient records and information.
            </p>
          </div>

          <Button
            leftIcon={<UserPlus size={17} />}
            onClick={() => {
              setSuccessMessage("");
              setShowRegistration(true);
            }}
          >
            Register Patient
          </Button>
        </div>

        {successMessage && (
          <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-700">
            {successMessage}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Card padding="md">
            <p className="text-sm text-[#718078]">
              Total matching patients
            </p>
            <p className="mt-2 text-3xl font-bold text-[#164B36]">
              {totalCount}
            </p>
          </Card>

          <Card padding="md">
            <p className="text-sm text-[#718078]">Current page</p>
            <p className="mt-2 text-3xl font-bold text-[#267653]">
              {page} / {totalPages}
            </p>
          </Card>
        </div>

        <Card
          title="Patient Records"
          subtitle="Search and manage registered patients"
          headerAction={
            <Button
              variant="outline"
              size="sm"
              leftIcon={<RefreshCw size={15} />}
              onClick={() => void loadPatients()}
            >
              Refresh
            </Button>
          }
        >
          <div className="mb-5 mt-4 flex flex-col gap-3 lg:flex-row">
            <SearchInput
              value={search}
              onChange={(value) => {
                setSearch(value);
                setPage(1);
              }}
              placeholder="Search name, ID, phone or email..."
              className="max-w-none flex-1"
            />

            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative">
                <Filter
                  size={16}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#718078]"
                />

                <select
                  value={gender}
                  onChange={(event) => {
                    setGender(event.target.value);
                    setPage(1);
                  }}
                  className="w-full rounded-lg border border-[#E3EBE4] bg-white py-2.5 pl-9 pr-8 text-sm text-[#26352D] outline-none focus:border-[#267653] sm:w-40"
                >
                  <option value="">All Genders</option>
                  <option value="MALE">Male</option>
                  <option value="FEMALE">Female</option>
                  <option value="OTHER">Other</option>
                  <option value="PREFER_NOT_TO_SAY">
                    Prefer not to say
                  </option>
                </select>
              </div>

              <select
                value={bloodGroup}
                onChange={(event) => {
                  setBloodGroup(event.target.value);
                  setPage(1);
                }}
                className="w-full rounded-lg border border-[#E3EBE4] bg-white px-3 py-2.5 text-sm text-[#26352D] outline-none focus:border-[#267653] sm:w-36"
              >
                <option value="">All Blood Groups</option>
                {[
                  "A+", "A-", "B+", "B-", "AB+", "AB-",
                  "O+", "O-", "UNKNOWN",
                ].map((group) => (
                  <option key={group} value={group}>
                    {group}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {loading ? (
            <LoadingSpinner message="Loading patient records..." />
          ) : error ? (
            <ErrorState
              title="Patient records unavailable"
              message={error}
              onRetry={() => void loadPatients()}
            />
          ) : (
            <>
              <DataTable
                columns={columns}
                data={patients}
                keyField="id"
                emptyMessage="No patients match your search."
              />

              <div className="mt-5 flex flex-col gap-3 border-t border-[#E3EBE4] pt-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-[#718078]">
                  Showing{" "}
                  {totalCount === 0 ? 0 : (page - 1) * 20 + 1}
                  {" – "}
                  {Math.min(page * 20, totalCount)}
                  {" of "}
                  {totalCount} patients
                </p>

                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page <= 1}
                    leftIcon={<ChevronLeft size={16} />}
                    onClick={() => setPage((current) => current - 1)}
                  >
                    Previous
                  </Button>

                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page >= totalPages}
                    rightIcon={<ChevronRight size={16} />}
                    onClick={() => setPage((current) => current + 1)}
                  >
                    Next
                  </Button>
                </div>
              </div>
            </>
          )}
        </Card>
      </div>

      {showRegistration && (
        <PatientRegistrationModal
          onClose={() => setShowRegistration(false)}
          onSuccess={handleRegistrationSuccess}
        />
      )}
    </DashboardLayout>
  );
}

export default PatientsPage;
