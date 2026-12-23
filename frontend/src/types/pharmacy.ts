
export type DosageForm =
  | "TABLET"
  | "CAPSULE"
  | "SYRUP"
  | "INJECTION"
  | "CREAM"
  | "DROPS"
  | "INHALER"
  | "OTHER";

export type PurchaseOrderStatus =
  | "DRAFT"
  | "ORDERED"
  | "PARTIALLY_RECEIVED"
  | "RECEIVED"
  | "CANCELLED";

export interface MedicineCategory {
  id: number;
  name: string;
  description: string;
  active: boolean;
  created_at?: string;
}

export interface Medicine {
  id: number;
  category: number;
  category_name?: string;
  name: string;
  generic_name: string;
  medicine_code: string;
  manufacturer: string;
  dosage_form: DosageForm;
  strength: string;
  unit: string;
  description: string;
  reorder_level: number;
  active: boolean;
}

export interface Supplier {
  id: number;
  name: string;
  contact_person: string;
  email: string;
  phone: string;
  address: string;
  tax_registration_number: string;
  active: boolean;
}

export interface PurchaseOrderItem {
  id: number;
  medicine: number;
  medicine_name?: string;
  quantity_ordered: number;
  quantity_received: number;
  unit_cost: string | number;
}

export interface PurchaseOrder {
  id: number;
  purchase_number: string;
  supplier: number;
  supplier_name?: string;
  status: PurchaseOrderStatus;
  order_date: string;
  expected_delivery_date: string | null;
  notes: string;
  items: PurchaseOrderItem[];
}

export interface MedicineBatch {
  id: number;
  batch_number: string;
  medicine: number;
  medicine_name?: string;
  purchase_order_item: number | null;
  manufacturer_batch_number: string;
  manufacture_date: string | null;
  expiry_date: string;
  quantity_received: number;
  quantity_available: number;
  purchase_price: string | number;
  selling_price: string | number;
  status: "ACTIVE" | "EXPIRED" | "QUARANTINED" | "DEPLETED";
  received_at: string;
}

export interface InventoryItem {
  medicine_id: number;
  medicine_name: string;
  medicine_code?: string;
  total_stock: number;
  reorder_level?: number;
  low_stock?: boolean;
}

export interface StockMovement {
  id: number;
  medicine: number;
  medicine_name?: string;
  batch: number;
  movement_type:
    | "PURCHASE"
    | "DISPENSE"
    | "RETURN"
    | "ADJUSTMENT"
    | "EXPIRED"
    | "DAMAGED";
  quantity: number;
  previous_quantity: number;
  new_quantity: number;
  reference: string;
  notes: string;
  performed_by: number;
  created_at: string;
}

export interface DispenseItem {
  id: number;
  medicine: number;
  medicine_name: string;
  batch: number;
  batch_number: string;
  quantity: number;
  unit_price: string | number;
}

export interface MedicineDispense {
  id: number;
  dispense_number: string;
  patient: number;
  patient_name?: string;
  prescription: number | null;
  dispensed_by: number;
  status: "PENDING" | "DISPENSED" | "CANCELLED";
  notes: string;
  dispensed_at: string | null;
  created_at: string;
  items: DispenseItem[];
}

export interface PharmacyStockAlert {
  id: number;
  medicine: number;
  medicine_name?: string;
  batch: number | null;
  batch_number?: string | null;
  alert_type:
    | "LOW_STOCK"
    | "OUT_OF_STOCK"
    | "EXPIRING_SOON"
    | "EXPIRED";
  message: string;
  is_resolved: boolean;
  created_at: string;
  resolved_at: string | null;
}

export interface PharmacyDashboard {
  total_medicines: number;
  total_suppliers: number;
  total_active_batches: number;
  total_available_stock: number;
  low_stock_medicines: number;
  expired_batches: number;
  pending_purchase_orders: number;
  pending_alerts: number;
  today_dispenses: number;
}

export interface PurchaseOrderPayload {
  supplier: number;
  order_date: string;
  expected_delivery_date?: string | null;
  notes?: string;
  items: {
    medicine: number;
    quantity_ordered: number;
    unit_cost: number;
  }[];
}

export interface ReceiveStockPayload {
  quantity: number;
  selling_price: number;
  manufacturer_batch_number: string;
  expiry_date: string;
  manufacture_date?: string | null;
}

export interface DispensePayload {
  patient: number;
  prescription?: number | null;
  items: {
    medicine: number;
    quantity: number;
  }[];
  notes?: string;
}
