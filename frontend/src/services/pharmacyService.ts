
import api from "./api";
import type {
  MedicineCategory,
  Medicine,
  Supplier,
  PurchaseOrder,
  MedicineBatch,
  InventoryItem,
  StockMovement,
  MedicineDispense,
  PharmacyStockAlert,
  PharmacyDashboard,
  PurchaseOrderPayload,
  ReceiveStockPayload,
  DispensePayload,
} from "../types/pharmacy";

import type { PurchaseOrderItem } from "../types/pharmacy";

type ListResponse<T> = T[] | { results: T[] };

function extractList<T>(data: ListResponse<T>): T[] {
  return Array.isArray(data) ? data : data.results ?? [];
}

export const getPharmacyDashboard = async () => {
  const response = await api.get<PharmacyDashboard>("/pharmacy/dashboard/");
  return response.data;
};

export const getCategories = async () => {
  const response = await api.get<ListResponse<MedicineCategory>>(
    "/pharmacy/categories/"
  );
  return extractList(response.data);
};

export const createCategory = async (data: Partial<MedicineCategory>) => {
  const response = await api.post("/pharmacy/categories/", data);
  return response.data;
};

export const updateCategory = async (
  id: number,
  data: Partial<MedicineCategory>
) => {
  const response = await api.patch(`/pharmacy/categories/${id}/`, data);
  return response.data;
};

export const getMedicines = async (params?: {
  search?: string;
  category?: number;
}) => {
  const response = await api.get<ListResponse<Medicine>>(
    "/pharmacy/medicines/",
    { params }
  );
  return extractList(response.data);
};

export const createMedicine = async (data: Partial<Medicine>) => {
  const response = await api.post("/pharmacy/medicines/", data);
  return response.data;
};

export const updateMedicine = async (
  id: number,
  data: Partial<Medicine>
) => {
  const response = await api.patch(`/pharmacy/medicines/${id}/`, data);
  return response.data;
};

export const getSuppliers = async () => {
  const response = await api.get<ListResponse<Supplier>>(
    "/pharmacy/suppliers/"
  );
  return extractList(response.data);
};

export const createSupplier = async (data: Partial<Supplier>) => {
  const response = await api.post("/pharmacy/suppliers/", data);
  return response.data;
};

export const updateSupplier = async (
  id: number,
  data: Partial<Supplier>
) => {
  const response = await api.patch(`/pharmacy/suppliers/${id}/`, data);
  return response.data;
};

export const getPurchaseOrders = async (params?: {
  supplier?: number;
  status?: string;
}) => {
  const response = await api.get<ListResponse<PurchaseOrder>>(
    "/pharmacy/purchases/",
    { params }
  );
  return extractList(response.data);
};

export const createPurchaseOrder = async (data: PurchaseOrderPayload) => {
  const response = await api.post("/pharmacy/purchases/", data);
  return response.data as PurchaseOrder;
};

export const getPurchaseOrder = async (id: number) => {
  const response = await api.get<PurchaseOrder>(
    `/pharmacy/purchases/${id}/`
  );
  return response.data;
};

export const getPurchaseOrderItems = async (orderId: number) => {
  const response = await api.get<ListResponse<PurchaseOrderItem>>(
    `/pharmacy/purchases/${orderId}/items/`
  );
  return extractList(response.data);
};

export const receivePurchaseStock = async (
  itemId: number,
  data: ReceiveStockPayload
) => {
  const response = await api.post(
    `/pharmacy/purchases/items/${itemId}/receive/`,
    data
  );
  return response.data;
};

export const getBatches = async (medicine?: number) => {
  const response = await api.get<ListResponse<MedicineBatch>>(
    "/pharmacy/batches/",
    { params: medicine ? { medicine } : {} }
  );
  return extractList(response.data);
};

export const getInventory = async () => {
  const response = await api.get<ListResponse<InventoryItem>>(
    "/pharmacy/inventory/"
  );
  return extractList(response.data);
};

export const getDispenses = async () => {
  const response = await api.get<ListResponse<MedicineDispense>>(
    "/pharmacy/dispenses/"
  );
  return extractList(response.data);
};

export const createDispense = async (data: DispensePayload) => {
  const response = await api.post("/pharmacy/dispenses/", data);
  return response.data as MedicineDispense;
};

export const getStockMovements = async () => {
  const response = await api.get<ListResponse<StockMovement>>(
    "/pharmacy/stock-movements/"
  );
  return extractList(response.data);
};

export const getStockAlerts = async (resolved?: boolean) => {
  const response = await api.get<ListResponse<PharmacyStockAlert>>(
    "/pharmacy/alerts/",
    { params: resolved === undefined ? {} : { resolved } }
  );
  return extractList(response.data);
};

export const resolveStockAlert = async (id: number) => {
  const response = await api.patch(
    `/pharmacy/alerts/${id}/resolve/`
  );
  return response.data;
};
