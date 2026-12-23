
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
  AlertTriangle,
  Archive,
  Bell,
  Boxes,
  CheckCircle,
  ClipboardList,
  Package,
  Plus,
  RefreshCw,
  Search,
  ShoppingCart,
  Truck,
  XCircle,
} from "lucide-react";

import DashboardLayout from "../../components/layout/DashboardLayout";
import { useAuth } from "../../context/AuthContext";
import { USER_ROLES } from "../../utils/roles";

import type {
  DosageForm,
  MedicineCategory,
  Medicine,
  Supplier,
  PurchaseOrder,
  PurchaseOrderItem,
  MedicineBatch,
  InventoryItem,
  StockMovement,
  MedicineDispense,
  PharmacyStockAlert,
  PharmacyDashboard,
} from "../../types/pharmacy";

import {
  getPharmacyDashboard,
  getCategories,
  createCategory,
  getMedicines,
  createMedicine,
  getSuppliers,
  createSupplier,
  getPurchaseOrders,
  createPurchaseOrder,
  getPurchaseOrderItems,
  receivePurchaseStock,
  getBatches,
  getInventory,
  getDispenses,
  createDispense,
  getStockMovements,
  getStockAlerts,
  resolveStockAlert,
} from "../../services/pharmacyService";

type Tab =
  | "overview"
  | "medicines"
  | "suppliers"
  | "purchases"
  | "inventory"
  | "dispensing"
  | "movements"
  | "alerts";

const tabs: { id: Tab; label: string; icon: typeof Package }[] = [
  { id: "overview", label: "Overview", icon: Activity },
  { id: "medicines", label: "Medicines", icon: Package },
  { id: "suppliers", label: "Suppliers", icon: Truck },
  { id: "purchases", label: "Purchases", icon: ShoppingCart },
  { id: "inventory", label: "Inventory", icon: Boxes },
  { id: "dispensing", label: "Dispensing", icon: ClipboardList },
  { id: "movements", label: "Stock Movements", icon: Archive },
  { id: "alerts", label: "Stock Alerts", icon: Bell },
];

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100";

const buttonClass =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50";

const secondaryButtonClass =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50";

function formatDate(value?: string | null) {
  if (!value) return "—";

  return new Date(
    value + (value.length === 10 ? "T00:00:00" : "")
  ).toLocaleDateString();
}

function money(value?: string | number) {
  return `₹${Number(value ?? 0).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  })}`;
}

function StatusPill({ children }: { children: string }) {
  const value = children.toUpperCase();

  const color =
    ["ACTIVE", "RECEIVED", "DISPENSED", "RESOLVED"].includes(value)
      ? "bg-emerald-100 text-emerald-800"
      : ["EXPIRED", "CANCELLED", "OUT_OF_STOCK"].includes(value)
        ? "bg-red-100 text-red-700"
        : [
              "ORDERED",
              "PARTIALLY_RECEIVED",
              "LOW_STOCK",
              "EXPIRING_SOON",
            ].includes(value)
          ? "bg-amber-100 text-amber-800"
          : "bg-slate-100 text-slate-700";

  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${color}`}
    >
      {children.replaceAll("_", " ")}
    </span>
  );
}

function SectionTitle({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 className="text-lg font-bold text-slate-900">{title}</h2>

        {description && (
          <p className="mt-1 text-sm text-slate-500">{description}</p>
        )}
      </div>

      {action}
    </div>
  );
}

function MetricCard({
  label,
  value,
  icon: Icon,
  tone = "green",
}: {
  label: string;
  value: string | number;
  icon: typeof Package;
  tone?: "green" | "amber" | "red" | "sage";
}) {
  const tones = {
    green: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
    red: "bg-red-50 text-red-700",
    sage: "bg-lime-50 text-lime-800",
  };

  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{label}</p>

        <span className={`rounded-xl p-2.5 ${tones[tone]}`}>
          <Icon size={19} />
        </span>
      </div>

      <p className="mt-4 text-2xl font-bold text-slate-900">{value}</p>
    </div>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-5 py-12 text-center text-sm text-slate-500">
      {message}
    </div>
  );
}

function PharmacyPage() {
  const { user } = useAuth();
  const roles = user?.roles ?? [];

  const isAdmin = roles.includes(USER_ROLES.SUPER_ADMIN);
  const isPharmacist = roles.includes(USER_ROLES.PHARMACIST);
  const canManage = isAdmin || isPharmacist;

  const canViewMovements =
    canManage || roles.includes(USER_ROLES.ACCOUNTANT);

  const isPatient = roles.includes(USER_ROLES.PATIENT);

  const [activeTab, setActiveTab] = useState<Tab>("overview");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");

  const [dashboard, setDashboard] =
    useState<PharmacyDashboard | null>(null);

  const [categories, setCategories] = useState<MedicineCategory[]>([]);
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [purchases, setPurchases] = useState<PurchaseOrder[]>([]);
  const [batches, setBatches] = useState<MedicineBatch[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [dispenses, setDispenses] = useState<MedicineDispense[]>([]);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [alerts, setAlerts] = useState<PharmacyStockAlert[]>([]);

  const [showMedicineForm, setShowMedicineForm] = useState(false);
  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [showSupplierForm, setShowSupplierForm] = useState(false);
  const [showPurchaseForm, setShowPurchaseForm] = useState(false);
  const [showDispenseForm, setShowDispenseForm] = useState(false);

  const [receivingItem, setReceivingItem] =
    useState<PurchaseOrderItem | null>(null);

  const [medicineForm, setMedicineForm] = useState({
    category: "",
    name: "",
    generic_name: "",
    medicine_code: "",
    manufacturer: "",
    dosage_form: "TABLET" as DosageForm,
    strength: "",
    unit: "piece",
    description: "",
    reorder_level: "10",
  });

  const [categoryForm, setCategoryForm] = useState({
    name: "",
    description: "",
  });

  const [supplierForm, setSupplierForm] = useState({
    name: "",
    contact_person: "",
    email: "",
    phone: "",
    address: "",
    tax_registration_number: "",
  });

  const [purchaseForm, setPurchaseForm] = useState({
    supplier: "",
    order_date: new Date().toISOString().slice(0, 10),
    expected_delivery_date: "",
    notes: "",
    medicine: "",
    quantity_ordered: "1",
    unit_cost: "",
  });

  const [receiveForm, setReceiveForm] = useState({
    quantity: "",
    selling_price: "",
    manufacturer_batch_number: "",
    expiry_date: "",
    manufacture_date: "",
  });

  const [dispenseForm, setDispenseForm] = useState({
    patient: "",
    prescription: "",
    medicine: "",
    quantity: "1",
    notes: "",
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const tasks: Promise<unknown>[] = [
        getCategories(),
        getMedicines(),
        getBatches(),
        getInventory(),
        getDispenses(),
      ];

      if (canManage) {
        tasks.push(
          getPharmacyDashboard(),
          getSuppliers(),
          getPurchaseOrders(),
          getStockAlerts(false)
        );
      }

      if (canViewMovements) {
        tasks.push(getStockMovements());
      }

      const results = await Promise.all(tasks);

      let index = 0;

      setCategories(results[index++] as MedicineCategory[]);
      setMedicines(results[index++] as Medicine[]);
      setBatches(results[index++] as MedicineBatch[]);
      setInventory(results[index++] as InventoryItem[]);
      setDispenses(results[index++] as MedicineDispense[]);

      if (canManage) {
        setDashboard(results[index++] as PharmacyDashboard);
        setSuppliers(results[index++] as Supplier[]);
        setPurchases(results[index++] as PurchaseOrder[]);
        setAlerts(results[index++] as PharmacyStockAlert[]);
      }

      if (canViewMovements) {
        setMovements(results[index++] as StockMovement[]);
      }
    } catch (err: any) {
      setError(
        err?.response?.data?.detail ||
          err?.response?.data?.message ||
          "Unable to load pharmacy information. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, [canManage, canViewMovements]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filteredMedicines = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return medicines;

    return medicines.filter((medicine) =>
      [
        medicine.name,
        medicine.generic_name,
        medicine.medicine_code,
        medicine.manufacturer,
      ].some((value) => value.toLowerCase().includes(query))
    );
  }, [medicines, search]);

  const showMessage = (message: string) => {
    setNotice(message);
    setError("");
  };

  const runAction = async (
    action: () => Promise<unknown>,
    successMessage: string
  ) => {
    setBusy(true);
    setError("");
    setNotice("");

    try {
      await action();
      showMessage(successMessage);
      await loadData();
    } catch (err: any) {
      setError(
        err?.response?.data?.detail ||
          err?.response?.data?.message ||
          "The operation could not be completed."
      );
    } finally {
      setBusy(false);
    }
  };

  const submitCategory = async (event: FormEvent) => {
    event.preventDefault();

    await runAction(
      () => createCategory(categoryForm),
      "Medicine category created successfully."
    );

    setShowCategoryForm(false);
    setCategoryForm({ name: "", description: "" });
  };

  const submitMedicine = async (event: FormEvent) => {
    event.preventDefault();

    if (!medicineForm.category) {
      setError("Please select a medicine category.");
      return;
    }

    await runAction(
      () =>
        createMedicine({
          ...medicineForm,
          category: Number(medicineForm.category),
          reorder_level: Number(medicineForm.reorder_level),
        }),
      "Medicine added successfully."
    );

    setShowMedicineForm(false);

    setMedicineForm({
      category: "",
      name: "",
      generic_name: "",
      medicine_code: "",
      manufacturer: "",
      dosage_form: "TABLET",
      strength: "",
      unit: "piece",
      description: "",
      reorder_level: "10",
    });
  };

  const submitSupplier = async (event: FormEvent) => {
    event.preventDefault();

    await runAction(
      () => createSupplier(supplierForm),
      "Supplier added successfully."
    );

    setShowSupplierForm(false);

    setSupplierForm({
      name: "",
      contact_person: "",
      email: "",
      phone: "",
      address: "",
      tax_registration_number: "",
    });
  };

  const submitPurchase = async (event: FormEvent) => {
    event.preventDefault();

    if (!purchaseForm.supplier || !purchaseForm.medicine) {
      setError("Select a supplier and medicine.");
      return;
    }

    await runAction(
      () =>
        createPurchaseOrder({
          supplier: Number(purchaseForm.supplier),
          order_date: purchaseForm.order_date,
          expected_delivery_date:
            purchaseForm.expected_delivery_date || null,
          notes: purchaseForm.notes,
          items: [
            {
              medicine: Number(purchaseForm.medicine),
              quantity_ordered: Number(purchaseForm.quantity_ordered),
              unit_cost: Number(purchaseForm.unit_cost),
            },
          ],
        }),
      "Purchase order created successfully."
    );

    setShowPurchaseForm(false);

    setPurchaseForm({
      supplier: "",
      order_date: new Date().toISOString().slice(0, 10),
      expected_delivery_date: "",
      notes: "",
      medicine: "",
      quantity_ordered: "1",
      unit_cost: "",
    });
  };

  const openReceiveForm = async (order: PurchaseOrder) => {
    try {
      const items = await getPurchaseOrderItems(order.id);

      const pending = items.find(
        (item) => item.quantity_received < item.quantity_ordered
      );

      if (!pending) {
        setError(
          "There are no remaining quantities to receive for this order."
        );
        return;
      }

      setReceivingItem(pending);

      setReceiveForm({
        quantity: String(
          pending.quantity_ordered - pending.quantity_received
        ),
        selling_price: "",
        manufacturer_batch_number: "",
        expiry_date: "",
        manufacture_date: "",
      });
    } catch {
      setError("Unable to load purchase order items.");
    }
  };

  const submitReceive = async (event: FormEvent) => {
    event.preventDefault();

    if (!receivingItem) return;

    await runAction(
      () =>
        receivePurchaseStock(receivingItem.id, {
          quantity: Number(receiveForm.quantity),
          selling_price: Number(receiveForm.selling_price),
          manufacturer_batch_number:
            receiveForm.manufacturer_batch_number,
          expiry_date: receiveForm.expiry_date,
          manufacture_date: receiveForm.manufacture_date || null,
        }),
      "Stock received. A new inventory batch has been created."
    );

    setReceivingItem(null);
  };

  const submitDispense = async (event: FormEvent) => {
    event.preventDefault();

    if (!dispenseForm.patient || !dispenseForm.medicine) {
      setError("Enter the patient ID and select a medicine.");
      return;
    }

    await runAction(
      () =>
        createDispense({
          patient: Number(dispenseForm.patient),
          prescription: dispenseForm.prescription
            ? Number(dispenseForm.prescription)
            : null,
          items: [
            {
              medicine: Number(dispenseForm.medicine),
              quantity: Number(dispenseForm.quantity),
            },
          ],
          notes: dispenseForm.notes,
        }),
      "Medicine dispensed successfully. The system allocated stock using FEFO."
    );

    setShowDispenseForm(false);

    setDispenseForm({
      patient: "",
      prescription: "",
      medicine: "",
      quantity: "1",
      notes: "",
    });
  };

  const handleResolveAlert = async (id: number) => {
    await runAction(
      () => resolveStockAlert(id),
      "Stock alert marked as resolved."
    );
  };

  const openTab = (tab: Tab) => {
    setActiveTab(tab);
    setSearch("");
    setError("");
    setNotice("");
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex min-h-[55vh] items-center justify-center">
          <div className="text-center">
            <RefreshCw
              className="mx-auto animate-spin text-emerald-700"
              size={30}
            />
            <p className="mt-3 text-sm text-slate-500">
              Loading pharmacy module...
            </p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6 pb-10">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-emerald-700">
              MEDICORE / PHARMACY
            </p>

            <h1 className="mt-1 text-2xl font-bold text-slate-900">
              Pharmacy & Inventory
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Manage medicines, stock, purchases and dispensing.
            </p>
          </div>

          <button
            className={secondaryButtonClass}
            onClick={() => void loadData()}
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            <AlertTriangle size={18} className="mt-0.5 shrink-0" />
            {error}
          </div>
        )}

        {notice && (
          <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
            <CheckCircle size={18} className="mt-0.5 shrink-0" />
            {notice}
          </div>
        )}

        <div className="flex gap-2 overflow-x-auto rounded-2xl border border-slate-100 bg-white p-2 shadow-sm">
          {tabs
            .filter((tab) => {
              if (
                tab.id === "overview" ||
                tab.id === "medicines" ||
                tab.id === "inventory" ||
                tab.id === "dispensing"
              ) {
                return true;
              }

              if (tab.id === "movements") return canViewMovements;

              return canManage;
            })
            .map((tab) => {
              const Icon = tab.icon;

              return (
                <button
                  key={tab.id}
                  onClick={() => openTab(tab.id)}
                  className={`flex shrink-0 items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
                    activeTab === tab.id
                      ? "bg-emerald-700 text-white"
                      : "text-slate-600 hover:bg-emerald-50 hover:text-emerald-800"
                  }`}
                >
                  <Icon size={16} />
                  {tab.label}
                </button>
              );
            })}
        </div>

        {activeTab === "overview" && (
          <section>
            <SectionTitle
              title="Pharmacy Overview"
              description="Current pharmacy operations and inventory indicators."
            />

            {canManage && dashboard ? (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                <MetricCard
                  label="Total Medicines"
                  value={dashboard.total_medicines}
                  icon={Package}
                />
                <MetricCard
                  label="Total Suppliers"
                  value={dashboard.total_suppliers}
                  icon={Truck}
                  tone="sage"
                />
                <MetricCard
                  label="Active Batches"
                  value={dashboard.total_active_batches}
                  icon={Boxes}
                />
                <MetricCard
                  label="Available Stock Units"
                  value={dashboard.total_available_stock}
                  icon={Archive}
                  tone="sage"
                />
                <MetricCard
                  label="Low Stock Medicines"
                  value={dashboard.low_stock_medicines}
                  icon={AlertTriangle}
                  tone="amber"
                />
                <MetricCard
                  label="Expired Batches"
                  value={dashboard.expired_batches}
                  icon={XCircle}
                  tone="red"
                />
                <MetricCard
                  label="Pending Purchase Orders"
                  value={dashboard.pending_purchase_orders}
                  icon={ShoppingCart}
                  tone="amber"
                />
                <MetricCard
                  label="Pending Alerts"
                  value={dashboard.pending_alerts}
                  icon={Bell}
                  tone="red"
                />
                <MetricCard
                  label="Today's Dispenses"
                  value={dashboard.today_dispenses}
                  icon={ClipboardList}
                />
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                <MetricCard
                  label="Available Medicines"
                  value={medicines.length}
                  icon={Package}
                />
                <MetricCard
                  label="Inventory Items"
                  value={inventory.length}
                  icon={Boxes}
                  tone="sage"
                />
                <MetricCard
                  label="Available Batches"
                  value={batches.length}
                  icon={Archive}
                />
              </div>
            )}

            <div className="mt-6 rounded-2xl border border-emerald-100 bg-emerald-50 p-5">
              <h3 className="font-bold text-emerald-900">
                Pharmacy workspace
              </h3>

              <p className="mt-1 text-sm leading-6 text-emerald-800">
                {canManage
                  ? "Use the tabs to manage the medicine catalogue, suppliers, purchase orders, inventory, dispensing, stock movements and alerts."
                  : isPatient
                    ? "Browse the medicine catalogue and available inventory. Your completed dispenses are listed in the dispensing section."
                    : "Browse medicine information and current stock availability. Management actions are restricted to authorized pharmacy staff."}
              </p>
            </div>
          </section>
        )}

        {activeTab === "medicines" && (
          <section>
            <SectionTitle
              title="Medicine Catalogue"
              description="Browse medicines and their category, strength and availability."
              action={
                canManage ? (
                  <div className="flex flex-wrap gap-2">
                    <button
                      className={secondaryButtonClass}
                      onClick={() => setShowCategoryForm(true)}
                    >
                      <Plus size={16} />
                      Category
                    </button>

                    <button
                      className={buttonClass}
                      onClick={() => setShowMedicineForm(true)}
                    >
                      <Plus size={16} />
                      Add Medicine
                    </button>
                  </div>
                ) : undefined
              }
            />

            <div className="relative mb-4 max-w-md">
              <Search
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                size={17}
              />

              <input
                className={`${inputClass} pl-10`}
                placeholder="Search medicine, generic name or code..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>

            {showCategoryForm && canManage && (
              <form
                onSubmit={submitCategory}
                className="mb-5 grid gap-3 rounded-2xl border border-emerald-100 bg-emerald-50 p-4 sm:grid-cols-2"
              >
                <input
                  className={inputClass}
                  placeholder="Category name"
                  required
                  value={categoryForm.name}
                  onChange={(e) =>
                    setCategoryForm({
                      ...categoryForm,
                      name: e.target.value,
                    })
                  }
                />

                <input
                  className={inputClass}
                  placeholder="Description"
                  value={categoryForm.description}
                  onChange={(e) =>
                    setCategoryForm({
                      ...categoryForm,
                      description: e.target.value,
                    })
                  }
                />

                <div className="flex gap-2 sm:col-span-2">
                  <button className={buttonClass} disabled={busy}>
                    Save Category
                  </button>

                  <button
                    type="button"
                    className={secondaryButtonClass}
                    onClick={() => setShowCategoryForm(false)}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {showMedicineForm && canManage && (
              <form
                onSubmit={submitMedicine}
                className="mb-5 grid gap-3 rounded-2xl border border-emerald-100 bg-emerald-50 p-4 sm:grid-cols-2 lg:grid-cols-3"
              >
                <input
                  className={inputClass}
                  placeholder="Medicine name"
                  required
                  value={medicineForm.name}
                  onChange={(e) =>
                    setMedicineForm({
                      ...medicineForm,
                      name: e.target.value,
                    })
                  }
                />

                <input
                  className={inputClass}
                  placeholder="Generic name"
                  value={medicineForm.generic_name}
                  onChange={(e) =>
                    setMedicineForm({
                      ...medicineForm,
                      generic_name: e.target.value,
                    })
                  }
                />

                <input
                  className={inputClass}
                  placeholder="Medicine code"
                  required
                  value={medicineForm.medicine_code}
                  onChange={(e) =>
                    setMedicineForm({
                      ...medicineForm,
                      medicine_code: e.target.value,
                    })
                  }
                />

                <select
                  className={inputClass}
                  required
                  value={medicineForm.category}
                  onChange={(e) =>
                    setMedicineForm({
                      ...medicineForm,
                      category: e.target.value,
                    })
                  }
                >
                  <option value="">Select category</option>

                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>

                <input
                  className={inputClass}
                  placeholder="Manufacturer"
                  value={medicineForm.manufacturer}
                  onChange={(e) =>
                    setMedicineForm({
                      ...medicineForm,
                      manufacturer: e.target.value,
                    })
                  }
                />

                <select
                  className={inputClass}
                  value={medicineForm.dosage_form}
                  onChange={(e) =>
                    setMedicineForm({
                      ...medicineForm,
                      dosage_form: e.target.value as DosageForm,
                    })
                  }
                >
                  {[
                    "TABLET",
                    "CAPSULE",
                    "SYRUP",
                    "INJECTION",
                    "CREAM",
                    "DROPS",
                    "INHALER",
                    "OTHER",
                  ].map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>

                <input
                  className={inputClass}
                  placeholder="Strength (e.g. 500 mg)"
                  value={medicineForm.strength}
                  onChange={(e) =>
                    setMedicineForm({
                      ...medicineForm,
                      strength: e.target.value,
                    })
                  }
                />

                <input
                  className={inputClass}
                  placeholder="Unit (e.g. tablet)"
                  value={medicineForm.unit}
                  onChange={(e) =>
                    setMedicineForm({
                      ...medicineForm,
                      unit: e.target.value,
                    })
                  }
                />

                <input
                  className={inputClass}
                  type="number"
                  min="0"
                  placeholder="Reorder level"
                  value={medicineForm.reorder_level}
                  onChange={(e) =>
                    setMedicineForm({
                      ...medicineForm,
                      reorder_level: e.target.value,
                    })
                  }
                />

                <textarea
                  className={`${inputClass} sm:col-span-2 lg:col-span-3`}
                  placeholder="Description"
                  value={medicineForm.description}
                  onChange={(e) =>
                    setMedicineForm({
                      ...medicineForm,
                      description: e.target.value,
                    })
                  }
                />

                <div className="flex gap-2 sm:col-span-2 lg:col-span-3">
                  <button className={buttonClass} disabled={busy}>
                    Save Medicine
                  </button>

                  <button
                    type="button"
                    className={secondaryButtonClass}
                    onClick={() => setShowMedicineForm(false)}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {filteredMedicines.length === 0 ? (
              <EmptyState message="No medicines found." />
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-slate-100 bg-white shadow-sm">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Medicine</th>
                      <th className="px-4 py-3">Code</th>
                      <th className="px-4 py-3">Category</th>
                      <th className="px-4 py-3">Form / Strength</th>
                      <th className="px-4 py-3">Manufacturer</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {filteredMedicines.map((medicine) => (
                      <tr
                        key={medicine.id}
                        className="hover:bg-slate-50"
                      >
                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-800">
                            {medicine.name}
                          </p>
                          <p className="text-xs text-slate-500">
                            {medicine.generic_name}
                          </p>
                        </td>

                        <td className="px-4 py-3">
                          {medicine.medicine_code}
                        </td>

                        <td className="px-4 py-3">
                          {medicine.category_name ??
                            categories.find(
                              (c) => c.id === medicine.category
                            )?.name ??
                            "—"}
                        </td>

                        <td className="px-4 py-3">
                          {medicine.dosage_form} ·{" "}
                          {medicine.strength || "—"}
                        </td>

                        <td className="px-4 py-3">
                          {medicine.manufacturer || "—"}
                        </td>

                        <td className="px-4 py-3">
                          <StatusPill>
                            {medicine.active ? "ACTIVE" : "INACTIVE"}
                          </StatusPill>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {activeTab === "suppliers" && canManage && (
          <section>
            <SectionTitle
              title="Supplier Management"
              description="Maintain pharmacy supplier contact information."
              action={
                <button
                  className={buttonClass}
                  onClick={() => setShowSupplierForm(true)}
                >
                  <Plus size={16} />
                  Add Supplier
                </button>
              }
            />

            {showSupplierForm && (
              <form
                onSubmit={submitSupplier}
                className="mb-5 grid gap-3 rounded-2xl border border-emerald-100 bg-emerald-50 p-4 sm:grid-cols-2"
              >
                <input
                  className={inputClass}
                  placeholder="Supplier name"
                  required
                  value={supplierForm.name}
                  onChange={(e) =>
                    setSupplierForm({
                      ...supplierForm,
                      name: e.target.value,
                    })
                  }
                />

                <input
                  className={inputClass}
                  placeholder="Contact person"
                  value={supplierForm.contact_person}
                  onChange={(e) =>
                    setSupplierForm({
                      ...supplierForm,
                      contact_person: e.target.value,
                    })
                  }
                />

                <input
                  className={inputClass}
                  type="email"
                  placeholder="Email"
                  value={supplierForm.email}
                  onChange={(e) =>
                    setSupplierForm({
                      ...supplierForm,
                      email: e.target.value,
                    })
                  }
                />

                <input
                  className={inputClass}
                  placeholder="Phone number"
                  required
                  value={supplierForm.phone}
                  onChange={(e) =>
                    setSupplierForm({
                      ...supplierForm,
                      phone: e.target.value,
                    })
                  }
                />

                <input
                  className={inputClass}
                  placeholder="Tax registration number"
                  value={supplierForm.tax_registration_number}
                  onChange={(e) =>
                    setSupplierForm({
                      ...supplierForm,
                      tax_registration_number: e.target.value,
                    })
                  }
                />

                <input
                  className={inputClass}
                  placeholder="Address"
                  value={supplierForm.address}
                  onChange={(e) =>
                    setSupplierForm({
                      ...supplierForm,
                      address: e.target.value,
                    })
                  }
                />

                <div className="flex gap-2 sm:col-span-2">
                  <button className={buttonClass} disabled={busy}>
                    Save Supplier
                  </button>

                  <button
                    type="button"
                    className={secondaryButtonClass}
                    onClick={() => setShowSupplierForm(false)}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {suppliers.length === 0 ? (
              <EmptyState message="No suppliers have been added yet." />
            ) : (
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {suppliers.map((supplier) => (
                  <div
                    key={supplier.id}
                    className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-bold text-slate-900">
                        {supplier.name}
                      </h3>

                      <StatusPill>
                        {supplier.active ? "ACTIVE" : "INACTIVE"}
                      </StatusPill>
                    </div>

                    <p className="mt-3 text-sm text-slate-600">
                      {supplier.contact_person || "No contact person"}
                    </p>

                    <p className="mt-1 text-sm text-slate-500">
                      {supplier.phone}
                    </p>

                    <p className="mt-1 text-sm text-slate-500">
                      {supplier.email || "No email"}
                    </p>

                    <p className="mt-2 text-xs text-slate-400">
                      {supplier.address}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {activeTab === "purchases" && canManage && (
          <section>
            <SectionTitle
              title="Purchase Orders"
              description="Create purchase orders and receive stock into batches."
              action={
                <button
                  className={buttonClass}
                  onClick={() => setShowPurchaseForm(true)}
                >
                  <Plus size={16} />
                  New Purchase
                </button>
              }
            />

            {showPurchaseForm && (
              <form
                onSubmit={submitPurchase}
                className="mb-5 grid gap-3 rounded-2xl border border-emerald-100 bg-emerald-50 p-4 sm:grid-cols-2 lg:grid-cols-3"
              >
                <select
                  className={inputClass}
                  required
                  value={purchaseForm.supplier}
                  onChange={(e) =>
                    setPurchaseForm({
                      ...purchaseForm,
                      supplier: e.target.value,
                    })
                  }
                >
                  <option value="">Select supplier</option>

                  {suppliers
                    .filter((s) => s.active)
                    .map((supplier) => (
                      <option key={supplier.id} value={supplier.id}>
                        {supplier.name}
                      </option>
                    ))}
                </select>

                <input
                  className={inputClass}
                  type="date"
                  required
                  value={purchaseForm.order_date}
                  onChange={(e) =>
                    setPurchaseForm({
                      ...purchaseForm,
                      order_date: e.target.value,
                    })
                  }
                />

                <input
                  className={inputClass}
                  type="date"
                  value={purchaseForm.expected_delivery_date}
                  onChange={(e) =>
                    setPurchaseForm({
                      ...purchaseForm,
                      expected_delivery_date: e.target.value,
                    })
                  }
                />

                <select
                  className={inputClass}
                  required
                  value={purchaseForm.medicine}
                  onChange={(e) =>
                    setPurchaseForm({
                      ...purchaseForm,
                      medicine: e.target.value,
                    })
                  }
                >
                  <option value="">Select medicine</option>

                  {medicines
                    .filter((m) => m.active)
                    .map((medicine) => (
                      <option key={medicine.id} value={medicine.id}>
                        {medicine.name}
                      </option>
                    ))}
                </select>

                <input
                  className={inputClass}
                  type="number"
                  min="1"
                  required
                  placeholder="Quantity ordered"
                  value={purchaseForm.quantity_ordered}
                  onChange={(e) =>
                    setPurchaseForm({
                      ...purchaseForm,
                      quantity_ordered: e.target.value,
                    })
                  }
                />

                <input
                  className={inputClass}
                  type="number"
                  min="0.01"
                  step="0.01"
                  required
                  placeholder="Unit cost (₹)"
                  value={purchaseForm.unit_cost}
                  onChange={(e) =>
                    setPurchaseForm({
                      ...purchaseForm,
                      unit_cost: e.target.value,
                    })
                  }
                />

                <textarea
                  className={`${inputClass} sm:col-span-2 lg:col-span-3`}
                  placeholder="Purchase notes"
                  value={purchaseForm.notes}
                  onChange={(e) =>
                    setPurchaseForm({
                      ...purchaseForm,
                      notes: e.target.value,
                    })
                  }
                />

                <div className="flex gap-2 sm:col-span-2 lg:col-span-3">
                  <button className={buttonClass} disabled={busy}>
                    Create Purchase Order
                  </button>

                  <button
                    type="button"
                    className={secondaryButtonClass}
                    onClick={() => setShowPurchaseForm(false)}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {receivingItem && (
              <form
                onSubmit={submitReceive}
                className="mb-5 grid gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:grid-cols-2 lg:grid-cols-3"
              >
                <div className="sm:col-span-2 lg:col-span-3">
                  <h3 className="font-bold text-slate-900">
                    Receive Purchase Stock
                  </h3>

                  <p className="text-sm text-slate-600">
                    {receivingItem.medicine_name ||
                      medicines.find(
                        (m) => m.id === receivingItem.medicine
                      )?.name}
                    {" · "}
                    Remaining quantity:{" "}
                    {receivingItem.quantity_ordered -
                      receivingItem.quantity_received}
                  </p>
                </div>

                <input
                  className={inputClass}
                  type="number"
                  min="1"
                  max={
                    receivingItem.quantity_ordered -
                    receivingItem.quantity_received
                  }
                  required
                  placeholder="Quantity received"
                  value={receiveForm.quantity}
                  onChange={(e) =>
                    setReceiveForm({
                      ...receiveForm,
                      quantity: e.target.value,
                    })
                  }
                />

                <input
                  className={inputClass}
                  type="number"
                  min={Number(receivingItem.unit_cost)}
                  step="0.01"
                  required
                  placeholder="Selling price (₹)"
                  value={receiveForm.selling_price}
                  onChange={(e) =>
                    setReceiveForm({
                      ...receiveForm,
                      selling_price: e.target.value,
                    })
                  }
                />

                <input
                  className={inputClass}
                  required
                  placeholder="Manufacturer batch number"
                  value={receiveForm.manufacturer_batch_number}
                  onChange={(e) =>
                    setReceiveForm({
                      ...receiveForm,
                      manufacturer_batch_number: e.target.value,
                    })
                  }
                />

                <input
                  className={inputClass}
                  type="date"
                  required
                  value={receiveForm.expiry_date}
                  onChange={(e) =>
                    setReceiveForm({
                      ...receiveForm,
                      expiry_date: e.target.value,
                    })
                  }
                />

                <input
                  className={inputClass}
                  type="date"
                  value={receiveForm.manufacture_date}
                  onChange={(e) =>
                    setReceiveForm({
                      ...receiveForm,
                      manufacture_date: e.target.value,
                    })
                  }
                />

                <div className="flex gap-2">
                  <button className={buttonClass} disabled={busy}>
                    Receive Stock
                  </button>

                  <button
                    type="button"
                    className={secondaryButtonClass}
                    onClick={() => setReceivingItem(null)}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {purchases.length === 0 ? (
              <EmptyState message="No purchase orders found." />
            ) : (
              <div className="space-y-3">
                {purchases.map((order) => (
                  <div
                    key={order.id}
                    className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="font-bold text-slate-900">
                          {order.purchase_number}
                        </h3>

                        <p className="mt-1 text-sm text-slate-500">
                          {order.supplier_name ||
                            suppliers.find(
                              (s) => s.id === order.supplier
                            )?.name ||
                            "Supplier"}
                          {" · "}
                          Ordered {formatDate(order.order_date)}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <StatusPill>{order.status}</StatusPill>

                        {["ORDERED", "PARTIALLY_RECEIVED"].includes(
                          order.status
                        ) && (
                          <button
                            className={secondaryButtonClass}
                            onClick={() => void openReceiveForm(order)}
                          >
                            Receive Stock
                          </button>
                        )}
                      </div>
                    </div>

                    {order.expected_delivery_date && (
                      <p className="mt-2 text-xs text-slate-500">
                        Expected delivery:{" "}
                        {formatDate(order.expected_delivery_date)}
                      </p>
                    )}

                    <div className="mt-3 space-y-1">
                      {order.items?.map((item: PurchaseOrderItem) => (
                        <p key={item.id} className="text-sm text-slate-600">
                          {item.medicine_name ||
                            medicines.find(
                              (m) => m.id === item.medicine
                            )?.name ||
                            `Medicine #${item.medicine}`}
                          {" — "}
                          {item.quantity_received}/{item.quantity_ordered}{" "}
                          received · Unit cost {money(item.unit_cost)}
                        </p>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {activeTab === "inventory" && (
          <section>
            <SectionTitle
              title="Inventory & Batches"
              description="Review available stock quantities and batch expiry information."
            />

            <div className="mb-5 grid gap-4 sm:grid-cols-2">
              <MetricCard
                label="Inventory Medicines"
                value={inventory.length}
                icon={Package}
              />

              <MetricCard
                label="Batch Records"
                value={batches.length}
                icon={Boxes}
                tone="sage"
              />
            </div>

            <h3 className="mb-3 font-bold text-slate-800">
              Stock Summary
            </h3>

            {inventory.length === 0 ? (
              <EmptyState message="No inventory records found." />
            ) : (
              <div className="mb-6 overflow-x-auto rounded-2xl border border-slate-100 bg-white shadow-sm">
                <table className="w-full min-w-[600px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Medicine</th>
                      <th className="px-4 py-3">Code</th>
                      <th className="px-4 py-3">Available Stock</th>
                      {canManage && (
                        <th className="px-4 py-3">Reorder Level</th>
                      )}
                      {canManage && (
                        <th className="px-4 py-3">Stock Status</th>
                      )}
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {inventory.map((item) => (
                      <tr key={item.medicine_id}>
                        <td className="px-4 py-3 font-semibold text-slate-800">
                          {item.medicine_name}
                        </td>

                        <td className="px-4 py-3">
                          {item.medicine_code ?? "—"}
                        </td>

                        <td className="px-4 py-3 font-semibold">
                          {item.total_stock}
                        </td>

                        {canManage && (
                          <td className="px-4 py-3">
                            {item.reorder_level ?? "—"}
                          </td>
                        )}

                        {canManage && (
                          <td className="px-4 py-3">
                            {item.low_stock ? (
                              <StatusPill>LOW_STOCK</StatusPill>
                            ) : (
                              <StatusPill>ACTIVE</StatusPill>
                            )}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <h3 className="mb-3 font-bold text-slate-800">
              Medicine Batches
            </h3>

            {batches.length === 0 ? (
              <EmptyState message="No batch records found." />
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-slate-100 bg-white shadow-sm">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Batch</th>
                      <th className="px-4 py-3">Medicine</th>
                      <th className="px-4 py-3">Available</th>
                      <th className="px-4 py-3">Expiry</th>
                      <th className="px-4 py-3">Selling Price</th>
                      <th className="px-4 py-3">Status</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {batches.map((batch) => (
                      <tr key={batch.id}>
                        <td className="px-4 py-3 font-semibold">
                          {batch.batch_number}
                        </td>

                        <td className="px-4 py-3">
                          {batch.medicine_name ||
                            medicines.find(
                              (m) => m.id === batch.medicine
                            )?.name ||
                            "—"}
                        </td>

                        <td className="px-4 py-3">
                          {batch.quantity_available}
                        </td>

                        <td className="px-4 py-3">
                          {formatDate(batch.expiry_date)}
                        </td>

                        <td className="px-4 py-3">
                          {money(batch.selling_price)}
                        </td>

                        <td className="px-4 py-3">
                          <StatusPill>{batch.status}</StatusPill>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {activeTab === "dispensing" && (
          <section>
            <SectionTitle
              title="Medicine Dispensing"
              description="View completed dispenses or dispense medicines to patients."
              action={
                canManage ? (
                  <button
                    className={buttonClass}
                    onClick={() => setShowDispenseForm(true)}
                  >
                    <Plus size={16} />
                    New Dispense
                  </button>
                ) : undefined
              }
            />

            {showDispenseForm && canManage && (
              <form
                onSubmit={submitDispense}
                className="mb-5 grid gap-3 rounded-2xl border border-emerald-100 bg-emerald-50 p-4 sm:grid-cols-2"
              >
                <input
                  className={inputClass}
                  type="number"
                  min="1"
                  required
                  placeholder="Patient ID"
                  value={dispenseForm.patient}
                  onChange={(e) =>
                    setDispenseForm({
                      ...dispenseForm,
                      patient: e.target.value,
                    })
                  }
                />

                <input
                  className={inputClass}
                  type="number"
                  min="1"
                  placeholder="Prescription ID (optional)"
                  value={dispenseForm.prescription}
                  onChange={(e) =>
                    setDispenseForm({
                      ...dispenseForm,
                      prescription: e.target.value,
                    })
                  }
                />

                <select
                  className={inputClass}
                  required
                  value={dispenseForm.medicine}
                  onChange={(e) =>
                    setDispenseForm({
                      ...dispenseForm,
                      medicine: e.target.value,
                    })
                  }
                >
                  <option value="">Select medicine</option>

                  {medicines
                    .filter((m) => m.active)
                    .map((medicine) => (
                      <option key={medicine.id} value={medicine.id}>
                        {medicine.name} ({medicine.strength})
                      </option>
                    ))}
                </select>

                <input
                  className={inputClass}
                  type="number"
                  min="1"
                  required
                  placeholder="Quantity"
                  value={dispenseForm.quantity}
                  onChange={(e) =>
                    setDispenseForm({
                      ...dispenseForm,
                      quantity: e.target.value,
                    })
                  }
                />

                <textarea
                  className={`${inputClass} sm:col-span-2`}
                  placeholder="Dispensing notes"
                  value={dispenseForm.notes}
                  onChange={(e) =>
                    setDispenseForm({
                      ...dispenseForm,
                      notes: e.target.value,
                    })
                  }
                />

                <p className="text-xs text-emerald-800 sm:col-span-2">
                  The backend automatically allocates stock from the
                  earliest-expiring eligible batches (FEFO).
                </p>

                <div className="flex gap-2 sm:col-span-2">
                  <button className={buttonClass} disabled={busy}>
                    Dispense Medicine
                  </button>

                  <button
                    type="button"
                    className={secondaryButtonClass}
                    onClick={() => setShowDispenseForm(false)}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {dispenses.length === 0 ? (
              <EmptyState message="No dispense records are available for your account." />
            ) : (
              <div className="space-y-3">
                {dispenses.map((dispense) => (
                  <div
                    key={dispense.id}
                    className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="font-bold text-slate-900">
                          {dispense.dispense_number}
                        </h3>

                        <p className="mt-1 text-sm text-slate-500">
                          {dispense.patient_name ||
                            `Patient #${dispense.patient}`}
                          {" · "}
                          {formatDate(
                            dispense.dispensed_at || dispense.created_at
                          )}
                        </p>
                      </div>

                      <StatusPill>{dispense.status}</StatusPill>
                    </div>

                    <div className="mt-3 space-y-1">
                      {dispense.items?.map((item) => (
                        <p key={item.id} className="text-sm text-slate-600">
                          {item.medicine_name} · {item.quantity} units ·
                          Batch {item.batch_number} ·{" "}
                          {money(item.unit_price)}
                        </p>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {activeTab === "movements" && canViewMovements && (
          <section>
            <SectionTitle
              title="Stock Movement History"
              description="Read-only audit trail of pharmacy stock changes."
            />

            {movements.length === 0 ? (
              <EmptyState message="No stock movements found." />
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-slate-100 bg-white shadow-sm">
                <table className="w-full min-w-[800px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">Medicine</th>
                      <th className="px-4 py-3">Movement</th>
                      <th className="px-4 py-3">Change</th>
                      <th className="px-4 py-3">Previous</th>
                      <th className="px-4 py-3">New Stock</th>
                      <th className="px-4 py-3">Reference</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {movements.map((movement) => (
                      <tr key={movement.id}>
                        <td className="px-4 py-3">
                          {formatDate(movement.created_at)}
                        </td>

                        <td className="px-4 py-3">
                          {movement.medicine_name ||
                            `#${movement.medicine}`}
                        </td>

                        <td className="px-4 py-3">
                          <StatusPill>
                            {movement.movement_type}
                          </StatusPill>
                        </td>

                        <td
                          className={`px-4 py-3 font-semibold ${
                            movement.quantity < 0
                              ? "text-red-600"
                              : "text-emerald-700"
                          }`}
                        >
                          {movement.quantity > 0 ? "+" : ""}
                          {movement.quantity}
                        </td>

                        <td className="px-4 py-3">
                          {movement.previous_quantity}
                        </td>

                        <td className="px-4 py-3">
                          {movement.new_quantity}
                        </td>

                        <td className="px-4 py-3">
                          {movement.reference || "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {activeTab === "alerts" && canManage && (
          <section>
            <SectionTitle
              title="Pharmacy Stock Alerts"
              description="Review active stock and expiry alerts."
            />

            {alerts.length === 0 ? (
              <EmptyState message="There are no pending pharmacy alerts." />
            ) : (
              <div className="space-y-3">
                {alerts.map((alert) => (
                  <div
                    key={alert.id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-100 bg-white p-5 shadow-sm"
                  >
                    <div className="flex items-start gap-3">
                      <span className="rounded-xl bg-amber-50 p-2 text-amber-700">
                        <AlertTriangle size={19} />
                      </span>

                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-bold text-slate-900">
                            {alert.medicine_name ||
                              `Medicine #${alert.medicine}`}
                          </h3>

                          <StatusPill>{alert.alert_type}</StatusPill>
                        </div>

                        <p className="mt-1 text-sm text-slate-600">
                          {alert.message}
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                          Created {formatDate(alert.created_at)}
                        </p>
                      </div>
                    </div>

                    <button
                      className={buttonClass}
                      disabled={busy}
                      onClick={() => void handleResolveAlert(alert.id)}
                    >
                      <CheckCircle size={16} />
                      Resolve
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </div>
    </DashboardLayout>
  );
}

export default PharmacyPage;
