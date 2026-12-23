
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";

import {
  Activity,
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle,
  ClipboardList,
  CreditCard,
  FileText,
  Plus,
  RefreshCw,
  Receipt,
  Search,
  Wallet,
} from "lucide-react";

import DashboardLayout from "../../components/layout/DashboardLayout";
import { useAuth } from "../../context/AuthContext";
import { USER_ROLES } from "../../utils/roles";

import type {
  BillingDashboard,
  ChargeType,
  Invoice,
  InvoiceItemPayload,
  InvoiceStatus,
  Payment,
  PaymentMethod,
  Refund,
  ServicePrice,
} from "../../types/billing";

import {
  addInvoiceItem,
  createInvoice,
  createPayment,
  createRefund,
  createServicePrice,
  deleteInvoiceItem,
  getBillingDashboard,
  getInvoices,
  getPayments,
  getPaymentTransactions,
  getRefunds,
  getServicePrices,
  issueInvoice,
  processRefund,
  updateServicePrice,
} from "../../services/billingService";

const currency = (value: string | number | null | undefined) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value ?? 0));

const dateLabel = (value: string | null | undefined) =>
  value
    ? new Date(value).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : "—";

const today = () => new Date().toISOString().slice(0, 10);

const chargeTypes: ChargeType[] = [
  "CONSULTATION",
  "LABORATORY",
  "PHARMACY",
  "PROCEDURE",
  "BED",
  "OTHER",
];

const paymentMethods: PaymentMethod[] = [
  "CASH",
  "CARD",
  "UPI",
  "ONLINE",
  "INSURANCE",
  "OTHER",
];

type Tab =
  | "overview"
  | "invoices"
  | "services"
  | "payments"
  | "transactions"
  | "refunds";

function StatusBadge({ children }: { children: ReactNode }) {
  const value = String(children).toUpperCase();

  let color = "bg-slate-100 text-slate-700";

  if (["PAID", "SUCCESS", "PROCESSED"].includes(value)) {
    color = "bg-green-100 text-green-800";
  } else if (
    ["ISSUED", "PENDING", "PARTIALLY_PAID", "PARTIALLY_REFUNDED"].includes(value)
  ) {
    color = "bg-amber-100 text-amber-800";
  } else if (
    ["CANCELLED", "FAILED", "REJECTED", "REFUNDED"].includes(value)
  ) {
    color = "bg-red-100 text-red-700";
  }

  return (
    <span className={"inline-flex rounded-full px-3 py-1 text-xs font-semibold " + color}>
      {value.replaceAll("_", " ")}
    </span>
  );
}

function MetricCard({
  title,
  value,
  icon: Icon,
  description,
}: {
  title: string;
  value: string;
  icon: typeof Wallet;
  description?: string;
}) {
  return (
    <div className="rounded-2xl border border-green-100 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <div className="rounded-xl bg-green-50 p-3 text-[#267653]">
          <Icon size={21} />
        </div>
      </div>
      <p className="mt-4 text-2xl font-bold text-[#164B36]">{value}</p>
      {description && (
        <p className="mt-1 text-xs text-slate-500">{description}</p>
      )}
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium text-slate-700">{label}</span>
      {children}
    </label>
  );
}

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-green-600 focus:ring-2 focus:ring-green-100";

function BillingPage() {
  const { user } = useAuth();
  const roles = user?.roles ?? [];

  const isAdmin = roles.includes(USER_ROLES.SUPER_ADMIN);
  const isAccountant = roles.includes(USER_ROLES.ACCOUNTANT);
  const isReceptionist = roles.includes(USER_ROLES.RECEPTIONIST);
  const isBillingStaff = isAdmin || isAccountant || isReceptionist;
  const canManageInvoices = isBillingStaff;
  const canManagePrices = isAdmin || isAccountant;
  const canManageRefunds = isAdmin || isAccountant;

  const [activeTab, setActiveTab] = useState<Tab>("overview");
  const [dashboard, setDashboard] = useState<BillingDashboard | null>(null);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [servicePrices, setServicePrices] = useState<ServicePrice[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [refunds, setRefunds] = useState<Refund[]>([]);
  const [transactions, setTransactions] = useState<
    Awaited<ReturnType<typeof getPaymentTransactions>>
  >([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [selectedInvoice, setSelectedInvoice] = useState<number | null>(null);

  const [showInvoiceForm, setShowInvoiceForm] = useState(false);
  const [showItemForm, setShowItemForm] = useState(false);
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [showRefundForm, setShowRefundForm] = useState(false);
  const [showServiceForm, setShowServiceForm] = useState(false);

  const [invoiceForm, setInvoiceForm] = useState({
    patient: "",
    appointment: "",
    invoice_date: today(),
    due_date: today(),
    notes: "",
  });

  const [itemForm, setItemForm] = useState({
    service_price: "",
    charge_type: "CONSULTATION" as ChargeType,
    description: "",
    quantity: "1",
    unit_price: "",
    discount_amount: "0",
    tax_rate: "0",
  });

  const [paymentForm, setPaymentForm] = useState({
    invoice: "",
    amount: "",
    payment_method: "CASH" as PaymentMethod,
    transaction_reference: "",
    notes: "",
  });

  const [refundForm, setRefundForm] = useState({
    payment: "",
    amount: "",
    reason: "",
  });

  const [serviceForm, setServiceForm] = useState({
    id: 0,
    name: "",
    code: "",
    charge_type: "CONSULTATION" as ChargeType,
    description: "",
    unit_price: "",
    tax_rate: "0",
    is_active: true,
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    const results = await Promise.allSettled([
      getInvoices(),
      getServicePrices(),
      getPayments(),
      canManageInvoices ? getBillingDashboard() : Promise.resolve(null),
      canManageRefunds ? getRefunds() : Promise.resolve([]),
      isBillingStaff
        ? getPaymentTransactions()
        : Promise.resolve([]),
    ]);

    if (results[0].status === "fulfilled") {
      setInvoices(results[0].value);
    } else {
      setError("Unable to load invoices. Please check your billing access.");
    }

    if (results[1].status === "fulfilled") {
      setServicePrices(results[1].value);
    }

    if (results[2].status === "fulfilled") {
      setPayments(results[2].value);
    }

    if (results[3].status === "fulfilled") {
      setDashboard(results[3].value);
    }

    if (results[4].status === "fulfilled") {
      setRefunds(results[4].value);
    }

    if (results[5].status === "fulfilled") {
      setTransactions(results[5].value);
    }

    setLoading(false);
  }, [canManageInvoices, canManageRefunds, isBillingStaff]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filteredInvoices = useMemo(() => {
    return invoices.filter((invoice) => {
      const matchesSearch =
        invoice.invoice_number.toLowerCase().includes(search.toLowerCase()) ||
        String(invoice.patient).includes(search);

      const matchesStatus =
        statusFilter === "ALL" || invoice.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [invoices, search, statusFilter]);

  const selectedInvoiceData = invoices.find(
    (invoice) => invoice.id === selectedInvoice
  );

  const availableInvoices = invoices.filter(
    (invoice) =>
      invoice.status === "ISSUED" ||
      invoice.status === "PARTIALLY_PAID"
  );

  const availableRefundPayments = payments.filter(
    (payment) =>
      payment.status === "SUCCESS" ||
      payment.status === "PARTIALLY_REFUNDED"
  );

  const showMessage = (message: string) => {
    setSuccess(message);
    setError("");
  };

  const showError = (message: string) => {
    setError(message);
    setSuccess("");
  };

  const handleCreateInvoice = async (event: FormEvent) => {
    event.preventDefault();

    if (Number(invoiceForm.patient) <= 0) {
      showError("Enter a valid patient ID.");
      return;
    }

    if (invoiceForm.due_date < invoiceForm.invoice_date) {
      showError("Due date cannot be earlier than invoice date.");
      return;
    }

    setSaving(true);

    try {
      const invoice = await createInvoice({
        patient: Number(invoiceForm.patient),
        appointment: invoiceForm.appointment
          ? Number(invoiceForm.appointment)
          : null,
        invoice_date: invoiceForm.invoice_date,
        due_date: invoiceForm.due_date,
        notes: invoiceForm.notes,
      });

      setSelectedInvoice(invoice.id);
      setShowInvoiceForm(false);
      setInvoiceForm({
        patient: "",
        appointment: "",
        invoice_date: today(),
        due_date: today(),
        notes: "",
      });

      showMessage("Draft invoice " + invoice.invoice_number + " created.");
      await loadData();
      setActiveTab("invoices");
    } catch (err: any) {
      showError(
        err.response?.data?.detail ||
        JSON.stringify(err.response?.data || "Unable to create invoice.")
      );
    } finally {
      setSaving(false);
    }
  };

  const handleAddItem = async (event: FormEvent) => {
    event.preventDefault();

    if (!selectedInvoice) return;

    setSaving(true);

    try {
      const payload: InvoiceItemPayload = {
        service_price: itemForm.service_price
          ? Number(itemForm.service_price)
          : null,
        charge_type: itemForm.charge_type,
        description: itemForm.description,
        quantity: Number(itemForm.quantity),
        unit_price: Number(itemForm.unit_price),
        discount_amount: Number(itemForm.discount_amount),
        tax_rate: Number(itemForm.tax_rate),
      };

      await addInvoiceItem(selectedInvoice, payload);

      setShowItemForm(false);
      setItemForm({
        service_price: "",
        charge_type: "CONSULTATION",
        description: "",
        quantity: "1",
        unit_price: "",
        discount_amount: "0",
        tax_rate: "0",
      });

      showMessage("Invoice item added successfully.");
      await loadData();
    } catch (err: any) {
      showError(
        err.response?.data?.detail ||
        JSON.stringify(err.response?.data || "Unable to add invoice item.")
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteItem = async (
    invoiceId: number,
    itemId: number
  ) => {
    if (!window.confirm("Delete this invoice item?")) return;

    try {
      await deleteInvoiceItem(invoiceId, itemId);
      showMessage("Invoice item deleted.");
      await loadData();
    } catch (err: any) {
      showError(
        err.response?.data?.detail ||
        "Unable to delete invoice item."
      );
    }
  };

  const handleIssueInvoice = async (invoice: Invoice) => {
    if (!window.confirm("Issue invoice " + invoice.invoice_number + "?")) {
      return;
    }

    try {
      await issueInvoice(invoice.id);
      showMessage("Invoice issued successfully.");
      await loadData();
    } catch (err: any) {
      showError(
        err.response?.data?.error ||
        err.response?.data?.detail ||
        "Unable to issue invoice."
      );
    }
  };

  const handleCreatePayment = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);

    try {
      await createPayment({
        invoice: Number(paymentForm.invoice),
        amount: Number(paymentForm.amount),
        payment_method: paymentForm.payment_method,
        transaction_reference: paymentForm.transaction_reference,
        notes: paymentForm.notes,
        idempotency_key:
          "MEDICORE-" +
          Date.now().toString() +
          "-" +
          Math.random().toString(36).slice(2, 8),
      });

      setShowPaymentForm(false);
      setPaymentForm({
        invoice: "",
        amount: "",
        payment_method: "CASH",
        transaction_reference: "",
        notes: "",
      });

      showMessage("Payment recorded successfully.");
      await loadData();
    } catch (err: any) {
      showError(
        err.response?.data?.detail ||
        JSON.stringify(err.response?.data || "Unable to record payment.")
      );
    } finally {
      setSaving(false);
    }
  };

  const handleCreateRefund = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);

    try {
      await createRefund({
        payment: Number(refundForm.payment),
        amount: Number(refundForm.amount),
        reason: refundForm.reason,
      });

      setShowRefundForm(false);
      setRefundForm({ payment: "", amount: "", reason: "" });

      showMessage("Refund request created and is awaiting processing.");
      await loadData();
    } catch (err: any) {
      showError(
        err.response?.data?.detail ||
        JSON.stringify(err.response?.data || "Unable to create refund.")
      );
    } finally {
      setSaving(false);
    }
  };

  const handleProcessRefund = async (refund: Refund) => {
    if (!window.confirm("Process refund " + refund.refund_number + "?")) {
      return;
    }

    try {
      await processRefund(refund.id);
      showMessage("Refund processed successfully.");
      await loadData();
    } catch (err: any) {
      showError(
        err.response?.data?.detail ||
        "Unable to process refund."
      );
    }
  };

  const handleSaveService = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);

    try {
      const payload = {
        name: serviceForm.name,
        code: serviceForm.code,
        charge_type: serviceForm.charge_type,
        description: serviceForm.description,
        unit_price: Number(serviceForm.unit_price),
        tax_rate: Number(serviceForm.tax_rate),
        is_active: serviceForm.is_active,
      };

      if (serviceForm.id) {
        await updateServicePrice(serviceForm.id, payload);
        showMessage("Service price updated.");
      } else {
        await createServicePrice(payload);
        showMessage("Service price created.");
      }

      setShowServiceForm(false);
      setServiceForm({
        id: 0,
        name: "",
        code: "",
        charge_type: "CONSULTATION",
        description: "",
        unit_price: "",
        tax_rate: "0",
        is_active: true,
      });

      await loadData();
    } catch (err: any) {
      showError(
        err.response?.data?.detail ||
        JSON.stringify(err.response?.data || "Unable to save service price.")
      );
    } finally {
      setSaving(false);
    }
  };

  const tabs: { id: Tab; label: string; icon: typeof FileText }[] = [
    { id: "overview", label: "Overview", icon: Activity },
    { id: "invoices", label: "Invoices", icon: FileText },
    { id: "services", label: "Service Prices", icon: ClipboardList },
    { id: "payments", label: "Payments", icon: CreditCard },
    { id: "transactions", label: "Transactions", icon: Receipt },
    { id: "refunds", label: "Refunds", icon: ArrowDownLeft },
  ];

  const visibleTabs = tabs.filter((tab) => {
    if (tab.id === "overview") return canManageInvoices;
    if (tab.id === "services") return true;
    if (tab.id === "transactions") return isBillingStaff;
    if (tab.id === "refunds") return canManageRefunds;
    return true;
  });

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold text-green-700">
              FINANCE MANAGEMENT
            </p>
            <h1 className="mt-1 text-3xl font-bold text-[#164B36]">
              Billing & Payments
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Manage invoices, payments, service charges and refunds.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void loadData()}
              className="inline-flex items-center gap-2 rounded-xl border border-green-200 bg-white px-4 py-2.5 text-sm font-semibold text-[#164B36] hover:bg-green-50"
            >
              <RefreshCw size={16} />
              Refresh
            </button>

            {canManageInvoices && (
              <button
                type="button"
                onClick={() => setShowInvoiceForm(true)}
                className="inline-flex items-center gap-2 rounded-xl bg-[#267653] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#164B36]"
              >
                <Plus size={17} />
                Create Invoice
              </button>
            )}
          </div>
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="flex items-start gap-2 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">
            <CheckCircle size={18} className="mt-0.5 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        <div className="flex gap-2 overflow-x-auto border-b border-green-100 pb-2">
          {visibleTabs.map((tab) => {
            const Icon = tab.icon;

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={
                  "inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition " +
                  (activeTab === tab.id
                    ? "bg-[#164B36] text-white"
                    : "text-slate-600 hover:bg-green-50 hover:text-[#164B36]")
                }
              >
                <Icon size={16} />
                {tab.label}
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="rounded-2xl border border-green-100 bg-white p-12 text-center">
            <RefreshCw className="mx-auto animate-spin text-green-700" size={28} />
            <p className="mt-3 text-sm text-slate-500">
              Loading billing information...
            </p>
          </div>
        ) : (
          <>
            {activeTab === "overview" && (
              <div className="space-y-6">
                {dashboard ? (
                  <>
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                      <MetricCard
                        title="Total Invoices"
                        value={String(dashboard.invoice_summary.total_invoices ?? 0)}
                        icon={FileText}
                        description="All recorded invoices"
                      />
                      <MetricCard
                        title="Total Billed"
                        value={currency(dashboard.invoice_summary.total_billed)}
                        icon={Receipt}
                        description="Excludes cancelled invoices"
                      />
                      <MetricCard
                        title="Outstanding Balance"
                        value={currency(dashboard.invoice_summary.outstanding)}
                        icon={Wallet}
                        description="Unpaid invoice balance"
                      />
                      <MetricCard
                        title="Net Collections"
                        value={currency(dashboard.net_collections)}
                        icon={ArrowUpRight}
                        description="Collections after refunds"
                      />
                    </div>

                    <div className="grid gap-4 lg:grid-cols-3">
                      <div className="rounded-2xl border border-green-100 bg-white p-5">
                        <h3 className="font-bold text-[#164B36]">
                          Invoice Status
                        </h3>
                        <div className="mt-4 space-y-3 text-sm">
                          {(
                            [
                              ["Draft", dashboard.invoice_summary.draft],
                              ["Issued", dashboard.invoice_summary.issued],
                              ["Partially Paid", dashboard.invoice_summary.partially_paid],
                              ["Paid", dashboard.invoice_summary.paid],
                              ["Cancelled", dashboard.invoice_summary.cancelled],
                            ] as [string, number][]
                          ).map(([label, value]) => (
                            <div key={label} className="flex justify-between">
                              <span className="text-slate-500">{label}</span>
                              <strong className="text-[#164B36]">{value ?? 0}</strong>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="rounded-2xl border border-green-100 bg-white p-5">
                        <h3 className="font-bold text-[#164B36]">
                          Payment Summary
                        </h3>
                        <p className="mt-5 text-2xl font-bold text-[#164B36]">
                          {currency(dashboard.payment_summary.gross_collections)}
                        </p>
                        <p className="mt-1 text-sm text-slate-500">
                          Gross collections
                        </p>
                        <div className="mt-5 flex justify-between border-t border-slate-100 pt-4 text-sm">
                          <span className="text-slate-500">Payments</span>
                          <strong>{dashboard.payment_summary.payment_count ?? 0}</strong>
                        </div>
                      </div>

                      <div className="rounded-2xl border border-green-100 bg-white p-5">
                        <h3 className="font-bold text-[#164B36]">
                          Refund Summary
                        </h3>
                        <p className="mt-5 text-2xl font-bold text-[#164B36]">
                          {currency(dashboard.refund_summary.total_refunded)}
                        </p>
                        <p className="mt-1 text-sm text-slate-500">
                          Total processed refunds
                        </p>
                        <div className="mt-5 flex justify-between border-t border-slate-100 pt-4 text-sm">
                          <span className="text-slate-500">Refunds</span>
                          <strong>{dashboard.refund_summary.refund_count ?? 0}</strong>
                        </div>
                      </div>
                    </div>

                    <div className="grid gap-5 xl:grid-cols-2">
                      <div className="overflow-hidden rounded-2xl border border-green-100 bg-white">
                        <div className="border-b border-green-50 px-5 py-4">
                          <h3 className="font-bold text-[#164B36]">
                            Recent Invoices
                          </h3>
                        </div>
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-sm">
                            <thead className="bg-green-50 text-slate-600">
                              <tr>
                                <th className="px-4 py-3">Invoice</th>
                                <th className="px-4 py-3">Patient ID</th>
                                <th className="px-4 py-3">Total</th>
                                <th className="px-4 py-3">Status</th>
                              </tr>
                            </thead>
                            <tbody>
                              {dashboard.recent_invoices.map((invoice) => (
                                <tr key={invoice.id} className="border-t border-slate-100">
                                  <td className="px-4 py-3 font-semibold text-[#164B36]">
                                    {invoice.invoice_number}
                                  </td>
                                  <td className="px-4 py-3">{invoice.patient}</td>
                                  <td className="px-4 py-3">
                                    {currency(invoice.total_amount)}
                                  </td>
                                  <td className="px-4 py-3">
                                    <StatusBadge>{invoice.status}</StatusBadge>
                                  </td>
                                </tr>
                              ))}
                              {dashboard.recent_invoices.length === 0 && (
                                <tr>
                                  <td colSpan={4} className="px-4 py-8 text-center text-slate-400">
                                    No invoices available.
                                  </td>
                                </tr>
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>

                      <div className="overflow-hidden rounded-2xl border border-green-100 bg-white">
                        <div className="border-b border-green-50 px-5 py-4">
                          <h3 className="font-bold text-[#164B36]">
                            Recent Payments
                          </h3>
                        </div>
                        <div className="overflow-x-auto">
                          <table className="w-full text-left text-sm">
                            <thead className="bg-green-50 text-slate-600">
                              <tr>
                                <th className="px-4 py-3">Payment</th>
                                <th className="px-4 py-3">Invoice ID</th>
                                <th className="px-4 py-3">Amount</th>
                                <th className="px-4 py-3">Status</th>
                              </tr>
                            </thead>
                            <tbody>
                              {dashboard.recent_payments.map((payment) => (
                                <tr key={payment.id} className="border-t border-slate-100">
                                  <td className="px-4 py-3 font-semibold text-[#164B36]">
                                    {payment.payment_number}
                                  </td>
                                  <td className="px-4 py-3">{payment.invoice}</td>
                                  <td className="px-4 py-3">
                                    {currency(payment.amount)}
                                  </td>
                                  <td className="px-4 py-3">
                                    <StatusBadge>{payment.status}</StatusBadge>
                                  </td>
                                </tr>
                              ))}
                              {dashboard.recent_payments.length === 0 && (
                                <tr>
                                  <td colSpan={4} className="px-4 py-8 text-center text-slate-400">
                                    No payments available.
                                  </td>
                                </tr>
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="rounded-2xl border border-green-100 bg-white p-8 text-center">
                    <Wallet className="mx-auto text-green-700" size={32} />
                    <p className="mt-3 font-semibold text-[#164B36]">
                      Billing overview
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                      Your role can view billing records, but the dashboard is reserved for billing staff.
                    </p>
                  </div>
                )}
              </div>
            )}

            {activeTab === "invoices" && (
              <div className="space-y-4">
                <div className="flex flex-col gap-3 sm:flex-row">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-3 text-slate-400" size={17} />
                    <input
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="Search invoice number or patient ID..."
                      className={inputClass + " pl-10"}
                    />
                  </div>
                  <select
                    value={statusFilter}
                    onChange={(event) => setStatusFilter(event.target.value)}
                    className={inputClass + " sm:w-52"}
                  >
                    <option value="ALL">All statuses</option>
                    {(["DRAFT", "ISSUED", "PARTIALLY_PAID", "PAID", "CANCELLED", "REFUNDED"] as InvoiceStatus[]).map((status) => (
                      <option key={status} value={status}>
                        {status.replaceAll("_", " ")}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="overflow-hidden rounded-2xl border border-green-100 bg-white">
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[850px] text-left text-sm">
                      <thead className="bg-green-50 text-slate-600">
                        <tr>
                          <th className="px-4 py-3">Invoice</th>
                          <th className="px-4 py-3">Patient ID</th>
                          <th className="px-4 py-3">Invoice Date</th>
                          <th className="px-4 py-3">Total</th>
                          <th className="px-4 py-3">Paid</th>
                          <th className="px-4 py-3">Balance</th>
                          <th className="px-4 py-3">Status</th>
                          {canManageInvoices && <th className="px-4 py-3">Actions</th>}
                        </tr>
                      </thead>
                      <tbody>
                        {filteredInvoices.map((invoice) => (
                          <tr key={invoice.id} className="border-t border-slate-100 hover:bg-green-50/40">
                            <td className="px-4 py-3 font-semibold text-[#164B36]">
                              {invoice.invoice_number}
                            </td>
                            <td className="px-4 py-3">{invoice.patient}</td>
                            <td className="px-4 py-3">{dateLabel(invoice.invoice_date)}</td>
                            <td className="px-4 py-3">{currency(invoice.total_amount)}</td>
                            <td className="px-4 py-3">{currency(invoice.paid_amount)}</td>
                            <td className="px-4 py-3 font-semibold">{currency(invoice.balance_due)}</td>
                            <td className="px-4 py-3">
                              <StatusBadge>{invoice.status}</StatusBadge>
                            </td>
                            {canManageInvoices && (
                              <td className="px-4 py-3">
                                <div className="flex flex-wrap gap-2">
                                  <button
                                    type="button"
                                    onClick={() => setSelectedInvoice(invoice.id)}
                                    className="rounded-lg border border-green-200 px-3 py-1.5 text-xs font-semibold text-green-800 hover:bg-green-50"
                                  >
                                    Items
                                  </button>
                                  {invoice.status === "DRAFT" && (
                                    <button
                                      type="button"
                                      onClick={() => void handleIssueInvoice(invoice)}
                                      className="rounded-lg bg-[#267653] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#164B36]"
                                    >
                                      Issue
                                    </button>
                                  )}
                                </div>
                              </td>
                            )}
                          </tr>
                        ))}
                        {filteredInvoices.length === 0 && (
                          <tr>
                            <td colSpan={canManageInvoices ? 8 : 7} className="px-4 py-12 text-center text-slate-400">
                              No invoices found.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {selectedInvoiceData && (
                  <div className="space-y-4 rounded-2xl border border-green-200 bg-white p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="font-bold text-[#164B36]">
                          {selectedInvoiceData.invoice_number} – Invoice Items
                        </h3>
                        <p className="mt-1 text-sm text-slate-500">
                          Patient ID: {selectedInvoiceData.patient}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        {selectedInvoiceData.status === "DRAFT" && canManageInvoices && (
                          <button
                            type="button"
                            onClick={() => setShowItemForm(true)}
                            className="inline-flex items-center gap-2 rounded-xl bg-[#267653] px-3 py-2 text-sm font-semibold text-white"
                          >
                            <Plus size={16} />
                            Add Item
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setSelectedInvoice(null)}
                          className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                        >
                          Close
                        </button>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[650px] text-left text-sm">
                        <thead className="bg-green-50 text-slate-600">
                          <tr>
                            <th className="px-3 py-2">Description</th>
                            <th className="px-3 py-2">Type</th>
                            <th className="px-3 py-2">Qty</th>
                            <th className="px-3 py-2">Unit Price</th>
                            <th className="px-3 py-2">Tax</th>
                            <th className="px-3 py-2">Line Total</th>
                            {selectedInvoiceData.status === "DRAFT" && canManageInvoices && (
                              <th className="px-3 py-2">Action</th>
                            )}
                          </tr>
                        </thead>
                        <tbody>
                          {selectedInvoiceData.items.map((item) => (
                            <tr key={item.id} className="border-t border-slate-100">
                              <td className="px-3 py-3">{item.description}</td>
                              <td className="px-3 py-3">{item.charge_type}</td>
                              <td className="px-3 py-3">{item.quantity}</td>
                              <td className="px-3 py-3">{currency(item.unit_price)}</td>
                              <td className="px-3 py-3">{item.tax_rate}%</td>
                              <td className="px-3 py-3 font-semibold">{currency(item.line_total)}</td>
                              {selectedInvoiceData.status === "DRAFT" && canManageInvoices && (
                                <td className="px-3 py-3">
                                  <button
                                    type="button"
                                    onClick={() => void handleDeleteItem(selectedInvoiceData.id, item.id)}
                                    className="text-xs font-semibold text-red-600 hover:underline"
                                  >
                                    Delete
                                  </button>
                                </td>
                              )}
                            </tr>
                          ))}
                          {selectedInvoiceData.items.length === 0 && (
                            <tr>
                              <td colSpan={7} className="px-3 py-8 text-center text-slate-400">
                                No items added to this invoice.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>

                    <div className="ml-auto grid max-w-sm grid-cols-2 gap-2 border-t border-slate-100 pt-4 text-sm">
                      <span className="text-slate-500">Subtotal</span>
                      <strong className="text-right">{currency(selectedInvoiceData.subtotal)}</strong>
                      <span className="text-slate-500">Discount</span>
                      <strong className="text-right">{currency(selectedInvoiceData.discount_amount)}</strong>
                      <span className="text-slate-500">Tax</span>
                      <strong className="text-right">{currency(selectedInvoiceData.tax_amount)}</strong>
                      <span className="font-bold text-[#164B36]">Total</span>
                      <strong className="text-right text-[#164B36]">{currency(selectedInvoiceData.total_amount)}</strong>
                      <span className="text-slate-500">Balance Due</span>
                      <strong className="text-right">{currency(selectedInvoiceData.balance_due)}</strong>
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === "services" && (
              <div className="overflow-hidden rounded-2xl border border-green-100 bg-white">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-green-50 px-5 py-4">
                  <div>
                    <h3 className="font-bold text-[#164B36]">Service Price Catalogue</h3>
                    <p className="mt-1 text-xs text-slate-500">
                      Consultation, laboratory, pharmacy and other service charges.
                    </p>
                  </div>
                  {canManagePrices && (
                    <button
                      type="button"
                      onClick={() => {
                        setServiceForm({
                          id: 0,
                          name: "",
                          code: "",
                          charge_type: "CONSULTATION",
                          description: "",
                          unit_price: "",
                          tax_rate: "0",
                          is_active: true,
                        });
                        setShowServiceForm(true);
                      }}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#267653] px-4 py-2.5 text-sm font-semibold text-white"
                    >
                      <Plus size={16} />
                      Add Service
                    </button>
                  )}
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[700px] text-left text-sm">
                    <thead className="bg-green-50 text-slate-600">
                      <tr>
                        <th className="px-4 py-3">Service</th>
                        <th className="px-4 py-3">Code</th>
                        <th className="px-4 py-3">Category</th>
                        <th className="px-4 py-3">Unit Price</th>
                        <th className="px-4 py-3">Tax</th>
                        <th className="px-4 py-3">Status</th>
                        {canManagePrices && <th className="px-4 py-3">Action</th>}
                      </tr>
                    </thead>
                    <tbody>
                      {servicePrices.map((service) => (
                        <tr key={service.id} className="border-t border-slate-100">
                          <td className="px-4 py-3 font-semibold text-[#164B36]">
                            {service.name}
                          </td>
                          <td className="px-4 py-3">{service.code}</td>
                          <td className="px-4 py-3">{service.charge_type}</td>
                          <td className="px-4 py-3">{currency(service.unit_price)}</td>
                          <td className="px-4 py-3">{service.tax_rate}%</td>
                          <td className="px-4 py-3">
                            <StatusBadge>{service.is_active ? "ACTIVE" : "INACTIVE"}</StatusBadge>
                          </td>
                          {canManagePrices && (
                            <td className="px-4 py-3">
                              <button
                                type="button"
                                onClick={() => {
                                  setServiceForm({
                                    id: service.id,
                                    name: service.name,
                                    code: service.code,
                                    charge_type: service.charge_type,
                                    description: service.description,
                                    unit_price: String(service.unit_price),
                                    tax_rate: String(service.tax_rate),
                                    is_active: service.is_active,
                                  });
                                  setShowServiceForm(true);
                                }}
                                className="text-xs font-semibold text-green-800 hover:underline"
                              >
                                Edit
                              </button>
                            </td>
                          )}
                        </tr>
                      ))}
                      {servicePrices.length === 0 && (
                        <tr>
                          <td colSpan={canManagePrices ? 7 : 6} className="px-4 py-10 text-center text-slate-400">
                            No service prices found.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTab === "payments" && (
              <div className="space-y-4">
                {canManageInvoices && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => setShowPaymentForm(true)}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#267653] px-4 py-2.5 text-sm font-semibold text-white"
                    >
                      <Plus size={16} />
                      Record Payment
                    </button>
                  </div>
                )}

                <div className="overflow-hidden rounded-2xl border border-green-100 bg-white">
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[750px] text-left text-sm">
                      <thead className="bg-green-50 text-slate-600">
                        <tr>
                          <th className="px-4 py-3">Payment Number</th>
                          <th className="px-4 py-3">Invoice ID</th>
                          <th className="px-4 py-3">Amount</th>
                          <th className="px-4 py-3">Method</th>
                          <th className="px-4 py-3">Date</th>
                          <th className="px-4 py-3">Status</th>
                          {canManageRefunds && <th className="px-4 py-3">Action</th>}
                        </tr>
                      </thead>
                      <tbody>
                        {payments.map((payment) => (
                          <tr key={payment.id} className="border-t border-slate-100">
                            <td className="px-4 py-3 font-semibold text-[#164B36]">
                              {payment.payment_number}
                            </td>
                            <td className="px-4 py-3">{payment.invoice}</td>
                            <td className="px-4 py-3 font-semibold">{currency(payment.amount)}</td>
                            <td className="px-4 py-3">{payment.payment_method}</td>
                            <td className="px-4 py-3">{dateLabel(payment.paid_at)}</td>
                            <td className="px-4 py-3">
                              <StatusBadge>{payment.status}</StatusBadge>
                            </td>
                            {canManageRefunds && (
                              <td className="px-4 py-3">
                                {(payment.status === "SUCCESS" || payment.status === "PARTIALLY_REFUNDED") && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setRefundForm({
                                        payment: String(payment.id),
                                        amount: "",
                                        reason: "",
                                      });
                                      setShowRefundForm(true);
                                    }}
                                    className="text-xs font-semibold text-green-800 hover:underline"
                                  >
                                    Request Refund
                                  </button>
                                )}
                              </td>
                            )}
                          </tr>
                        ))}
                        {payments.length === 0 && (
                          <tr>
                            <td colSpan={canManageRefunds ? 7 : 6} className="px-4 py-10 text-center text-slate-400">
                              No payments found.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "transactions" && (
              <div className="overflow-hidden rounded-2xl border border-green-100 bg-white">
                <div className="border-b border-green-50 px-5 py-4">
                  <h3 className="font-bold text-[#164B36]">Payment Transaction History</h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Read-only transaction audit trail.
                  </p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[750px] text-left text-sm">
                    <thead className="bg-green-50 text-slate-600">
                      <tr>
                        <th className="px-4 py-3">Payment ID</th>
                        <th className="px-4 py-3">Type</th>
                        <th className="px-4 py-3">Provider</th>
                        <th className="px-4 py-3">Reference</th>
                        <th className="px-4 py-3">Amount</th>
                        <th className="px-4 py-3">Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {transactions.map((transaction) => (
                        <tr key={transaction.id} className="border-t border-slate-100">
                          <td className="px-4 py-3 font-semibold">{transaction.payment}</td>
                          <td className="px-4 py-3">
                            <StatusBadge>{transaction.transaction_type}</StatusBadge>
                          </td>
                          <td className="px-4 py-3">{transaction.provider || "—"}</td>
                          <td className="px-4 py-3">{transaction.provider_reference || "—"}</td>
                          <td className="px-4 py-3">{currency(transaction.amount)}</td>
                          <td className="px-4 py-3">{dateLabel(transaction.created_at)}</td>
                        </tr>
                      ))}
                      {transactions.length === 0 && (
                        <tr>
                          <td colSpan={6} className="px-4 py-10 text-center text-slate-400">
                            No transactions found.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTab === "refunds" && (
              <div className="overflow-hidden rounded-2xl border border-green-100 bg-white">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-green-50 px-5 py-4">
                  <div>
                    <h3 className="font-bold text-[#164B36]">Refund Management</h3>
                    <p className="mt-1 text-xs text-slate-500">
                      Review pending refunds and process eligible requests.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowRefundForm(true)}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#267653] px-4 py-2.5 text-sm font-semibold text-white"
                  >
                    <Plus size={16} />
                    Request Refund
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[750px] text-left text-sm">
                    <thead className="bg-green-50 text-slate-600">
                      <tr>
                        <th className="px-4 py-3">Refund</th>
                        <th className="px-4 py-3">Payment ID</th>
                        <th className="px-4 py-3">Amount</th>
                        <th className="px-4 py-3">Reason</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {refunds.map((refund) => (
                        <tr key={refund.id} className="border-t border-slate-100">
                          <td className="px-4 py-3 font-semibold text-[#164B36]">
                            {refund.refund_number}
                          </td>
                          <td className="px-4 py-3">{refund.payment}</td>
                          <td className="px-4 py-3">{currency(refund.amount)}</td>
                          <td className="max-w-xs truncate px-4 py-3">{refund.reason}</td>
                          <td className="px-4 py-3">
                            <StatusBadge>{refund.status}</StatusBadge>
                          </td>
                          <td className="px-4 py-3">
                            {refund.status === "PENDING" && (
                              <button
                                type="button"
                                onClick={() => void handleProcessRefund(refund)}
                                className="rounded-lg bg-[#267653] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#164B36]"
                              >
                                Process
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                      {refunds.length === 0 && (
                        <tr>
                          <td colSpan={6} className="px-4 py-10 text-center text-slate-400">
                            No refunds found.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}

        {/* CREATE INVOICE */}
        {showInvoiceForm && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-black/50 p-4">
            <form
              onSubmit={handleCreateInvoice}
              className="my-8 w-full max-w-xl space-y-4 rounded-2xl bg-white p-6 shadow-xl"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-[#164B36]">Create Draft Invoice</h2>
                <button type="button" onClick={() => setShowInvoiceForm(false)} className="text-slate-400">✕</button>
              </div>

              <Field label="Patient ID">
                <input
                  required
                  type="number"
                  min="1"
                  value={invoiceForm.patient}
                  onChange={(e) => setInvoiceForm({ ...invoiceForm, patient: e.target.value })}
                  className={inputClass}
                  placeholder="Enter patient ID"
                />
              </Field>

              <Field label="Appointment ID (optional)">
                <input
                  type="number"
                  min="1"
                  value={invoiceForm.appointment}
                  onChange={(e) => setInvoiceForm({ ...invoiceForm, appointment: e.target.value })}
                  className={inputClass}
                  placeholder="Enter appointment ID"
                />
              </Field>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Invoice Date">
                  <input required type="date" value={invoiceForm.invoice_date} onChange={(e) => setInvoiceForm({ ...invoiceForm, invoice_date: e.target.value })} className={inputClass} />
                </Field>
                <Field label="Due Date">
                  <input required type="date" min={invoiceForm.invoice_date} value={invoiceForm.due_date} onChange={(e) => setInvoiceForm({ ...invoiceForm, due_date: e.target.value })} className={inputClass} />
                </Field>
              </div>

              <Field label="Notes">
                <textarea value={invoiceForm.notes} onChange={(e) => setInvoiceForm({ ...invoiceForm, notes: e.target.value })} rows={3} className={inputClass} />
              </Field>

              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowInvoiceForm(false)} className="rounded-xl border px-4 py-2.5 text-sm">Cancel</button>
                <button disabled={saving} className="rounded-xl bg-[#267653] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
                  {saving ? "Creating..." : "Create Invoice"}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* ADD INVOICE ITEM */}
        {showItemForm && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-black/50 p-4">
            <form onSubmit={handleAddItem} className="my-8 w-full max-w-xl space-y-4 rounded-2xl bg-white p-6 shadow-xl">
              <h2 className="text-xl font-bold text-[#164B36]">Add Invoice Item</h2>

              <Field label="Service Price (optional)">
                <select
                  value={itemForm.service_price}
                  onChange={(e) => {
                    const service = servicePrices.find((item) => item.id === Number(e.target.value));
                    setItemForm({
                      ...itemForm,
                      service_price: e.target.value,
                      charge_type: service?.charge_type ?? itemForm.charge_type,
                      description: service?.name ?? itemForm.description,
                      unit_price: service ? String(service.unit_price) : itemForm.unit_price,
                      tax_rate: service ? String(service.tax_rate) : itemForm.tax_rate,
                    });
                  }}
                  className={inputClass}
                >
                  <option value="">Manual charge</option>
                  {servicePrices.filter((service) => service.is_active).map((service) => (
                    <option key={service.id} value={service.id}>
                      {service.name} — {currency(service.unit_price)}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Description">
                <input required value={itemForm.description} onChange={(e) => setItemForm({ ...itemForm, description: e.target.value })} className={inputClass} />
              </Field>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Charge Type">
                  <select value={itemForm.charge_type} onChange={(e) => setItemForm({ ...itemForm, charge_type: e.target.value as ChargeType })} className={inputClass}>
                    {chargeTypes.map((type) => <option key={type} value={type}>{type}</option>)}
                  </select>
                </Field>
                <Field label="Quantity">
                  <input required type="number" min="1" value={itemForm.quantity} onChange={(e) => setItemForm({ ...itemForm, quantity: e.target.value })} className={inputClass} />
                </Field>
                <Field label="Unit Price (₹)">
                  <input required type="number" min="0" step="0.01" value={itemForm.unit_price} onChange={(e) => setItemForm({ ...itemForm, unit_price: e.target.value })} className={inputClass} />
                </Field>
                <Field label="Discount (₹)">
                  <input required type="number" min="0" step="0.01" value={itemForm.discount_amount} onChange={(e) => setItemForm({ ...itemForm, discount_amount: e.target.value })} className={inputClass} />
                </Field>
                <Field label="Tax Rate (%)">
                  <input required type="number" min="0" max="100" step="0.01" value={itemForm.tax_rate} onChange={(e) => setItemForm({ ...itemForm, tax_rate: e.target.value })} className={inputClass} />
                </Field>
              </div>

              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowItemForm(false)} className="rounded-xl border px-4 py-2.5 text-sm">Cancel</button>
                <button disabled={saving} className="rounded-xl bg-[#267653] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
                  {saving ? "Saving..." : "Add Item"}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* RECORD PAYMENT */}
        {showPaymentForm && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-black/50 p-4">
            <form onSubmit={handleCreatePayment} className="my-8 w-full max-w-lg space-y-4 rounded-2xl bg-white p-6 shadow-xl">
              <h2 className="text-xl font-bold text-[#164B36]">Record Payment</h2>

              <Field label="Invoice">
                <select required value={paymentForm.invoice} onChange={(e) => setPaymentForm({ ...paymentForm, invoice: e.target.value, amount: "" })} className={inputClass}>
                  <option value="">Select invoice</option>
                  {availableInvoices.map((invoice) => (
                    <option key={invoice.id} value={invoice.id}>
                      {invoice.invoice_number} — Patient {invoice.patient} — Due {currency(invoice.balance_due)}
                    </option>
                  ))}
                </select>
              </Field>

              {paymentForm.invoice && (
                <p className="rounded-xl bg-green-50 p-3 text-sm text-green-800">
                  Outstanding balance:{" "}
                  <strong>
                    {currency(invoices.find((invoice) => invoice.id === Number(paymentForm.invoice))?.balance_due)}
                  </strong>
                </p>
              )}

              <Field label="Payment Amount (₹)">
                <input required type="number" min="0.01" step="0.01" value={paymentForm.amount} onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })} className={inputClass} />
              </Field>

              <Field label="Payment Method">
                <select value={paymentForm.payment_method} onChange={(e) => setPaymentForm({ ...paymentForm, payment_method: e.target.value as PaymentMethod })} className={inputClass}>
                  {paymentMethods.map((method) => <option key={method} value={method}>{method}</option>)}
                </select>
              </Field>

              <Field label="Transaction Reference (optional)">
                <input value={paymentForm.transaction_reference} onChange={(e) => setPaymentForm({ ...paymentForm, transaction_reference: e.target.value })} className={inputClass} />
              </Field>

              <Field label="Notes">
                <textarea rows={2} value={paymentForm.notes} onChange={(e) => setPaymentForm({ ...paymentForm, notes: e.target.value })} className={inputClass} />
              </Field>

              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowPaymentForm(false)} className="rounded-xl border px-4 py-2.5 text-sm">Cancel</button>
                <button disabled={saving || !paymentForm.invoice} className="rounded-xl bg-[#267653] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
                  {saving ? "Recording..." : "Record Payment"}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* CREATE REFUND */}
        {showRefundForm && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-black/50 p-4">
            <form onSubmit={handleCreateRefund} className="my-8 w-full max-w-lg space-y-4 rounded-2xl bg-white p-6 shadow-xl">
              <h2 className="text-xl font-bold text-[#164B36]">Create Refund Request</h2>

              <Field label="Payment">
                <select required value={refundForm.payment} onChange={(e) => setRefundForm({ ...refundForm, payment: e.target.value })} className={inputClass}>
                  <option value="">Select payment</option>
                  {availableRefundPayments.map((payment) => (
                    <option key={payment.id} value={payment.id}>
                      {payment.payment_number} — {currency(payment.amount)} — {payment.status}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Refund Amount (₹)">
                <input required type="number" min="0.01" step="0.01" value={refundForm.amount} onChange={(e) => setRefundForm({ ...refundForm, amount: e.target.value })} className={inputClass} />
              </Field>

              <Field label="Reason">
                <textarea required minLength={3} rows={3} value={refundForm.reason} onChange={(e) => setRefundForm({ ...refundForm, reason: e.target.value })} className={inputClass} />
              </Field>

              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowRefundForm(false)} className="rounded-xl border px-4 py-2.5 text-sm">Cancel</button>
                <button disabled={saving} className="rounded-xl bg-[#267653] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
                  {saving ? "Submitting..." : "Submit Request"}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* CREATE / EDIT SERVICE PRICE */}
        {showServiceForm && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-black/50 p-4">
            <form onSubmit={handleSaveService} className="my-8 w-full max-w-xl space-y-4 rounded-2xl bg-white p-6 shadow-xl">
              <h2 className="text-xl font-bold text-[#164B36]">
                {serviceForm.id ? "Edit Service Price" : "Add Service Price"}
              </h2>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Service Name">
                  <input required value={serviceForm.name} onChange={(e) => setServiceForm({ ...serviceForm, name: e.target.value })} className={inputClass} />
                </Field>
                <Field label="Service Code">
                  <input required value={serviceForm.code} onChange={(e) => setServiceForm({ ...serviceForm, code: e.target.value })} className={inputClass} />
                </Field>
              </div>

              <Field label="Charge Type">
                <select value={serviceForm.charge_type} onChange={(e) => setServiceForm({ ...serviceForm, charge_type: e.target.value as ChargeType })} className={inputClass}>
                  {chargeTypes.map((type) => <option key={type} value={type}>{type}</option>)}
                </select>
              </Field>

              <Field label="Description">
                <textarea rows={2} value={serviceForm.description} onChange={(e) => setServiceForm({ ...serviceForm, description: e.target.value })} className={inputClass} />
              </Field>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Unit Price (₹)">
                  <input required type="number" min="0" step="0.01" value={serviceForm.unit_price} onChange={(e) => setServiceForm({ ...serviceForm, unit_price: e.target.value })} className={inputClass} />
                </Field>
                <Field label="Tax Rate (%)">
                  <input required type="number" min="0" max="100" step="0.01" value={serviceForm.tax_rate} onChange={(e) => setServiceForm({ ...serviceForm, tax_rate: e.target.value })} className={inputClass} />
                </Field>
              </div>

              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input type="checkbox" checked={serviceForm.is_active} onChange={(e) => setServiceForm({ ...serviceForm, is_active: e.target.checked })} />
                Active service
              </label>

              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowServiceForm(false)} className="rounded-xl border px-4 py-2.5 text-sm">Cancel</button>
                <button disabled={saving} className="rounded-xl bg-[#267653] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">
                  {saving ? "Saving..." : "Save Service"}
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

export default BillingPage;
