
import { useEffect, useState } from "react";
import {
  Users,
  CalendarDays,
  Stethoscope,
  IndianRupee,
  Activity,
  FlaskConical,
  Pill,
  BedDouble,
  ClipboardList,
  FileText,
  RefreshCw,
  Filter,
  X,
} from "lucide-react";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";

import DashboardLayout from "../../components/layout/DashboardLayout";
import { useAuth } from "../../context/AuthContext";
import {
  getDashboardAnalytics,
  type AnalyticsResponse,
} from "../../services/analyticsService";

import Card from "../../components/ui/Card";
import LoadingSpinner from "../../components/ui/LoadingSpinner";
import ErrorState from "../../components/ui/ErrorState";

const chartColors = [
  "#267653",
  "#70A987",
  "#E5A94D",
  "#D96C6C",
  "#7B8CCB",
];

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);

const formatMonth = (month: string) =>
  new Date(`${month}T00:00:00`).toLocaleDateString("en-IN", {
    month: "short",
    year: "2-digit",
  });

function DashboardPage() {
  const { user } = useAuth();

  const [analytics, setAnalytics] =
    useState<AnalyticsResponse | null>(null);

  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filterError, setFilterError] = useState("");

  const isAdmin =
    user?.roles?.includes("Super Administrator") ?? false;

  // Load dashboard analytics
  const loadAnalytics = async (
    fromDate?: string,
    toDate?: string
  ) => {
    try {
      setLoading(true);
      setError("");

      const response = await getDashboardAnalytics(
        fromDate,
        toDate
      );

      setAnalytics(response);
    } catch (err) {
      console.error("Dashboard analytics error:", err);
      setError(
        "Unable to load dashboard analytics. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // Apply selected date filters
  const handleApplyFilters = () => {
    if (
      startDate &&
      endDate &&
      startDate > endDate
    ) {
      setFilterError(
        "Start date cannot be later than end date."
      );
      return;
    }

    setFilterError("");

    loadAnalytics(
      startDate || undefined,
      endDate || undefined
    );
  };

  // Clear date filters
  const handleClearFilters = () => {
    setStartDate("");
    setEndDate("");
    setFilterError("");
    loadAnalytics();
  };

  useEffect(() => {
    if (isAdmin) {
      loadAnalytics();
    } else {
      setLoading(false);
    }
  }, [isAdmin]);

  const fullName =
    `${user?.first_name ?? ""} ${user?.last_name ?? ""}`.trim() ||
    user?.username ||
    "User";

  const today = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  if (!isAdmin) {
    return (
      <DashboardLayout>
        <div className="bg-white rounded-2xl border border-[#E3EBE4] p-8 text-center">
          <Activity
            size={40}
            className="mx-auto text-[#267653] mb-4"
          />

          <h2 className="text-xl font-bold text-[#164B36]">
            Welcome to MediCore
          </h2>

          <p className="text-sm text-[#718078] mt-2">
            Your role-specific dashboard will be available here.
          </p>
        </div>
      </DashboardLayout>
    );
  }

  if (loading) {
    return (
      <DashboardLayout>
        <LoadingSpinner
          message="Loading hospital analytics..."
          fullScreen={false}
        />
      </DashboardLayout>
    );
  }

  if (error || !analytics) {
    return (
      <DashboardLayout>
        <ErrorState
          title="Dashboard unavailable"
          message={error || "No analytics data available."}
          onRetry={() =>
            loadAnalytics(
              startDate || undefined,
              endDate || undefined
            )
          }
        />
      </DashboardLayout>
    );
  }

  const data = analytics.data;

  const statistics = [
    {
      title: "Total Patients",
      value: data.patients.total_patients.toLocaleString("en-IN"),
      description: `${data.patients.active_patients} active patients`,
      icon: Users,
      color: "bg-emerald-100 text-emerald-700",
    },
    {
      title: "Appointments",
      value: data.appointments.total_appointments.toLocaleString("en-IN"),
      description: `${data.appointments.today_appointments} scheduled today`,
      icon: CalendarDays,
      color: "bg-blue-100 text-blue-700",
    },
    {
      title: "Doctors",
      value: data.staff.total_doctors.toLocaleString("en-IN"),
      description: `${data.staff.available_doctors} available`,
      icon: Stethoscope,
      color: "bg-purple-100 text-purple-700",
    },
    {
      title: "Net Revenue",
      value: formatCurrency(data.billing.net_collected_amount),
      description: `${formatCurrency(data.billing.outstanding_balance)} outstanding`,
      icon: IndianRupee,
      color: "bg-amber-100 text-amber-700",
    },
  ];

  const appointmentChartData =
    data.trends.monthly_appointments.map((item) => ({
      month: formatMonth(item.month),
      appointments: item.total,
    }));

  const revenueChartData =
    data.trends.monthly_revenue.map((item) => ({
      month: formatMonth(item.month),
      revenue: item.total,
    }));

  const appointmentStatusData = Object.entries(
    data.appointments.appointment_status
  ).map(([name, value]) => ({
    name: name.replaceAll("_", " "),
    value,
  }));

  const modules = [
    {
      title: "Medical Records",
      value: data.medical_records.total_medical_records,
      description: "Total medical records",
      icon: FileText,
    },
    {
      title: "Laboratory",
      value: data.laboratory.total_orders,
      description: "Laboratory orders",
      icon: FlaskConical,
    },
    {
      title: "Pharmacy",
      value: data.pharmacy.total_medicines,
      description: "Registered medicines",
      icon: Pill,
    },
    {
      title: "Inpatient",
      value: data.inpatient.currently_admitted,
      description: "Currently admitted",
      icon: BedDouble,
    },
  ];

  return (
    <DashboardLayout>
      <div className="space-y-8">

        {/* Welcome */}
        <section className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <p className="text-sm text-[#718078] mb-2">
              {today}
            </p>

            <h1 className="text-2xl md:text-3xl font-bold text-[#164B36]">
              Welcome back, {fullName}! 👋
            </h1>

            <p className="text-sm text-[#718078] mt-2">
              Here's your hospital's live operational overview.
            </p>
          </div>

          <button
            onClick={() =>
              loadAnalytics(
                startDate || undefined,
                endDate || undefined
              )
            }
            className="flex items-center justify-center gap-2 bg-[#164B36] hover:bg-[#267653] text-white px-4 py-3 rounded-xl text-sm font-medium transition"
          >
            <RefreshCw size={16} />
            Refresh Analytics
          </button>
        </section>

        {/* Date Range Filters */}
        <Card
          title="Analytics Date Filters"
          subtitle="Select a date range to filter hospital analytics"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-4">

            <div>
              <label className="block text-sm font-medium text-[#26352D] mb-2">
                Start Date
              </label>

              <input
                type="date"
                value={startDate}
                max={endDate || undefined}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setFilterError("");
                }}
                className="w-full border border-[#DCEBDD] rounded-xl px-4 py-3 text-sm text-[#26352D] focus:outline-none focus:ring-2 focus:ring-[#70A987]"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[#26352D] mb-2">
                End Date
              </label>

              <input
                type="date"
                value={endDate}
                min={startDate || undefined}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  setFilterError("");
                }}
                className="w-full border border-[#DCEBDD] rounded-xl px-4 py-3 text-sm text-[#26352D] focus:outline-none focus:ring-2 focus:ring-[#70A987]"
              />
            </div>

          </div>

          {filterError && (
            <p className="text-sm text-red-600 mt-3">
              {filterError}
            </p>
          )}

          <div className="flex flex-wrap gap-3 mt-5">

            <button
              onClick={handleApplyFilters}
              className="flex items-center gap-2 bg-[#164B36] hover:bg-[#267653] text-white px-5 py-3 rounded-xl text-sm font-medium transition"
            >
              <Filter size={16} />
              Apply Filters
            </button>

            <button
              onClick={handleClearFilters}
              className="flex items-center gap-2 border border-[#DCEBDD] hover:bg-[#F1F7F1] text-[#164B36] px-5 py-3 rounded-xl text-sm font-medium transition"
            >
              <X size={16} />
              Clear Filters
            </button>

          </div>
        </Card>

        {/* Active Date Range */}
        {(startDate || endDate) && (
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 bg-[#DCEBDD] border border-[#C5DDC9] rounded-xl p-4">
            <CalendarDays
              size={22}
              className="text-[#164B36]"
            />

            <div>
              <p className="text-sm font-semibold text-[#164B36]">
                Filtered Analytics
              </p>

              <p className="text-sm text-[#456B54]">
                Reporting period:{" "}
                {startDate || "Beginning"} to{" "}
                {endDate || "Present"}
              </p>
            </div>
          </div>
        )}


        {/* Statistics */}
        <section>
          <h2 className="text-lg font-bold text-[#26352D] mb-4">
            Hospital Overview
          </h2>

          <div className="grid grid-cols-1 min-[480px]:grid-cols-2 xl:grid-cols-4 gap-4 lg:gap-5">
            {statistics.map((item) => {
              const Icon = item.icon;

              return (
                <Card key={item.title} padding="lg">
                  <div className="flex items-center justify-between">
                    <div
                      className={`w-12 h-12 rounded-xl flex items-center justify-center ${item.color}`}
                    >
                      <Icon size={23} />
                    </div>

                    <Activity
                      size={18}
                      className="text-[#A0AEA5]"
                    />
                  </div>

                  <p className="text-sm text-[#718078] mt-5">
                    {item.title}
                  </p>

                  <h3 className="text-2xl font-bold text-[#26352D] mt-1 break-words">
                    {item.value}
                  </h3>

                  <p className="text-xs text-[#718078] mt-2">
                    {item.description}
                  </p>
                </Card>
              );
            })}
          </div>
        </section>

        {/* Appointment and revenue charts */}
        <section className="grid grid-cols-1 xl:grid-cols-2 gap-6">

          <Card
            title="Monthly Appointments"
            subtitle="Appointment activity over recent months"
          >
            {appointmentChartData.length > 0 ? (
              <div className="h-72 mt-4">
                <ResponsiveContainer width="100%" height="100%">
                  
<BarChart
  data={appointmentChartData}
  margin={{ top: 15, right: 15, left: 0, bottom: 5 }}
>
  <CartesianGrid
    stroke="#E5EEE6"
    strokeDasharray="4 4"
    vertical={false}
  />

  <XAxis
    dataKey="month"
    tick={{ fill: "#718078", fontSize: 12 }}
    axisLine={{ stroke: "#DCEBDD" }}
    tickLine={false}
  />

  <YAxis
    allowDecimals={false}
    tick={{ fill: "#718078", fontSize: 12 }}
    axisLine={false}
    tickLine={false}
    width={35}
  />

  <Tooltip
    cursor={{ fill: "#F1F7F1" }}
    contentStyle={{
      backgroundColor: "#FFFFFF",
      border: "1px solid #DCEBDD",
      borderRadius: "12px",
      padding: "12px",
      boxShadow: "0 4px 12px rgba(22, 75, 54, 0.08)",
    }}
    labelStyle={{
      color: "#164B36",
      fontWeight: 600,
      marginBottom: "5px",
    }}
    formatter={(value) => [
      `${Number(value).toLocaleString("en-IN")} appointments`,
      "Total",
    ]}
  />

  <Bar
    dataKey="appointments"
    name="Appointments"
    fill="#267653"
    radius={[7, 7, 0, 0]}
    maxBarSize={55}
  />
</BarChart>

                </ResponsiveContainer>
              </div>
            ) : (
              <p className="text-sm text-[#718078] text-center py-16">
                No monthly appointment trend data available yet.
              </p>
            )}
          </Card>

          <Card
            title="Monthly Revenue"
            subtitle="Revenue collected across recent months"
          >
            {revenueChartData.length > 0 ? (
              <div className="h-72 mt-4">
                <ResponsiveContainer width="100%" height="100%">
                  
<BarChart
  data={revenueChartData}
  margin={{ top: 15, right: 15, left: 5, bottom: 5 }}
>
  <CartesianGrid
    stroke="#E5EEE6"
    strokeDasharray="4 4"
    vertical={false}
  />

  <XAxis
    dataKey="month"
    tick={{ fill: "#718078", fontSize: 12 }}
    axisLine={{ stroke: "#DCEBDD" }}
    tickLine={false}
  />

  <YAxis
    tick={{ fill: "#718078", fontSize: 12 }}
    axisLine={false}
    tickLine={false}
    width={75}
    tickFormatter={(value) =>
      `₹${Number(value).toLocaleString("en-IN")}`
    }
  />

  <Tooltip
    cursor={{ fill: "#F1F7F1" }}
    contentStyle={{
      backgroundColor: "#FFFFFF",
      border: "1px solid #DCEBDD",
      borderRadius: "12px",
      padding: "12px",
      boxShadow: "0 4px 12px rgba(22, 75, 54, 0.08)",
    }}
    labelStyle={{
      color: "#164B36",
      fontWeight: 600,
      marginBottom: "5px",
    }}
    formatter={(value) => [
      formatCurrency(Number(value)),
      "Revenue",
    ]}
  />

  <Bar
    dataKey="revenue"
    name="Revenue"
    fill="#70A987"
    radius={[7, 7, 0, 0]}
    maxBarSize={55}
  />
</BarChart>

                </ResponsiveContainer>
              </div>
            ) : (
              <p className="text-sm text-[#718078] text-center py-16">
                No monthly revenue data available yet.
              </p>
            )}
          </Card>

        </section>

        {/* Appointment status and today's queue */}
        <section className="grid grid-cols-1 xl:grid-cols-2 gap-6">

          <Card
            title="Appointment Status"
            subtitle="Distribution of appointment statuses"
          >
            {appointmentStatusData.length > 0 ? (
              <div className="h-72 mt-4">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
  data={appointmentStatusData}
  dataKey="count"
  nameKey="status"
  cx="50%"
  cy="50%"
  outerRadius={105}
  innerRadius={65}
  paddingAngle={3}
  label={({ name, percent }: {
  name?: string;
  percent?: number;
}) => `${name ?? ""}: ${((percent ?? 0) * 100).toFixed(0)}%`}
  labelLine={{ stroke: "#A8B8AC" }}
>
  {appointmentStatusData.map((entry, index) => (
    <Cell
      key={`appointment-status-${entry.name}`}
      fill={chartColors[index % chartColors.length]}
    />
  ))}
</Pie>

                    <Tooltip
  contentStyle={{
    backgroundColor: "#FFFFFF",
    border: "1px solid #DCEBDD",
    borderRadius: "12px",
    padding: "12px",
    boxShadow: "0 4px 12px rgba(22, 75, 54, 0.08)",
  }}
  formatter={(value) => [
    `${Number(value).toLocaleString("en-IN")} appointments`,
    "Total",
  ]}
  labelStyle={{
    color: "#164B36",
    fontWeight: 600,
  }}
/>
                    <Legend
  verticalAlign="bottom"
  height={45}
  iconType="circle"
  iconSize={9}
  wrapperStyle={{
    fontSize: "12px",
    color: "#52665A",
    paddingTop: "12px",
  }}
/>
                  </PieChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <p className="text-sm text-[#718078] text-center py-16">
                No appointment status data available.
              </p>
            )}
          </Card>

          <Card
            title="Today's Queue"
            subtitle="Current patient queue overview"
          >
            <div className="grid grid-cols-2 gap-4 mt-5">
              {[
                {
                  label: "Waiting",
                  value: data.appointments.today_queue.waiting,
                  color: "bg-amber-50 text-amber-700",
                },
                {
                  label: "Called",
                  value: data.appointments.today_queue.called,
                  color: "bg-blue-50 text-blue-700",
                },
                {
                  label: "In Consultation",
                  value: data.appointments.today_queue.in_consultation,
                  color: "bg-purple-50 text-purple-700",
                },
                {
                  label: "Completed",
                  value: data.appointments.today_queue.completed,
                  color: "bg-emerald-50 text-emerald-700",
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className={`rounded-xl p-5 ${item.color}`}
                >
                  <p className="text-sm font-medium">
                    {item.label}
                  </p>

                  <p className="text-3xl font-bold mt-2">
                    {item.value}
                  </p>
                </div>
              ))}
            </div>
          </Card>

        </section>

        {/* Module overview */}
        <section>
          <h2 className="text-lg font-bold text-[#26352D] mb-4">
            Module Overview
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
            {modules.map((module) => {
              const Icon = module.icon;

              return (
                <Card key={module.title} padding="lg">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-[#DCEBDD] text-[#164B36] flex items-center justify-center">
                      <Icon size={21} />
                    </div>

                    <div>
                      <p className="text-sm font-semibold text-[#26352D]">
                        {module.title}
                      </p>

                      <p className="text-xs text-[#718078]">
                        {module.description}
                      </p>
                    </div>
                  </div>

                  <p className="text-2xl font-bold text-[#164B36] mt-5">
                    {module.value}
                  </p>
                </Card>
              );
            })}
          </div>
        </section>

        {/* Additional operational summary */}
        <Card
          title="Hospital Operations Summary"
          subtitle="Additional information from connected modules"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mt-3">

            <div className="p-4 rounded-xl bg-[#F1F7F1]">
              <ClipboardList
                size={20}
                className="text-[#267653]"
              />

              <p className="text-xs text-[#718078] mt-3">
                Total Departments
              </p>

              <p className="text-xl font-bold text-[#164B36]">
                {data.staff.total_departments}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-[#F1F7F1]">
              <BedDouble
                size={20}
                className="text-[#267653]"
              />

              <p className="text-xs text-[#718078] mt-3">
                Available Beds
              </p>

              <p className="text-xl font-bold text-[#164B36]">
                {data.inpatient.available_beds}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-[#F1F7F1]">
              <IndianRupee
                size={20}
                className="text-[#267653]"
              />

              <p className="text-xs text-[#718078] mt-3">
                Overdue Billing
              </p>

              <p className="text-xl font-bold text-[#164B36]">
                {formatCurrency(data.billing.overdue_amount)}
              </p>
            </div>

          </div>
        </Card>

      </div>
    </DashboardLayout>
  );
}

export default DashboardPage;
