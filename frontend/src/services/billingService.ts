
import api from "./api";

import type {
  BillingDashboard,
  Invoice,
  InvoiceItem,
  InvoiceItemPayload,
  InvoicePayload,
  Payment,
  PaymentPayload,
  PaymentTransaction,
  Refund,
  RefundPayload,
  ServicePrice,
  ServicePricePayload,
} from "../types/billing";

interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

function extractResults<T>(
  data: T[] | PaginatedResponse<T>
): T[] {
  return Array.isArray(data) ? data : data.results ?? [];
}

export const getBillingDashboard = async (): Promise<BillingDashboard> => {
  const response = await api.get<BillingDashboard>("/billing/dashboard/");
  return response.data;
};

export const getInvoices = async (
  filters: { patient?: number; status?: string } = {}
): Promise<Invoice[]> => {
  const response = await api.get<
    Invoice[] | PaginatedResponse<Invoice>
  >("/billing/invoices/", { params: filters });

  return extractResults(response.data);
};

export const getInvoice = async (id: number): Promise<Invoice> => {
  const response = await api.get<Invoice>(`/billing/invoices/${id}/`);
  return response.data;
};

export const createInvoice = async (
  payload: InvoicePayload
): Promise<Invoice> => {
  const response = await api.post<Invoice>(
    "/billing/invoices/",
    payload
  );
  return response.data;
};

export const updateInvoice = async (
  id: number,
  payload: Partial<InvoicePayload>
): Promise<Invoice> => {
  const response = await api.patch<Invoice>(
    `/billing/invoices/${id}/`,
    payload
  );
  return response.data;
};

export const issueInvoice = async (id: number): Promise<Invoice> => {
  const response = await api.post<{ invoice: Invoice }>(
    `/billing/invoices/${id}/issue/`
  );
  return response.data.invoice;
};

export const getInvoiceItems = async (
  invoiceId: number
): Promise<InvoiceItem[]> => {
  const response = await api.get<
    InvoiceItem[] | PaginatedResponse<InvoiceItem>
  >(`/billing/invoices/${invoiceId}/items/`);

  return extractResults(response.data);
};

export const addInvoiceItem = async (
  invoiceId: number,
  payload: InvoiceItemPayload
): Promise<InvoiceItem> => {
  const response = await api.post<InvoiceItem>(
    `/billing/invoices/${invoiceId}/items/`,
    payload
  );
  return response.data;
};

export const updateInvoiceItem = async (
  invoiceId: number,
  itemId: number,
  payload: Partial<InvoiceItemPayload>
): Promise<InvoiceItem> => {
  const response = await api.patch<InvoiceItem>(
    `/billing/invoices/${invoiceId}/items/${itemId}/`,
    payload
  );
  return response.data;
};

export const deleteInvoiceItem = async (
  invoiceId: number,
  itemId: number
): Promise<void> => {
  await api.delete(
    `/billing/invoices/${invoiceId}/items/${itemId}/`
  );
};

export const getServicePrices = async (): Promise<ServicePrice[]> => {
  const response = await api.get<
    ServicePrice[] | PaginatedResponse<ServicePrice>
  >("/billing/service-prices/");

  return extractResults(response.data);
};

export const createServicePrice = async (
  payload: ServicePricePayload
): Promise<ServicePrice> => {
  const response = await api.post<ServicePrice>(
    "/billing/service-prices/",
    payload
  );
  return response.data;
};

export const updateServicePrice = async (
  id: number,
  payload: Partial<ServicePricePayload>
): Promise<ServicePrice> => {
  const response = await api.patch<ServicePrice>(
    `/billing/service-prices/${id}/`,
    payload
  );
  return response.data;
};

export const getPayments = async (): Promise<Payment[]> => {
  const response = await api.get<
    Payment[] | PaginatedResponse<Payment>
  >("/billing/payments/");

  return extractResults(response.data);
};

export const createPayment = async (
  payload: PaymentPayload
): Promise<Payment> => {
  const response = await api.post<Payment>(
    "/billing/payments/",
    payload
  );
  return response.data;
};

export const getPaymentTransactions = async (
  paymentId?: number
): Promise<PaymentTransaction[]> => {
  const response = await api.get<
    PaymentTransaction[] | PaginatedResponse<PaymentTransaction>
  >("/billing/payment-transactions/", {
    params: paymentId ? { payment: paymentId } : {},
  });

  return extractResults(response.data);
};

export const getRefunds = async (): Promise<Refund[]> => {
  const response = await api.get<
    Refund[] | PaginatedResponse<Refund>
  >("/billing/refunds/");

  return extractResults(response.data);
};

export const createRefund = async (
  payload: RefundPayload
): Promise<Refund> => {
  const response = await api.post<Refund>(
    "/billing/refunds/",
    payload
  );
  return response.data;
};

export const processRefund = async (
  id: number
): Promise<{
  message: string;
  refund_number: string;
  refund_amount: string;
  payment_status: string;
  invoice_status: string;
  invoice_paid_amount: string;
  invoice_balance_due: string;
}> => {
  const response = await api.post(
    `/billing/refunds/${id}/process/`
  );
  return response.data;
};
