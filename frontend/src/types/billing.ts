
export type ChargeType =
  | "CONSULTATION"
  | "LABORATORY"
  | "PHARMACY"
  | "PROCEDURE"
  | "BED"
  | "OTHER";

export type InvoiceStatus =
  | "DRAFT"
  | "ISSUED"
  | "PARTIALLY_PAID"
  | "PAID"
  | "CANCELLED"
  | "REFUNDED";

export type PaymentMethod =
  | "CASH"
  | "CARD"
  | "UPI"
  | "ONLINE"
  | "INSURANCE"
  | "OTHER";

export type PaymentStatus =
  | "PENDING"
  | "SUCCESS"
  | "FAILED"
  | "PARTIALLY_REFUNDED"
  | "REFUNDED";

export type RefundStatus =
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "PROCESSED";

export interface ServicePrice {
  id: number;
  name: string;
  code: string;
  charge_type: ChargeType;
  description: string;
  unit_price: string | number;
  tax_rate: string | number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface InvoiceItem {
  id: number;
  invoice: number;
  service_price: number | null;
  charge_type: ChargeType;
  description: string;
  quantity: number;
  unit_price: string | number;
  discount_amount: string | number;
  tax_rate: string | number;
  line_total: string | number;
  created_at: string;
}

export interface Invoice {
  id: number;
  invoice_number: string;
  patient: number;
  appointment: number | null;
  issued_by: number;
  invoice_date: string;
  due_date: string;
  subtotal: string | number;
  discount_amount: string | number;
  tax_amount: string | number;
  total_amount: string | number;
  paid_amount: string | number;
  balance_due: string | number;
  status: InvoiceStatus;
  notes: string;
  items: InvoiceItem[];
  created_at: string;
  updated_at: string;
}

export interface Payment {
  id: number;
  payment_number: string;
  invoice: number;
  amount: string | number;
  payment_method: PaymentMethod;
  status: PaymentStatus;
  transaction_reference: string;
  idempotency_key: string | null;
  received_by: number;
  paid_at: string | null;
  notes: string;
  created_at: string;
}

export interface Refund {
  id: number;
  refund_number: string;
  payment: number;
  amount: string | number;
  reason: string;
  status: RefundStatus;
  requested_by: number;
  processed_by: number | null;
  refund_reference: string;
  processed_at: string | null;
  created_at: string;
}

export interface PaymentTransaction {
  id: number;
  payment: number;
  transaction_type:
    | "INITIATED"
    | "AUTHORIZED"
    | "CAPTURED"
    | "FAILED"
    | "REFUNDED";
  provider: string;
  provider_reference: string;
  amount: string | number;
  response_code: string;
  response_message: string;
  created_at: string;
}

export interface InvoiceSummary {
  total_invoices: number;
  draft: number;
  issued: number;
  partially_paid: number;
  paid: number;
  cancelled: number;
  total_billed: string | number | null;
  outstanding: string | number | null;
}

export interface PaymentSummary {
  payment_count: number;
  gross_collections: string | number | null;
}

export interface RefundSummary {
  refund_count: number;
  total_refunded: string | number | null;
}

export interface BillingDashboard {
  invoice_summary: InvoiceSummary;
  payment_summary: PaymentSummary;
  refund_summary: RefundSummary;
  net_collections: string | number;
  recent_payments: Payment[];
  recent_invoices: Invoice[];
}

export interface InvoicePayload {
  patient: number;
  appointment?: number | null;
  invoice_date: string;
  due_date: string;
  notes?: string;
}

export interface InvoiceItemPayload {
  service_price?: number | null;
  charge_type: ChargeType;
  description: string;
  quantity: number;
  unit_price: number;
  discount_amount: number;
  tax_rate: number;
}

export interface PaymentPayload {
  invoice: number;
  amount: number;
  payment_method: PaymentMethod;
  transaction_reference?: string;
  idempotency_key?: string;
  notes?: string;
}

export interface RefundPayload {
  payment: number;
  amount: number;
  reason: string;
}

export interface ServicePricePayload {
  name: string;
  code: string;
  charge_type: ChargeType;
  description: string;
  unit_price: number;
  tax_rate: number;
  is_active: boolean;
}
