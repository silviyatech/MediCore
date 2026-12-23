
import { useState, type FormEvent } from "react";
import { X, UserPlus } from "lucide-react";

import Button from "../../components/ui/Button";
import Input from "../../components/ui/Input";

import { createPatient } from "../../services/patientService";
import type { PatientCreateData } from "../../types/patient";

interface PatientRegistrationModalProps {
  onClose: () => void;
  onSuccess: () => void;
}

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

function PatientRegistrationModal({
  onClose,
  onSuccess,
}: PatientRegistrationModalProps) {
  const [form, setForm] = useState<PatientCreateData>(initialForm);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const handleChange = (
    field: keyof PatientCreateData,
    value: string
  ) => {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    if (!form.first_name.trim() || !form.last_name.trim()) {
      setError("First name and last name are required.");
      return;
    }

    if (form.phone.trim().length < 7) {
      setError("Please enter a valid phone number.");
      return;
    }

    if (
      form.date_of_birth &&
      form.date_of_birth > new Date().toISOString().split("T")[0]
    ) {
      setError("Date of birth cannot be in the future.");
      return;
    }

    try {
      setSaving(true);

      await createPatient({
        ...form,
        first_name: form.first_name.trim(),
        last_name: form.last_name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim(),
        occupation: form.occupation.trim(),
        date_of_birth: form.date_of_birth || null,
      });

      onSuccess();
    } catch (err: unknown) {
      const responseData = (
        err as {
          response?: {
            data?: Record<string, unknown>;
          };
        }
      )?.response?.data;

      if (responseData) {
        const firstError = Object.values(responseData)[0];

        setError(
          Array.isArray(firstError)
            ? String(firstError[0])
            : String(firstError)
        );
      } else {
        setError("Unable to register patient. Please try again.");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#E3EBE4] bg-white px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-[#DCEBDD] p-2.5 text-[#164B36]">
              <UserPlus size={22} />
            </div>

            <div>
              <h2 className="text-xl font-bold text-[#164B36]">
                Register New Patient
              </h2>
              <p className="text-sm text-[#718078]">
                Enter the patient's personal information.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-lg p-2 text-[#718078] hover:bg-[#F1F7F1]"
            aria-label="Close registration form"
          >
            <X size={21} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 p-6">
          <div>
            <h3 className="mb-4 font-semibold text-[#164B36]">
              Personal Details
            </h3>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="First Name *"
                value={form.first_name}
                onChange={(event) =>
                  handleChange("first_name", event.target.value)
                }
                placeholder="Enter first name"
                required
              />

              <Input
                label="Last Name *"
                value={form.last_name}
                onChange={(event) =>
                  handleChange("last_name", event.target.value)
                }
                placeholder="Enter last name"
                required
              />

              <div>
                <label className="mb-1.5 block text-sm font-medium text-[#26352D]">
                  Date of Birth
                </label>
                <input
                  type="date"
                  value={form.date_of_birth ?? ""}
                  max={new Date().toISOString().split("T")[0]}
                  onChange={(event) =>
                    handleChange("date_of_birth", event.target.value)
                  }
                  className="w-full rounded-lg border border-[#E3EBE4] px-3 py-2.5 text-sm outline-none focus:border-[#267653]"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-[#26352D]">
                  Gender *
                </label>
                <select
                  value={form.gender}
                  onChange={(event) =>
                    handleChange("gender", event.target.value)
                  }
                  required
                  className="w-full rounded-lg border border-[#E3EBE4] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#267653]"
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
                <label className="mb-1.5 block text-sm font-medium text-[#26352D]">
                  Blood Group
                </label>
                <select
                  value={form.blood_group}
                  onChange={(event) =>
                    handleChange("blood_group", event.target.value)
                  }
                  className="w-full rounded-lg border border-[#E3EBE4] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#267653]"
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
                <label className="mb-1.5 block text-sm font-medium text-[#26352D]">
                  Marital Status
                </label>
                <select
                  value={form.marital_status}
                  onChange={(event) =>
                    handleChange("marital_status", event.target.value)
                  }
                  className="w-full rounded-lg border border-[#E3EBE4] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#267653]"
                >
                  <option value="">Not specified</option>
                  <option value="SINGLE">Single</option>
                  <option value="MARRIED">Married</option>
                  <option value="DIVORCED">Divorced</option>
                  <option value="WIDOWED">Widowed</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>
            </div>
          </div>

          <div>
            <h3 className="mb-4 font-semibold text-[#164B36]">
              Contact Information
            </h3>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label="Phone Number *"
                type="tel"
                value={form.phone}
                onChange={(event) =>
                  handleChange("phone", event.target.value)
                }
                placeholder="Enter phone number"
                required
              />

              <Input
                label="Email Address"
                type="email"
                value={form.email}
                onChange={(event) =>
                  handleChange("email", event.target.value)
                }
                placeholder="Enter email address"
              />
            </div>
          </div>

          <div>
            <h3 className="mb-4 font-semibold text-[#164B36]">
              Additional Information
            </h3>

            <Input
              label="Occupation"
              value={form.occupation}
              onChange={(event) =>
                handleChange("occupation", event.target.value)
              }
              placeholder="Enter occupation"
            />
          </div>

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="flex flex-col-reverse justify-end gap-3 border-t border-[#E3EBE4] pt-5 sm:flex-row">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </Button>

            <Button
              type="submit"
              loading={saving}
              leftIcon={<UserPlus size={16} />}
            >
              Register Patient
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default PatientRegistrationModal;