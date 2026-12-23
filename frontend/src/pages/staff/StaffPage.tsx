
import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent, ElementType } from "react";

import {
  Users,
  Building2,
  Stethoscope,
  CalendarDays,
  ClipboardList,
  Plus,
  Search,
  Pencil,
  Trash2,
  Check,
  X,
  RefreshCw,
} from "lucide-react";

import DashboardLayout from "../../components/layout/DashboardLayout";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import StatusBadge from "../../components/ui/StatusBadge";
import LoadingSpinner from "../../components/ui/LoadingSpinner";

import {
  getStaff,
  createStaff,
  updateStaff,
  getDepartments,
  createDepartment,
  updateDepartment,
  getDoctors,
  createDoctorProfile,
  updateDoctorProfile,
  getSchedules,
  createSchedule,
  updateSchedule,
  deleteSchedule,
  getLeaves,
  createLeave,
  reviewLeave,
} from "../../services/staffService";

import type {
  Staff,
  Department,
  DoctorProfile,
  StaffSchedule,
  StaffLeave,
} from "../../types/staff";

type Tab =
  | "staff"
  | "departments"
  | "doctors"
  | "schedules"
  | "leaves";

const weekdays = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

const employmentTypes = [
  "FULL_TIME",
  "PART_TIME",
  "CONTRACT",
  "TEMPORARY",
];

const employmentStatuses = [
  "ACTIVE",
  "ON_LEAVE",
  "INACTIVE",
  "TERMINATED",
];

const leaveTypes = [
  "CASUAL",
  "SICK",
  "ANNUAL",
  "MATERNITY",
  "EMERGENCY",
  "UNPAID",
];

const inputClass =
  "w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100";

const labelClass = "mb-1 block text-sm font-medium text-gray-700";

function StaffPage() {
  const [activeTab, setActiveTab] = useState<Tab>("staff");

  const [staff, setStaff] = useState<Staff[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [doctors, setDoctors] = useState<DoctorProfile[]>([]);
  const [schedules, setSchedules] = useState<StaffSchedule[]>([]);
  const [leaves, setLeaves] = useState<StaffLeave[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");

  const [editing, setEditing] = useState<
    Staff | Department | DoctorProfile | StaffSchedule | null
  >(null);

  const [showForm, setShowForm] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [
        staffData,
        departmentData,
        doctorData,
        scheduleData,
        leaveData,
      ] = await Promise.all([
        getStaff(),
        getDepartments(),
        getDoctors(),
        getSchedules(),
        getLeaves(),
      ]);

      setStaff(staffData);
      setDepartments(departmentData);
      setDoctors(doctorData);
      setSchedules(scheduleData);
      setLeaves(leaveData);
    } catch (err: unknown) {
      const errorData = err as {
        response?: { data?: { detail?: string } };
      };

      setError(
        errorData.response?.data?.detail ||
          "Unable to load staff management information."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filteredStaff = useMemo(() => {
    const query = search.toLowerCase();

    return staff.filter((item) =>
      [
        item.employee_id,
        item.full_name,
        item.email,
        item.designation,
        item.department_name,
      ]
        .join(" ")
        .toLowerCase()
        .includes(query)
    );
  }, [staff, search]);

  const filteredDepartments = departments.filter((item) =>
    `${item.name} ${item.code}`.toLowerCase().includes(search.toLowerCase())
  );

  const filteredDoctors = doctors.filter((item) =>
    `${item.specialization} ${item.license_number} ${
      staff.find((s) => s.id === item.staff)?.full_name || ""
    }`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const filteredSchedules = schedules.filter((item) =>
    `${item.staff_name} ${weekdays[item.weekday]}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const filteredLeaves = leaves.filter((item) =>
    `${item.staff_name} ${item.leave_type} ${item.status}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const closeForm = () => {
    setShowForm(false);
    setEditing(null);
  };

  const notifySuccess = (message: string) => {
    setSuccess(message);
    window.setTimeout(() => setSuccess(""), 3500);
  };

  const handleFormSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    const form = new FormData(event.currentTarget);

    const value = (name: string) => String(form.get(name) || "");
    const number = (name: string) => Number(value(name));
    const checked = (name: string) => form.get(name) === "on";

    try {
      setSaving(true);
      setError("");

      if (activeTab === "staff") {
        const data = {
          user: number("user"),
          department: number("department"),
          first_name: value("first_name"),
          last_name: value("last_name"),
          email: value("email"),
          phone: value("phone"),
          designation: value("designation"),
          employment_type: value("employment_type"),
          employment_status: value("employment_status"),
          date_of_joining: value("date_of_joining"),
          date_of_birth: value("date_of_birth") || null,
          address: value("address"),
        };

        if (editing && "employee_id" in editing) {
          await updateStaff(editing.id, data);
        } else {
          await createStaff(data);
        }

        notifySuccess("Staff information saved successfully.");
      }

      if (activeTab === "departments") {
        const data = {
          name: value("name"),
          code: value("code"),
          description: value("description"),
          is_active: checked("is_active"),
        };

        if (editing && "code" in editing) {
          await updateDepartment(editing.id, data);
        } else {
          await createDepartment(data);
        }

        notifySuccess("Department saved successfully.");
      }

      if (activeTab === "doctors") {
        const data = {
          staff: number("staff"),
          specialization: value("specialization"),
          qualifications: value("qualifications"),
          license_number: value("license_number"),
          experience_years: number("experience_years"),
          consultation_fee: value("consultation_fee"),
          bio: value("bio"),
          is_available_for_appointments: checked("is_available"),
        };

        if (editing && "license_number" in editing) {
          await updateDoctorProfile(editing.id, data);
        } else {
          await createDoctorProfile(data);
        }

        notifySuccess("Doctor profile saved successfully.");
      }

      if (activeTab === "schedules") {
        const data = {
          staff: number("staff"),
          weekday: number("weekday"),
          start_time: value("start_time"),
          end_time: value("end_time"),
          slot_duration_minutes: number("slot_duration_minutes"),
          is_available: checked("is_available"),
        };

        if (editing && "weekday" in editing) {
          await updateSchedule(editing.id, data);
        } else {
          await createSchedule(data);
        }

        notifySuccess("Staff schedule saved successfully.");
      }

      if (activeTab === "leaves") {
        const data = {
          staff: number("staff"),
          leave_type: value("leave_type"),
          start_date: value("start_date"),
          end_date: value("end_date"),
          reason: value("reason"),
        };

        await createLeave(data);
        notifySuccess("Leave request submitted successfully.");
      }

      closeForm();
      await loadData();
    } catch (err: unknown) {
      const errorData = err as {
        response?: {
          data?: Record<string, unknown> | string;
        };
      };

      const data = errorData.response?.data;

      const message =
        typeof data === "string"
          ? data
          : data
            ? Object.entries(data)
                .map(([key, val]) => {
                  const detail = Array.isArray(val)
                    ? val.join(", ")
                    : String(val);

                  return `${key}: ${detail}`;
                })
                .join("\n")
            : "Unable to save the information.";

      setError(message);
    } finally {
      setSaving(false);
    }
  };

  const handleReview = async (
    leave: StaffLeave,
    decision: "APPROVED" | "REJECTED"
  ) => {
    const remarks = window.prompt(
      `Enter review remarks for ${decision.toLowerCase()} (optional):`
    );

    if (remarks === null) return;

    try {
      setError("");

      await reviewLeave(leave.id, decision, remarks);

      notifySuccess(`Leave request ${decision.toLowerCase()}.`);

      await loadData();
    } catch (err: unknown) {
      const errorData = err as {
        response?: { data?: { detail?: string } };
      };

      setError(
        errorData.response?.data?.detail ||
          "Unable to review leave request."
      );
    }
  };

  const handleDeleteSchedule = async (id: number) => {
    if (!window.confirm("Delete this staff schedule?")) return;

    try {
      setError("");
      await deleteSchedule(id);
      notifySuccess("Schedule deleted.");
      await loadData();
    } catch (err: unknown) {
      const errorData = err as {
        response?: { data?: { detail?: string } };
      };

      setError(
        errorData.response?.data?.detail ||
          "Unable to delete schedule."
      );
    }
  };

  const tabs: {
    id: Tab;
    label: string;
    icon: ElementType;
  }[] = [
    { id: "staff", label: "Staff", icon: Users },
    { id: "departments", label: "Departments", icon: Building2 },
    { id: "doctors", label: "Doctors", icon: Stethoscope },
    { id: "schedules", label: "Schedules", icon: CalendarDays },
    { id: "leaves", label: "Leave Management", icon: ClipboardList },
  ];

  const startCreate = () => {
    setEditing(null);
    setShowForm(true);
    setError("");
  };

  const startEdit = (
    item: Staff | Department | DoctorProfile | StaffSchedule
  ) => {
    setEditing(item);
    setShowForm(true);
    setError("");
  };

  const title =
    tabs.find((tab) => tab.id === activeTab)?.label || "Staff";

  const staffName = (id: number) =>
    staff.find((item) => item.id === id)?.full_name || `Staff #${id}`;

  if (loading) {
    return (
      <DashboardLayout>
        <LoadingSpinner fullScreen message="Loading staff management..." />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold text-[#26352D]">
              Staff & Doctor Management
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              Manage hospital employees, departments, doctors and schedules.
            </p>
          </div>

          <Button onClick={() => void loadData()} variant="outline">
            <RefreshCw size={16} className="mr-2" />
            Refresh
          </Button>
        </div>

        {/* Notifications */}
        {success && (
          <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800">
            {success}
          </div>
        )}

        {error && (
          <div className="whitespace-pre-line rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
            <button
              onClick={() => setError("")}
              className="ml-3 font-semibold underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Statistics */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { label: "Total Staff", value: staff.length, icon: Users },
            {
              label: "Departments",
              value: departments.length,
              icon: Building2,
            },
            { label: "Doctors", value: doctors.length, icon: Stethoscope },
            {
              label: "Pending Leave",
              value: leaves.filter((l) => l.status === "PENDING").length,
              icon: ClipboardList,
            },
          ].map((stat) => {
            const Icon = stat.icon;

            return (
              <Card key={stat.label}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">{stat.label}</p>
                    <p className="mt-2 text-2xl font-bold text-[#164B36]">
                      {stat.value}
                    </p>
                  </div>

                  <div className="rounded-xl bg-[#DCEBDD] p-3 text-[#267653]">
                    <Icon size={23} />
                  </div>
                </div>
              </Card>
            );
          })}
        </div>

        {/* Tabs */}
        <div className="flex gap-2 overflow-x-auto border-b border-gray-200 pb-2">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const selected = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id);
                  setShowForm(false);
                  setEditing(null);
                  setSearch("");
                  setError("");
                }}
                className={`flex shrink-0 items-center gap-2 rounded-lg px-4 py-3 text-sm font-medium transition ${
                  selected
                    ? "bg-[#164B36] text-white"
                    : "bg-white text-gray-600 hover:bg-[#F1F7F1]"
                }`}
              >
                <Icon size={17} />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Search and action */}
        <Card>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-md">
              <Search
                size={17}
                className="absolute left-3 top-3 text-gray-400"
              />
              <input
                className={`${inputClass} pl-10`}
                placeholder={`Search ${title.toLowerCase()}...`}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <Button onClick={startCreate}>
              <Plus size={17} className="mr-2" />
              Add{" "}
              {activeTab === "staff"
                ? "Staff"
                : activeTab === "leaves"
                  ? "Leave Request"
                  : activeTab === "doctors"
                    ? "Doctor Profile"
                    : activeTab === "departments"
                      ? "Department"
                      : "Schedule"}
            </Button>
          </div>
        </Card>

        {/* Create/edit form */}
        {showForm && (
          <Card
            title={
              editing
                ? `Edit ${
                    activeTab === "staff"
                      ? "Staff"
                      : activeTab === "departments"
                        ? "Department"
                        : activeTab === "doctors"
                          ? "Doctor Profile"
                          : "Schedule"
                  }`
                : `Add ${title}`
            }
          >
            <form onSubmit={handleFormSubmit} className="space-y-5">
              {/* Staff form */}
              {activeTab === "staff" && (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <Field
                    label="Existing User Account ID"
                    name="user"
                    type="number"
                    required
                    defaultValue={
                      editing && "user" in editing ? editing.user : ""
                    }
                  />

                  <SelectField
                    label="Department"
                    name="department"
                    required
                    defaultValue={
                      editing && "department" in editing
                        ? editing.department
                        : ""
                    }
                    options={departments.map((d) => ({
                      value: d.id,
                      label: `${d.name} (${d.code})`,
                    }))}
                  />

                  <Field
                    label="First Name"
                    name="first_name"
                    required
                    defaultValue={
                      editing && "first_name" in editing
                        ? editing.first_name
                        : ""
                    }
                  />

                  <Field
                    label="Last Name"
                    name="last_name"
                    required
                    defaultValue={
                      editing && "last_name" in editing
                        ? editing.last_name
                        : ""
                    }
                  />

                  <Field
                    label="Email"
                    name="email"
                    type="email"
                    required
                    defaultValue={
                      editing && "email" in editing ? editing.email : ""
                    }
                  />

                  <Field
                    label="Phone"
                    name="phone"
                    required
                    defaultValue={
                      editing && "phone" in editing ? editing.phone : ""
                    }
                  />

                  <Field
                    label="Designation"
                    name="designation"
                    required
                    defaultValue={
                      editing && "designation" in editing
                        ? editing.designation
                        : ""
                    }
                  />

                  <SelectField
                    label="Employment Type"
                    name="employment_type"
                    defaultValue={
                      editing && "employment_type" in editing
                        ? editing.employment_type
                        : "FULL_TIME"
                    }
                    options={employmentTypes.map((v) => ({
                      value: v,
                      label: v.replace("_", " "),
                    }))}
                  />

                  <SelectField
                    label="Employment Status"
                    name="employment_status"
                    defaultValue={
                      editing && "employment_status" in editing
                        ? editing.employment_status
                        : "ACTIVE"
                    }
                    options={employmentStatuses.map((v) => ({
                      value: v,
                      label: v.replace("_", " "),
                    }))}
                  />

                  <Field
                    label="Date of Joining"
                    name="date_of_joining"
                    type="date"
                    required
                    defaultValue={
                      editing && "date_of_joining" in editing
                        ? editing.date_of_joining
                        : ""
                    }
                  />

                  <Field
                    label="Date of Birth"
                    name="date_of_birth"
                    type="date"
                    defaultValue={
                      editing && "date_of_birth" in editing
                        ? editing.date_of_birth || ""
                        : ""
                    }
                  />

                  <div className="md:col-span-2">
                    <TextAreaField
                      label="Address"
                      name="address"
                      defaultValue={
                        editing && "address" in editing
                          ? editing.address
                          : ""
                      }
                    />
                  </div>
                </div>
              )}

              {/* Department form */}
              {activeTab === "departments" && (
                <div className="grid gap-4 md:grid-cols-2">
                  <Field
                    label="Department Name"
                    name="name"
                    required
                    defaultValue={
                      editing && "code" in editing ? editing.name : ""
                    }
                  />

                  <Field
                    label="Department Code"
                    name="code"
                    required
                    defaultValue={
                      editing && "code" in editing ? editing.code : ""
                    }
                  />

                  <div className="md:col-span-2">
                    <TextAreaField
                      label="Description"
                      name="description"
                      defaultValue={
                        editing && "code" in editing
                          ? editing.description
                          : ""
                      }
                    />
                  </div>

                  <CheckboxField
                    label="Department Active"
                    name="is_active"
                    defaultChecked={
                      editing && "code" in editing
                        ? editing.is_active
                        : true
                    }
                  />
                </div>
              )}

              {/* Doctor form */}
              {activeTab === "doctors" && (
                <div className="grid gap-4 md:grid-cols-2">
                  <SelectField
                    label="Staff Member"
                    name="staff"
                    required
                    defaultValue={
                      editing && "license_number" in editing
                        ? editing.staff
                        : ""
                    }
                    options={staff
                      .filter((s) => s.user)
                      .map((s) => ({
                        value: s.id,
                        label: `${s.full_name} (${s.employee_id})`,
                      }))}
                  />

                  <Field
                    label="Specialization"
                    name="specialization"
                    required
                    defaultValue={
                      editing && "license_number" in editing
                        ? editing.specialization
                        : ""
                    }
                  />

                  <Field
                    label="License Number"
                    name="license_number"
                    required
                    defaultValue={
                      editing && "license_number" in editing
                        ? editing.license_number
                        : ""
                    }
                  />

                  <Field
                    label="Experience (years)"
                    name="experience_years"
                    type="number"
                    required
                    defaultValue={
                      editing && "license_number" in editing
                        ? editing.experience_years
                        : 0
                    }
                  />

                  <Field
                    label="Consultation Fee (₹)"
                    name="consultation_fee"
                    type="number"
                    required
                    defaultValue={
                      editing && "license_number" in editing
                        ? editing.consultation_fee
                        : "0"
                    }
                  />

                  <div className="md:col-span-2">
                    <TextAreaField
                      label="Qualifications"
                      name="qualifications"
                      required
                      defaultValue={
                        editing && "license_number" in editing
                          ? editing.qualifications
                          : ""
                      }
                    />

                    <div className="mt-4">
                      <TextAreaField
                        label="Biography"
                        name="bio"
                        defaultValue={
                          editing && "license_number" in editing
                            ? editing.bio
                            : ""
                        }
                      />
                    </div>
                  </div>

                  <CheckboxField
                    label="Available for appointments"
                    name="is_available"
                    defaultChecked={
                      editing && "license_number" in editing
                        ? editing.is_available_for_appointments
                        : true
                    }
                  />
                </div>
              )}

              {/* Schedule form */}
              {activeTab === "schedules" && (
                <div className="grid gap-4 md:grid-cols-2">
                  <SelectField
                    label="Staff Member"
                    name="staff"
                    required
                    defaultValue={
                      editing && "weekday" in editing
                        ? editing.staff
                        : ""
                    }
                    options={staff.map((s) => ({
                      value: s.id,
                      label: s.full_name,
                    }))}
                  />

                  <SelectField
                    label="Weekday"
                    name="weekday"
                    required
                    defaultValue={
                      editing && "weekday" in editing
                        ? editing.weekday
                        : 0
                    }
                    options={weekdays.map((day, index) => ({
                      value: index,
                      label: day,
                    }))}
                  />

                  <Field
                    label="Start Time"
                    name="start_time"
                    type="time"
                    required
                    defaultValue={
                      editing && "weekday" in editing
                        ? itemTime(editing.start_time)
                        : "09:00"
                    }
                  />

                  <Field
                    label="End Time"
                    name="end_time"
                    type="time"
                    required
                    defaultValue={
                      editing && "weekday" in editing
                        ? itemTime(editing.end_time)
                        : "17:00"
                    }
                  />

                  <Field
                    label="Slot Duration (minutes)"
                    name="slot_duration_minutes"
                    type="number"
                    required
                    defaultValue={
                      editing && "weekday" in editing
                        ? editing.slot_duration_minutes
                        : 30
                    }
                  />

                  <CheckboxField
                    label="Schedule available"
                    name="is_available"
                    defaultChecked={
                      editing && "weekday" in editing
                        ? editing.is_available
                        : true
                    }
                  />
                </div>
              )}

              {/* Leave form */}
              {activeTab === "leaves" && (
                <div className="grid gap-4 md:grid-cols-2">
                  <SelectField
                    label="Staff Member"
                    name="staff"
                    required
                    options={staff.map((s) => ({
                      value: s.id,
                      label: s.full_name,
                    }))}
                  />

                  <SelectField
                    label="Leave Type"
                    name="leave_type"
                    required
                    options={leaveTypes.map((v) => ({
                      value: v,
                      label: v,
                    }))}
                  />

                  <Field
                    label="Start Date"
                    name="start_date"
                    type="date"
                    required
                  />

                  <Field
                    label="End Date"
                    name="end_date"
                    type="date"
                    required
                  />

                  <div className="md:col-span-2">
                    <TextAreaField
                      label="Reason"
                      name="reason"
                      required
                    />
                  </div>
                </div>
              )}

              <div className="flex flex-wrap gap-3 border-t border-gray-100 pt-4">
                <Button type="submit" loading={saving}>
                  {editing ? "Save Changes" : "Create"}
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  onClick={closeForm}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </Card>
        )}

        {/* Staff table */}
        {activeTab === "staff" && (
          <Card title={`Staff Members (${filteredStaff.length})`}>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F1F7F1] text-[#164B36]">
                  <tr>
                    <th className="p-3">Employee ID</th>
                    <th className="p-3">Name</th>
                    <th className="p-3">Department</th>
                    <th className="p-3">Designation</th>
                    <th className="p-3">Phone</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Action</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredStaff.map((item) => (
                    <tr key={item.id} className="border-b border-gray-100">
                      <td className="p-3 font-medium">
                        {item.employee_id}
                      </td>
                      <td className="p-3">{item.full_name}</td>
                      <td className="p-3">{item.department_name}</td>
                      <td className="p-3">{item.designation}</td>
                      <td className="p-3">{item.phone}</td>
                      <td className="p-3">
                        <StatusBadge
                          variant={
                            item.employment_status === "ACTIVE"
                              ? "success"
                              : item.employment_status === "ON_LEAVE"
                                ? "warning"
                                : item.employment_status === "TERMINATED"
                                  ? "danger"
                                  : "neutral"
                          }
                        >
                          {item.employment_status.replace("_", " ")}
                        </StatusBadge>
                      </td>
                      <td className="p-3">
                        <button
                          onClick={() => startEdit(item)}
                          className="rounded-lg p-2 text-[#267653] hover:bg-[#DCEBDD]"
                          title="Edit staff"
                        >
                          <Pencil size={17} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {filteredStaff.length === 0 && (
                <p className="p-8 text-center text-gray-500">
                  No staff members found.
                </p>
              )}
            </div>
          </Card>
        )}

        {/* Departments table */}
        {activeTab === "departments" && (
          <Card title={`Departments (${filteredDepartments.length})`}>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F1F7F1] text-[#164B36]">
                  <tr>
                    <th className="p-3">Name</th>
                    <th className="p-3">Code</th>
                    <th className="p-3">Description</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Action</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredDepartments.map((item) => (
                    <tr key={item.id} className="border-b border-gray-100">
                      <td className="p-3 font-medium">{item.name}</td>
                      <td className="p-3">{item.code}</td>
                      <td className="max-w-xs truncate p-3">
                        {item.description || "—"}
                      </td>
                      <td className="p-3">
                        <StatusBadge
                          variant={item.is_active ? "success" : "neutral"}
                        >
                          {item.is_active ? "ACTIVE" : "INACTIVE"}
                        </StatusBadge>
                      </td>
                      <td className="p-3">
                        <button
                          onClick={() => startEdit(item)}
                          className="rounded-lg p-2 text-[#267653] hover:bg-[#DCEBDD]"
                        >
                          <Pencil size={17} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {filteredDepartments.length === 0 && (
                <p className="p-8 text-center text-gray-500">
                  No departments found.
                </p>
              )}
            </div>
          </Card>
        )}

        {/* Doctors table */}
        {activeTab === "doctors" && (
          <Card title={`Doctor Profiles (${filteredDoctors.length})`}>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F1F7F1] text-[#164B36]">
                  <tr>
                    <th className="p-3">Doctor</th>
                    <th className="p-3">Specialization</th>
                    <th className="p-3">License</th>
                    <th className="p-3">Experience</th>
                    <th className="p-3">Consultation Fee</th>
                    <th className="p-3">Availability</th>
                    <th className="p-3">Action</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredDoctors.map((item) => (
                    <tr key={item.id} className="border-b border-gray-100">
                      <td className="p-3 font-medium">
                        {staffName(item.staff)}
                      </td>
                      <td className="p-3">{item.specialization}</td>
                      <td className="p-3">{item.license_number}</td>
                      <td className="p-3">{item.experience_years} years</td>
                      <td className="p-3">₹{item.consultation_fee}</td>
                      <td className="p-3">
                        <StatusBadge
                          variant={
                            item.is_available_for_appointments
                              ? "success"
                              : "warning"
                          }
                        >
                          {item.is_available_for_appointments
                            ? "Available"
                            : "Unavailable"}
                        </StatusBadge>
                      </td>
                      <td className="p-3">
                        <button
                          onClick={() => startEdit(item)}
                          className="rounded-lg p-2 text-[#267653] hover:bg-[#DCEBDD]"
                        >
                          <Pencil size={17} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {filteredDoctors.length === 0 && (
                <p className="p-8 text-center text-gray-500">
                  No doctor profiles found.
                </p>
              )}
            </div>
          </Card>
        )}

        {/* Schedules table */}
        {activeTab === "schedules" && (
          <Card title={`Staff Schedules (${filteredSchedules.length})`}>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F1F7F1] text-[#164B36]">
                  <tr>
                    <th className="p-3">Staff</th>
                    <th className="p-3">Day</th>
                    <th className="p-3">Start</th>
                    <th className="p-3">End</th>
                    <th className="p-3">Slot</th>
                    <th className="p-3">Availability</th>
                    <th className="p-3">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredSchedules.map((item) => (
                    <tr key={item.id} className="border-b border-gray-100">
                      <td className="p-3">{staffName(item.staff)}</td>
                      <td className="p-3">{weekdays[item.weekday]}</td>
                      <td className="p-3">{item.start_time}</td>
                      <td className="p-3">{item.end_time}</td>
                      <td className="p-3">
                        {item.slot_duration_minutes} min
                      </td>
                      <td className="p-3">
                        <StatusBadge
                          variant={item.is_available ? "success" : "warning"}
                        >
                          {item.is_available ? "Available" : "Unavailable"}
                        </StatusBadge>
                      </td>
                      <td className="p-3">
                        <button
                          onClick={() => startEdit(item)}
                          className="mr-1 rounded-lg p-2 text-[#267653] hover:bg-[#DCEBDD]"
                        >
                          <Pencil size={17} />
                        </button>

                        <button
                          onClick={() => void handleDeleteSchedule(item.id)}
                          className="rounded-lg p-2 text-red-600 hover:bg-red-50"
                        >
                          <Trash2 size={17} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {filteredSchedules.length === 0 && (
                <p className="p-8 text-center text-gray-500">
                  No schedules found.
                </p>
              )}
            </div>
          </Card>
        )}

        {/* Leave table */}
        {activeTab === "leaves" && (
          <Card title={`Leave Requests (${filteredLeaves.length})`}>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F1F7F1] text-[#164B36]">
                  <tr>
                    <th className="p-3">Staff</th>
                    <th className="p-3">Type</th>
                    <th className="p-3">Start</th>
                    <th className="p-3">End</th>
                    <th className="p-3">Reason</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Review</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredLeaves.map((item) => (
                    <tr key={item.id} className="border-b border-gray-100">
                      <td className="p-3">{staffName(item.staff)}</td>
                      <td className="p-3">{item.leave_type}</td>
                      <td className="p-3">{item.start_date}</td>
                      <td className="p-3">{item.end_date}</td>
                      <td className="max-w-xs truncate p-3">
                        {item.reason}
                      </td>
                      <td className="p-3">
                        <StatusBadge
                          variant={
                            item.status === "APPROVED"
                              ? "success"
                              : item.status === "REJECTED"
                                ? "danger"
                                : "warning"
                          }
                        >
                          {item.status}
                        </StatusBadge>
                      </td>
                      <td className="p-3">
                        {item.status === "PENDING" ? (
                          <div className="flex gap-1">
                            <button
                              onClick={() =>
                                void handleReview(item, "APPROVED")
                              }
                              title="Approve"
                              className="rounded-lg p-2 text-green-700 hover:bg-green-50"
                            >
                              <Check size={17} />
                            </button>

                            <button
                              onClick={() =>
                                void handleReview(item, "REJECTED")
                              }
                              title="Reject"
                              className="rounded-lg p-2 text-red-600 hover:bg-red-50"
                            >
                              <X size={17} />
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-gray-400">
                            Reviewed
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {filteredLeaves.length === 0 && (
                <p className="p-8 text-center text-gray-500">
                  No leave requests found.
                </p>
              )}
            </div>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}

function itemTime(value: string) {
  return value.slice(0, 5);
}

function Field({
  label,
  name,
  type = "text",
  required = false,
  defaultValue,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  defaultValue?: string | number;
}) {
  return (
    <div>
      <label className={labelClass} htmlFor={name}>
        {label}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        required={required}
        defaultValue={defaultValue}
        className={inputClass}
      />
    </div>
  );
}

function SelectField({
  label,
  name,
  options,
  required = false,
  defaultValue,
}: {
  label: string;
  name: string;
  options: { value: string | number; label: string }[];
  required?: boolean;
  defaultValue?: string | number;
}) {
  return (
    <div>
      <label className={labelClass} htmlFor={name}>
        {label}
      </label>

      <select
        id={name}
        name={name}
        required={required}
        defaultValue={defaultValue}
        className={inputClass}
      >
        <option value="">Select {label}</option>

        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

function TextAreaField({
  label,
  name,
  required = false,
  defaultValue,
}: {
  label: string;
  name: string;
  required?: boolean;
  defaultValue?: string;
}) {
  return (
    <div>
      <label className={labelClass} htmlFor={name}>
        {label}
      </label>

      <textarea
        id={name}
        name={name}
        rows={3}
        required={required}
        defaultValue={defaultValue}
        className={inputClass}
      />
    </div>
  );
}

function CheckboxField({
  label,
  name,
  defaultChecked = false,
}: {
  label: string;
  name: string;
  defaultChecked?: boolean;
}) {
  return (
    <label className="flex items-center gap-2 text-sm text-gray-700">
      <input
        type="checkbox"
        name={name}
        defaultChecked={defaultChecked}
        className="h-4 w-4 accent-[#267653]"
      />
      {label}
    </label>
  );
}

export default StaffPage;
