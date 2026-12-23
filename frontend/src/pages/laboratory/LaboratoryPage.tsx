import {
  useCallback,
  useEffect,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  Activity,
  Beaker,
  CheckCircle2,
  ClipboardList,
  Clock,
  FlaskConical,
  Microscope,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  TestTube,
  XCircle,
} from "lucide-react";

import DashboardLayout from "../../components/layout/DashboardLayout";
import { useAuth } from "../../context/AuthContext";

import {
  getLabDashboard,
  getLabCategories,
  getLabTests,
  getLabOrders,
  getLabSamples,
  getLabResults,
  getPatientLabReports,
  createLabCategory,
  createLabTest,
  createLabOrder,
  collectLabSample,
  updateLabSampleStatus,
  createLabResult,
  verifyLabResult,
  getLabSampleHistory,
} from "../../services/laboratoryService";

import { getPatients } from "../../services/patientService";
import { getDoctors } from "../../services/staffService";

import type {
  LabCategory,
  LabTest,
  LabOrder,
  LabSample,
  LabSampleHistory,
  LabResult,
  LabDashboardStats,
  LabSampleStatus,
  LabResultFlag,
} from "../../types/laboratory";

import type { Patient } from "../../types/patient";
import type { DoctorProfile } from "../../types/staff";

type Tab =
  | "dashboard"
  | "catalogue"
  | "orders"
  | "samples"
  | "results";

const tabs: { id: Tab; label: string; icon: typeof Activity }[] = [
  { id: "dashboard", label: "Dashboard", icon: Activity },
  { id: "catalogue", label: "Test Catalogue", icon: FlaskConical },
  { id: "orders", label: "Lab Orders", icon: ClipboardList },
  { id: "samples", label: "Samples", icon: TestTube },
  { id: "results", label: "Results", icon: Microscope },
];

const inputClass =
  "w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-800 outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100";

const primaryButton =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-[#164B36] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#267653] disabled:cursor-not-allowed disabled:opacity-50";

const secondaryButton =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50";

function StatusBadge({ status }: { status: string }) {
  const normalized = status.toUpperCase();

  let style = "bg-gray-100 text-gray-700";

  if (
    ["COMPLETED", "VERIFIED", "NORMAL", "RECEIVED"].includes(normalized)
  ) {
    style = "bg-emerald-100 text-emerald-800";
  } else if (
    ["ORDERED", "PENDING", "COLLECTED", "SAMPLE_COLLECTION"].includes(
      normalized
    )
  ) {
    style = "bg-amber-100 text-amber-800";
  } else if (
    ["PROCESSING", "CALLED"].includes(normalized)
  ) {
    style = "bg-blue-100 text-blue-800";
  } else if (
    ["REJECTED", "CANCELLED", "CRITICAL", "HIGH", "ABNORMAL"].includes(
      normalized
    )
  ) {
    style = "bg-red-100 text-red-800";
  } else if (normalized === "LOW") {
    style = "bg-orange-100 text-orange-800";
  }

  return (
    <span
      className={
        "inline-flex rounded-full px-2.5 py-1 text-xs font-semibold " +
        style
      }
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
    <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500">{title}</p>
          <p className="mt-2 text-3xl font-bold text-[#164B36]">{value}</p>
          <p className="mt-1 text-xs text-gray-400">{description}</p>
        </div>
        <div className="rounded-xl bg-emerald-50 p-3 text-emerald-700">
          <Icon size={22} />
        </div>
      </div>
    </div>
  );
}

function SectionHeading({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 className="text-lg font-bold text-gray-800">{title}</h2>
        <p className="mt-1 text-sm text-gray-500">{description}</p>
      </div>
      {action}
    </div>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-gray-200 bg-white px-5 py-12 text-center">
      <FlaskConical className="mx-auto mb-3 text-gray-300" size={34} />
      <p className="text-sm text-gray-500">{message}</p>
    </div>
  );
}

function LaboratoryPage() {
  const { user } = useAuth();
  const roles = user?.roles ?? [];

 const isAdmin =
  user?.roles?.includes("Super Administrator") === true ||
  roles.includes("Super Administrator");

const isDoctor = roles.includes("Doctor");
const isTechnician = roles.includes("Laboratory Technician");
const isNurse = roles.includes("Nurse");
const isPatient = roles.includes("Patient");

  const canManageCatalogue = isAdmin;
  const canCreateOrders = isAdmin || isDoctor;
  const canCollectSamples = isAdmin || isNurse || isTechnician;
  const canProcessSamples = isAdmin || isTechnician;
  const canEnterResults = isAdmin || isTechnician;
  const canVerifyResults = isAdmin || isDoctor;
  const canViewDashboard = isAdmin || isTechnician;

  const [activeTab, setActiveTab] = useState<Tab>(
    canViewDashboard ? "dashboard" : isPatient ? "results" : "orders"
  );

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [dashboard, setDashboard] = useState<LabDashboardStats | null>(null);
  const [categories, setCategories] = useState<LabCategory[]>([]);
  const [tests, setTests] = useState<LabTest[]>([]);
  const [orders, setOrders] = useState<LabOrder[]>([]);
  const [samples, setSamples] = useState<LabSample[]>([]);
  const [results, setResults] = useState<LabResult[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [doctors, setDoctors] = useState<DoctorProfile[]>([]);

  const [search, setSearch] = useState("");
  const [sampleFilter, setSampleFilter] = useState("");

  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [showTestForm, setShowTestForm] = useState(false);
  const [showOrderForm, setShowOrderForm] = useState(false);

  const [categoryForm, setCategoryForm] = useState({
    name: "",
    description: "",
  });

  const [testForm, setTestForm] = useState({
    category: "",
    name: "",
    code: "",
    description: "",
    price: "",
    sample_type: "BLOOD",
    reference_range: "",
  });

  const [orderForm, setOrderForm] = useState({
    patient: "",
    doctor: "",
    clinical_notes: "",
    tests: [] as number[],
  });

  const [resultForm, setResultForm] = useState({
    sampleId: 0,
    result_value: "",
    unit: "",
    reference_range: "",
    flag: "NORMAL" as LabResultFlag,
    technician_comments: "",
  });

  const [historySample, setHistorySample] = useState<number | null>(null);
  const [history, setHistory] = useState<LabSampleHistory[]>([]);

  const [verificationForm, setVerificationForm] = useState<{
    resultId: number;
    status: "VERIFIED" | "REJECTED";
    review_notes: string;
  } | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const tasks: Promise<unknown>[] = [
        getLabCategories(),
        getLabTests(),
        getLabOrders(),
        getLabSamples(),
      ];

      if (canViewDashboard) {
        tasks.push(getLabDashboard());
      }

      if (isPatient) {
        tasks.push(getPatientLabReports());
      } else {
        tasks.push(getLabResults());
      }

      if (canCreateOrders) {
        tasks.push(getPatients());
        tasks.push(getDoctors());
      }

      const data = await Promise.all(tasks);

      setCategories(data[0] as LabCategory[]);
      setTests(data[1] as LabTest[]);
      setOrders(data[2] as LabOrder[]);
      setSamples(data[3] as LabSample[]);

      let index = 4;

      if (canViewDashboard) {
        setDashboard(data[index] as LabDashboardStats);
        index++;
      }

      setResults(data[index] as LabResult[]);
      index++;

      if (canCreateOrders) {
        const patientResponse = data[index] as {
          results?: Patient[];
        } | Patient[];

        setPatients(
          Array.isArray(patientResponse)
            ? patientResponse
            : patientResponse.results ?? []
        );

        index++;

        setDoctors(data[index] as DoctorProfile[]);
      }
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : "Unable to load laboratory information.";

      setError(message);
    } finally {
      setLoading(false);
    }
  }, [
    canCreateOrders,
    canViewDashboard,
    isPatient,
  ]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const showMessage = (message: string) => {
    setSuccess(message);
    setError("");
    window.setTimeout(() => setSuccess(""), 3500);
  };

  const handleCreateCategory = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError("");

    try {
      await createLabCategory(categoryForm);
      setCategoryForm({ name: "", description: "" });
      setShowCategoryForm(false);
      showMessage("Laboratory category created successfully.");
      await loadData();
    } catch {
      setError("Unable to create category. Please check the entered details.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateTest = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError("");

    try {
      await createLabTest({
        ...testForm,
        category: Number(testForm.category),
        sample_type: testForm.sample_type as LabTest["sample_type"],
      });

      setTestForm({
        category: "",
        name: "",
        code: "",
        description: "",
        price: "",
        sample_type: "BLOOD",
        reference_range: "",
      });

      setShowTestForm(false);
      showMessage("Laboratory test added successfully.");
      await loadData();
    } catch {
      setError("Unable to create test. Please check the entered details.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateOrder = async (event: FormEvent) => {
    event.preventDefault();

    if (!orderForm.tests.length) {
      setError("Please select at least one laboratory test.");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      await createLabOrder({
        patient: Number(orderForm.patient),
        doctor: Number(orderForm.doctor),
        clinical_notes: orderForm.clinical_notes,
        items: orderForm.tests.map((id) => ({ lab_test: id })),
      });

      setOrderForm({
        patient: "",
        doctor: "",
        clinical_notes: "",
        tests: [],
      });

      setShowOrderForm(false);
      showMessage("Laboratory order created successfully.");
      await loadData();
    } catch {
      setError("Unable to create laboratory order. Check patient, doctor and tests.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCollectSample = async (orderItemId: number) => {
    const notes = window.prompt("Enter sample collection notes:", "") ?? "";

    setSubmitting(true);
    setError("");

    try {
      await collectLabSample(orderItemId, notes);
      showMessage("Sample collected successfully.");
      await loadData();
    } catch {
      setError("Unable to collect sample. It may already have a sample.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSampleStatus = async (
    sample: LabSample,
    nextStatus: LabSampleStatus
  ) => {
    let notes = "";
    let rejectionReason = "";

    if (nextStatus === "REJECTED") {
      rejectionReason = window.prompt(
        "Enter the reason for rejecting this sample:"
      ) ?? "";

      if (!rejectionReason.trim()) {
        setError("A rejection reason is required.");
        return;
      }
    } else {
      notes = window.prompt("Enter processing notes:", "") ?? "";
    }

    setSubmitting(true);
    setError("");

    try {
      await updateLabSampleStatus(
        sample.id,
        nextStatus,
        notes,
        rejectionReason
      );

      showMessage(`Sample updated to ${nextStatus.replaceAll("_", " ")}.`);
      await loadData();
    } catch {
      setError("Unable to update sample status. Check the allowed status transition.");
    } finally {
      setSubmitting(false);
    }
  };

  const openResultForm = (sample: LabSample) => {
    setResultForm({
      sampleId: sample.id,
      result_value: "",
      unit: "",
      reference_range:
        tests.find((test) => test.name === sample.test_name)?.reference_range ?? "",
      flag: "NORMAL",
      technician_comments: "",
    });
  };

  const handleCreateResult = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError("");

    try {
      await createLabResult(resultForm.sampleId, {
        result_value: resultForm.result_value,
        unit: resultForm.unit,
        reference_range: resultForm.reference_range,
        flag: resultForm.flag,
        technician_comments: resultForm.technician_comments,
      });

      setResultForm({
        sampleId: 0,
        result_value: "",
        unit: "",
        reference_range: "",
        flag: "NORMAL",
        technician_comments: "",
      });

      showMessage("Laboratory result entered successfully.");
      await loadData();
    } catch {
      setError("Unable to save result. Check that the sample is processing.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerification = async (event: FormEvent) => {
    event.preventDefault();

    if (!verificationForm) return;

    if (
      verificationForm.status === "REJECTED" &&
      !verificationForm.review_notes.trim()
    ) {
      setError("Review notes are required when rejecting a result.");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      await verifyLabResult(
        verificationForm.resultId,
        verificationForm.status,
        verificationForm.review_notes
      );

      setVerificationForm(null);
      showMessage("Laboratory result review submitted successfully.");
      await loadData();
    } catch {
      setError("Unable to submit verification. Check your access and result status.");
    } finally {
      setSubmitting(false);
    }
  };

  const openHistory = async (sampleId: number) => {
    setHistorySample(sampleId);
    setHistory([]);

    try {
      const data = await getLabSampleHistory(sampleId);
      setHistory(data);
    } catch {
      setError("Unable to load sample history.");
    }
  };

  const filteredTests = tests.filter((test) => {
    const term = search.toLowerCase();

    return (
      test.name.toLowerCase().includes(term) ||
      test.code.toLowerCase().includes(term) ||
      test.category_name.toLowerCase().includes(term)
    );
  });

  const filteredOrders = orders.filter((order) => {
    const term = search.toLowerCase();

    return (
      order.order_number.toLowerCase().includes(term) ||
      order.patient_name.toLowerCase().includes(term) ||
      order.doctor_name.toLowerCase().includes(term)
    );
  });

  const filteredSamples = samples.filter((sample) => {
    const term = search.toLowerCase();

    const matchesSearch =
      sample.sample_id.toLowerCase().includes(term) ||
      sample.order_number.toLowerCase().includes(term) ||
      sample.patient_name.toLowerCase().includes(term) ||
      sample.test_name.toLowerCase().includes(term);

    return (
      matchesSearch &&
      (!sampleFilter || sample.status === sampleFilter)
    );
  });

  const filteredResults = results.filter((result) => {
    const term = search.toLowerCase();

    return (
      result.sample_id.toLowerCase().includes(term) ||
      result.test_name.toLowerCase().includes(term) ||
      result.patient_name.toLowerCase().includes(term)
    );
  });

  const hasVerified = (result: LabResult) =>
    result.verifications?.some((item) => item.status === "VERIFIED") ?? false;

  const getVerificationStatus = (result: LabResult) => {
    const verifications = result.verifications ?? [];

    if (verifications.some((item) => item.status === "VERIFIED")) {
      return "VERIFIED";
    }

    if (verifications.some((item) => item.status === "REJECTED")) {
      return "REJECTED";
    }

    return "PENDING";
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex min-h-[60vh] items-center justify-center">
          <div className="text-center">
            <RefreshCw className="mx-auto mb-3 animate-spin text-emerald-700" size={30} />
            <p className="text-sm text-gray-500">Loading laboratory module...</p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6 pb-10">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <div className="rounded-2xl bg-emerald-100 p-3 text-[#164B36]">
                <FlaskConical size={27} />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-[#164B36]">
                  Laboratory Management
                </h1>
                <p className="mt-1 text-sm text-gray-500">
                  Manage laboratory tests, orders, samples and results.
                </p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void loadData()}
            className={secondaryButton}
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            <XCircle size={18} className="mt-0.5 shrink-0" />
            {error}
          </div>
        )}

        {success && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
            <CheckCircle2 size={18} />
            {success}
          </div>
        )}

        <div className="flex gap-2 overflow-x-auto rounded-2xl border border-gray-100 bg-white p-2 shadow-sm">
          {tabs
            .filter((tab) => {
              if (tab.id === "dashboard") return canViewDashboard;
              if (tab.id === "catalogue") return true;
              if (tab.id === "orders") return true;
              if (tab.id === "samples") return true;
              return true;
            })
            .map((tab) => {
              const Icon = tab.icon;

              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={
                    "flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition " +
                    (activeTab === tab.id
                      ? "bg-[#164B36] text-white shadow-sm"
                      : "text-gray-500 hover:bg-emerald-50 hover:text-[#164B36]")
                  }
                >
                  <Icon size={17} />
                  {tab.label}
                </button>
              );
            })}
        </div>

        {activeTab === "dashboard" && canViewDashboard && (
          <div className="space-y-6">
            <SectionHeading
              title="Laboratory Overview"
              description="Current laboratory workload and performance."
            />

            {dashboard && (
              <>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <StatCard title="Total Orders" value={dashboard.total_orders} icon={ClipboardList} description="All laboratory orders" />
                  <StatCard title="Today's Orders" value={dashboard.today_orders} icon={Activity} description="Orders placed today" />
                  <StatCard title="Pending Orders" value={dashboard.pending_orders} icon={Clock} description="Awaiting completion" />
                  <StatCard title="Completed Orders" value={dashboard.completed_orders} icon={CheckCircle2} description="Completed orders" />
                  <StatCard title="Processing Orders" value={dashboard.processing_orders} icon={Microscope} description="Currently processing" />
                  <StatCard title="Total Results" value={dashboard.total_results} icon={Beaker} description="Results entered" />
                  <StatCard title="Pending Verification" value={dashboard.pending_verifications} icon={ShieldCheck} description="Awaiting review" />
                  <StatCard title="Verified Results" value={dashboard.verified_results} icon={CheckCircle2} description="Approved results" />
                </div>

                <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                  <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                    <h3 className="mb-4 font-bold text-gray-800">Sample Status</h3>
                    <div className="space-y-4">
                      {[
                        ["Pending", dashboard.pending_samples],
                        ["Collected", dashboard.collected_samples],
                        ["Received", dashboard.received_samples],
                        ["Processing", dashboard.processing_samples],
                        ["Rejected", dashboard.rejected_samples],
                        ["Completed", dashboard.completed_samples],
                      ].map(([label, value]) => (
                        <div key={String(label)}>
                          <div className="mb-1 flex justify-between text-sm">
                            <span className="text-gray-600">{label}</span>
                            <strong className="text-[#164B36]">{value}</strong>
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-gray-100">
                            <div
                              className="h-full rounded-full bg-emerald-600"
                              style={{
                                width:
                                  dashboard.total_orders > 0
                                    ? `${Math.min(100, (Number(value) / dashboard.total_orders) * 100)}%`
                                    : "0%",
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                    <h3 className="mb-4 font-bold text-gray-800">Order Summary</h3>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between rounded-xl bg-emerald-50 p-4">
                        <span className="text-sm text-gray-600">Completed</span>
                        <span className="text-xl font-bold text-emerald-800">{dashboard.completed_orders}</span>
                      </div>
                      <div className="flex items-center justify-between rounded-xl bg-amber-50 p-4">
                        <span className="text-sm text-gray-600">Pending</span>
                        <span className="text-xl font-bold text-amber-800">{dashboard.pending_orders}</span>
                      </div>
                      <div className="flex items-center justify-between rounded-xl bg-blue-50 p-4">
                        <span className="text-sm text-gray-600">Processing</span>
                        <span className="text-xl font-bold text-blue-800">{dashboard.processing_orders}</span>
                      </div>
                      <div className="flex items-center justify-between rounded-xl bg-red-50 p-4">
                        <span className="text-sm text-gray-600">Cancelled</span>
                        <span className="text-xl font-bold text-red-800">{dashboard.cancelled_orders}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {activeTab === "catalogue" && (
          <div className="space-y-6">
            <SectionHeading
              title="Laboratory Test Catalogue"
              description="Browse categories and available laboratory tests."
              action={
                canManageCatalogue ? (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setShowCategoryForm(!showCategoryForm)}
                      className={secondaryButton}
                    >
                      <Plus size={16} />
                      Category
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowTestForm(!showTestForm)}
                      className={primaryButton}
                    >
                      <Plus size={16} />
                      Add Test
                    </button>
                  </div>
                ) : undefined
              }
            />

            {showCategoryForm && canManageCatalogue && (
              <form onSubmit={handleCreateCategory} className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                <h3 className="mb-4 font-bold text-gray-800">Create Category</h3>
                <div className="grid gap-4 md:grid-cols-2">
                  <input
                    className={inputClass}
                    placeholder="Category name"
                    required
                    value={categoryForm.name}
                    onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                  />
                  <input
                    className={inputClass}
                    placeholder="Description"
                    value={categoryForm.description}
                    onChange={(e) => setCategoryForm({ ...categoryForm, description: e.target.value })}
                  />
                </div>
                <div className="mt-4 flex gap-2">
                  <button disabled={submitting} className={primaryButton}>Save Category</button>
                  <button type="button" onClick={() => setShowCategoryForm(false)} className={secondaryButton}>Cancel</button>
                </div>
              </form>
            )}

            {showTestForm && canManageCatalogue && (
              <form onSubmit={handleCreateTest} className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                <h3 className="mb-4 font-bold text-gray-800">Add Laboratory Test</h3>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <select className={inputClass} required value={testForm.category} onChange={(e) => setTestForm({ ...testForm, category: e.target.value })}>
                    <option value="">Select category</option>
                    {categories.filter((category) => category.is_active).map((category) => (
                      <option key={category.id} value={category.id}>{category.name}</option>
                    ))}
                  </select>
                  <input className={inputClass} placeholder="Test name" required value={testForm.name} onChange={(e) => setTestForm({ ...testForm, name: e.target.value })} />
                  <input className={inputClass} placeholder="Test code" required value={testForm.code} onChange={(e) => setTestForm({ ...testForm, code: e.target.value.toUpperCase() })} />
                  <input className={inputClass} type="number" min="0" step="0.01" placeholder="Price" required value={testForm.price} onChange={(e) => setTestForm({ ...testForm, price: e.target.value })} />
                  <select className={inputClass} value={testForm.sample_type} onChange={(e) => setTestForm({ ...testForm, sample_type: e.target.value })}>
                    {["BLOOD", "URINE", "STOOL", "SWAB", "TISSUE", "OTHER"].map((type) => <option key={type} value={type}>{type}</option>)}
                  </select>
                  <input className={inputClass} placeholder="Reference range" value={testForm.reference_range} onChange={(e) => setTestForm({ ...testForm, reference_range: e.target.value })} />
                  <input className={inputClass + " sm:col-span-2 lg:col-span-3"} placeholder="Description" value={testForm.description} onChange={(e) => setTestForm({ ...testForm, description: e.target.value })} />
                </div>
                <div className="mt-4 flex gap-2">
                  <button disabled={submitting} className={primaryButton}>Save Test</button>
                  <button type="button" onClick={() => setShowTestForm(false)} className={secondaryButton}>Cancel</button>
                </div>
              </form>
            )}

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {categories.map((category) => (
                <div key={category.id} className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
                  <div className="flex items-start justify-between gap-2">
                    <div className="rounded-xl bg-emerald-50 p-2 text-emerald-700">
                      <FlaskConical size={20} />
                    </div>
                    <StatusBadge status={category.is_active ? "ACTIVE" : "INACTIVE"} />
                  </div>
                  <h3 className="mt-3 font-bold text-gray-800">{category.name}</h3>
                  <p className="mt-1 text-xs text-gray-500">{category.description || "No description provided."}</p>
                  <p className="mt-3 text-xs font-medium text-emerald-700">
                    {tests.filter((test) => test.category === category.id).length} tests
                  </p>
                </div>
              ))}
            </div>

            <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h3 className="font-bold text-gray-800">Available Tests</h3>
                <div className="relative w-full sm:w-72">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={17} />
                  <input className={inputClass + " pl-10"} placeholder="Search tests..." value={search} onChange={(e) => setSearch(e.target.value)} />
                </div>
              </div>

              {filteredTests.length === 0 ? (
                <EmptyState message="No laboratory tests found." />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[750px] text-left text-sm">
                    <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                      <tr>
                        <th className="p-3">Test</th>
                        <th className="p-3">Code</th>
                        <th className="p-3">Category</th>
                        <th className="p-3">Sample</th>
                        <th className="p-3">Price</th>
                        <th className="p-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {filteredTests.map((test) => (
                        <tr key={test.id} className="hover:bg-emerald-50/40">
                          <td className="p-3 font-semibold text-gray-800">{test.name}</td>
                          <td className="p-3 text-gray-500">{test.code}</td>
                          <td className="p-3 text-gray-600">{test.category_name}</td>
                          <td className="p-3"><StatusBadge status={test.sample_type} /></td>
                          <td className="p-3 font-semibold text-gray-800">₹{test.price}</td>
                          <td className="p-3"><StatusBadge status={test.is_active ? "ACTIVE" : "INACTIVE"} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === "orders" && (
          <div className="space-y-5">
            <SectionHeading
              title="Laboratory Orders"
              description="Review existing orders and create new test requests."
              action={
                canCreateOrders ? (
                  <button type="button" onClick={() => setShowOrderForm(!showOrderForm)} className={primaryButton}>
                    <Plus size={17} />
                    New Lab Order
                  </button>
                ) : undefined
              }
            />

            {showOrderForm && canCreateOrders && (
              <form onSubmit={handleCreateOrder} className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                <h3 className="mb-4 font-bold text-gray-800">Create Laboratory Order</h3>

                <div className="grid gap-4 md:grid-cols-2">
                  <select className={inputClass} required value={orderForm.patient} onChange={(e) => setOrderForm({ ...orderForm, patient: e.target.value })}>
                    <option value="">Select patient</option>
                    {patients.filter((patient) => patient.is_active).map((patient) => (
                      <option key={patient.id} value={patient.id}>
                        {patient.full_name} — {patient.patient_number}
                      </option>
                    ))}
                  </select>

                  <select className={inputClass} required value={orderForm.doctor} onChange={(e) => setOrderForm({ ...orderForm, doctor: e.target.value })}>
                    <option value="">Select doctor</option>
                    {doctors.map((doctor) => (
                      <option key={doctor.id} value={doctor.id}>
                        {doctor.specialization} — {doctor.license_number}
                      </option>
                    ))}
                  </select>

                  <textarea className={inputClass + " md:col-span-2"} rows={2} placeholder="Clinical notes" value={orderForm.clinical_notes} onChange={(e) => setOrderForm({ ...orderForm, clinical_notes: e.target.value })} />
                </div>

                <div className="mt-5">
                  <h4 className="mb-3 text-sm font-bold text-gray-700">Select Laboratory Tests</h4>
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {tests.filter((test) => test.is_active).map((test) => (
                      <label key={test.id} className="flex cursor-pointer items-start gap-3 rounded-xl border border-gray-200 p-3 hover:border-emerald-500">
                        <input
                          type="checkbox"
                          className="mt-1 accent-emerald-700"
                          checked={orderForm.tests.includes(test.id)}
                          onChange={(e) => {
                            setOrderForm({
                              ...orderForm,
                              tests: e.target.checked
                                ? [...orderForm.tests, test.id]
                                : orderForm.tests.filter((id) => id !== test.id),
                            });
                          }}
                        />
                        <span>
                          <span className="block text-sm font-semibold text-gray-800">{test.name}</span>
                          <span className="mt-1 block text-xs text-gray-500">{test.code} · ₹{test.price}</span>
                        </span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap gap-2">
                  <button disabled={submitting} className={primaryButton}>Create Order</button>
                  <button type="button" onClick={() => setShowOrderForm(false)} className={secondaryButton}>Cancel</button>
                </div>
              </form>
            )}

            <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
              <div className="relative mb-4 w-full sm:w-80">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={17} />
                <input className={inputClass + " pl-10"} placeholder="Search orders..." value={search} onChange={(e) => setSearch(e.target.value)} />
              </div>

              {filteredOrders.length === 0 ? (
                <EmptyState message="No laboratory orders found." />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[750px] text-left text-sm">
                    <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                      <tr>
                        <th className="p-3">Order number</th>
                        <th className="p-3">Patient</th>
                        <th className="p-3">Doctor</th>
                        <th className="p-3">Tests</th>
                        <th className="p-3">Date</th>
                        <th className="p-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {filteredOrders.map((order) => (
                        <tr key={order.id} className="hover:bg-emerald-50/40">
                          <td className="p-3 font-semibold text-[#164B36]">{order.order_number}</td>
                          <td className="p-3 text-gray-700">{order.patient_name}</td>
                          <td className="p-3 text-gray-600">{order.doctor_name}</td>
                          <td className="p-3 text-gray-600">{order.items?.length ?? 0}</td>
                          <td className="p-3 text-gray-500">{new Date(order.ordered_at).toLocaleDateString()}</td>
                          <td className="p-3"><StatusBadge status={order.status} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === "samples" && (
          <div className="space-y-5">
            <SectionHeading
              title="Sample Collection & Tracking"
              description="Collect samples and manage their laboratory processing lifecycle."
            />

            <div className="flex flex-wrap gap-3">
              <select className={inputClass + " max-w-xs"} value={sampleFilter} onChange={(e) => setSampleFilter(e.target.value)}>
                <option value="">All sample statuses</option>
                {["PENDING", "COLLECTED", "RECEIVED", "PROCESSING", "REJECTED", "COMPLETED"].map((status) => (
                  <option key={status} value={status}>{status.replaceAll("_", " ")}</option>
                ))}
              </select>

              <div className="relative min-w-[220px] flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={17} />
                <input className={inputClass + " pl-10"} placeholder="Search samples..." value={search} onChange={(e) => setSearch(e.target.value)} />
              </div>
            </div>

            <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
              {filteredSamples.length === 0 ? (
                <EmptyState message="No samples found. Samples appear after collection from a laboratory order." />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[900px] text-left text-sm">
                    <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                      <tr>
                        <th className="p-3">Sample ID</th>
                        <th className="p-3">Patient</th>
                        <th className="p-3">Test</th>
                        <th className="p-3">Sample type</th>
                        <th className="p-3">Status</th>
                        <th className="p-3">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {filteredSamples.map((sample) => (
                        <tr key={sample.id} className="hover:bg-emerald-50/40">
                          <td className="p-3 font-semibold text-[#164B36]">{sample.sample_id}</td>
                          <td className="p-3 text-gray-700">{sample.patient_name}</td>
                          <td className="p-3 text-gray-700">{sample.test_name}</td>
                          <td className="p-3"><StatusBadge status={sample.sample_type} /></td>
                          <td className="p-3"><StatusBadge status={sample.status} /></td>
                          <td className="p-3">
                            <div className="flex flex-wrap gap-2">
                              {canProcessSamples && sample.status === "COLLECTED" && (
                                <button disabled={submitting} onClick={() => void handleSampleStatus(sample, "RECEIVED")} className={secondaryButton}>Receive</button>
                              )}
                              {canProcessSamples && sample.status === "RECEIVED" && (
                                <button disabled={submitting} onClick={() => void handleSampleStatus(sample, "PROCESSING")} className={primaryButton}>Process</button>
                              )}
                              {canProcessSamples && ["COLLECTED", "RECEIVED", "PROCESSING"].includes(sample.status) && (
                                <button disabled={submitting} onClick={() => void handleSampleStatus(sample, "REJECTED")} className="rounded-xl border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50">Reject</button>
                              )}
                              <button onClick={() => void openHistory(sample.id)} className={secondaryButton}>History</button>
                              {canEnterResults && sample.status === "PROCESSING" && (
                                <button onClick={() => openResultForm(sample)} className={primaryButton}>Enter Result</button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {canCollectSamples && (
              <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                <h3 className="mb-3 font-bold text-gray-800">Tests Awaiting Sample Collection</h3>
                {orders.flatMap((order) =>
                  (order.items ?? [])
                    .filter((item) => item.status === "PENDING")
                    .map((item) => ({ order, item }))
                ).length === 0 ? (
                  <p className="text-sm text-gray-500">No tests are currently awaiting sample collection.</p>
                ) : (
                  <div className="space-y-3">
                    {orders.flatMap((order) =>
                      (order.items ?? [])
                        .filter((item) => item.status === "PENDING")
                        .map((item) => ({ order, item }))
                    ).map(({ order, item }) => (
                      <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-100 p-3">
                        <div>
                          <p className="font-semibold text-gray-800">{item.test_name}</p>
                          <p className="mt-1 text-xs text-gray-500">{order.order_number} · {order.patient_name}</p>
                        </div>
                        <button disabled={submitting} onClick={() => void handleCollectSample(item.id)} className={primaryButton}>
                          <TestTube size={15} />
                          Collect Sample
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {activeTab === "results" && (
          <div className="space-y-5">
            <SectionHeading
              title={isPatient ? "My Laboratory Reports" : "Laboratory Results"}
              description={
                isPatient
                  ? "Your completed and verified laboratory reports."
                  : "Review laboratory findings and verification status."
              }
            />

            <div className="relative w-full sm:w-80">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={17} />
              <input className={inputClass + " pl-10"} placeholder="Search results..." value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>

            <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
              {filteredResults.length === 0 ? (
                <EmptyState message="No laboratory results are available." />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[950px] text-left text-sm">
                    <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                      <tr>
                        <th className="p-3">Sample</th>
                        <th className="p-3">Patient</th>
                        <th className="p-3">Test</th>
                        <th className="p-3">Result</th>
                        <th className="p-3">Reference</th>
                        <th className="p-3">Flag</th>
                        <th className="p-3">Verification</th>
                        {canVerifyResults && <th className="p-3">Action</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {filteredResults.map((result) => (
                        <tr key={result.id} className="hover:bg-emerald-50/40">
                          <td className="p-3 font-semibold text-[#164B36]">{result.sample_id}</td>
                          <td className="p-3 text-gray-700">{result.patient_name}</td>
                          <td className="p-3 text-gray-700">{result.test_name}</td>
                          <td className="p-3 font-semibold text-gray-800">{result.result_value} {result.unit}</td>
                          <td className="p-3 text-gray-500">{result.reference_range || "—"}</td>
                          <td className="p-3"><StatusBadge status={result.flag} /></td>
                          <td className="p-3"><StatusBadge status={getVerificationStatus(result)} /></td>
                          {canVerifyResults && (
                            <td className="p-3">
                              {!hasVerified(result) && (
                                <button
                                  onClick={() => setVerificationForm({
                                    resultId: result.id,
                                    status: "VERIFIED",
                                    review_notes: "",
                                  })}
                                  className={primaryButton}
                                >
                                  <ShieldCheck size={15} />
                                  Review
                                </button>
                              )}
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {resultForm.sampleId > 0 && canEnterResults && (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4">
            <form onSubmit={handleCreateResult} className="my-auto w-full max-w-xl rounded-2xl bg-white p-6 shadow-xl">
              <div className="mb-5 flex items-center justify-between">
                <h3 className="text-lg font-bold text-[#164B36]">Enter Laboratory Result</h3>
                <button type="button" onClick={() => setResultForm({ ...resultForm, sampleId: 0 })} className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"><XCircle size={20} /></button>
              </div>

              <div className="space-y-4">
                <input className={inputClass} required placeholder="Result value" value={resultForm.result_value} onChange={(e) => setResultForm({ ...resultForm, result_value: e.target.value })} />
                <input className={inputClass} placeholder="Unit" value={resultForm.unit} onChange={(e) => setResultForm({ ...resultForm, unit: e.target.value })} />
                <input className={inputClass} placeholder="Reference range" value={resultForm.reference_range} onChange={(e) => setResultForm({ ...resultForm, reference_range: e.target.value })} />
                <select className={inputClass} value={resultForm.flag} onChange={(e) => setResultForm({ ...resultForm, flag: e.target.value as LabResultFlag })}>
                  {["NORMAL", "LOW", "HIGH", "CRITICAL", "ABNORMAL"].map((flag) => <option key={flag} value={flag}>{flag}</option>)}
                </select>
                <textarea className={inputClass} rows={3} placeholder="Technician comments" value={resultForm.technician_comments} onChange={(e) => setResultForm({ ...resultForm, technician_comments: e.target.value })} />
              </div>

              <div className="mt-5 flex gap-2">
                <button disabled={submitting} className={primaryButton}>Save Result</button>
                <button type="button" onClick={() => setResultForm({ ...resultForm, sampleId: 0 })} className={secondaryButton}>Cancel</button>
              </div>
            </form>
          </div>
        )}

        {verificationForm && canVerifyResults && (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4">
            <form onSubmit={handleVerification} className="my-auto w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
              <div className="mb-5 flex items-center justify-between">
                <h3 className="text-lg font-bold text-[#164B36]">Review Laboratory Result</h3>
                <button type="button" onClick={() => setVerificationForm(null)} className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"><XCircle size={20} /></button>
              </div>

              <label className="mb-2 block text-sm font-semibold text-gray-700">Review decision</label>
              <select
                className={inputClass}
                value={verificationForm.status}
                onChange={(e) => setVerificationForm({
                  ...verificationForm,
                  status: e.target.value as "VERIFIED" | "REJECTED",
                })}
              >
                <option value="VERIFIED">Verify result</option>
                <option value="REJECTED">Reject result</option>
              </select>

              <label className="mb-2 mt-4 block text-sm font-semibold text-gray-700">Review notes</label>
              <textarea
                className={inputClass}
                rows={4}
                placeholder="Enter review notes. Required when rejecting."
                value={verificationForm.review_notes}
                onChange={(e) => setVerificationForm({
                  ...verificationForm,
                  review_notes: e.target.value,
                })}
              />

              <div className="mt-5 flex gap-2">
                <button disabled={submitting} className={primaryButton}>Submit Review</button>
                <button type="button" onClick={() => setVerificationForm(null)} className={secondaryButton}>Cancel</button>
              </div>
            </form>
          </div>
        )}

        {historySample !== null && (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4">
            <div className="my-auto w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
              <div className="mb-5 flex items-center justify-between">
                <h3 className="text-lg font-bold text-[#164B36]">Sample History</h3>
                <button type="button" onClick={() => setHistorySample(null)} className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"><XCircle size={20} /></button>
              </div>

              {history.length === 0 ? (
                <p className="py-5 text-sm text-gray-500">No history entries found.</p>
              ) : (
                <div className="space-y-4">
                  {history.map((item) => (
                    <div key={item.id} className="border-l-2 border-emerald-300 pl-4">
                      <StatusBadge status={item.new_status} />
                      <p className="mt-2 text-sm font-semibold text-gray-800">
                        {item.previous_status || "Created"} → {item.new_status}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">{item.notes}</p>
                      <p className="mt-1 text-xs text-gray-400">
                        {item.changed_by_name} · {new Date(item.changed_at).toLocaleString()}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

export default LaboratoryPage;