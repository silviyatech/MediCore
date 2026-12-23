import api from "./api";

import type {
  LabCategory,
  LabTest,
  LabOrder,
  LabSample,
  LabSampleHistory,
  LabResult,
  LabDashboardStats,
  CreateLabOrderData,
  CreateLabCategoryData,
  CreateLabTestData,
  CreateLabResultData,
  LabSampleStatus,
  LabVerificationStatus,
} from "../types/laboratory";

// Dashboard
export const getLabDashboard = async (): Promise<LabDashboardStats> => {
  const response = await api.get<LabDashboardStats>(
    "/laboratory/dashboard/"
  );
  return response.data;
};

// Categories
export const getLabCategories = async (): Promise<LabCategory[]> => {
  const response = await api.get<
    LabCategory[] | { results: LabCategory[] }
  >("/laboratory/categories/");

  return extractResults(response.data);
};

export const createLabCategory = async (
  data: CreateLabCategoryData
): Promise<LabCategory> => {
  const response = await api.post<LabCategory>(
    "/laboratory/categories/",
    data
  );
  return response.data;
};

export const updateLabCategory = async (
  id: number,
  data: Partial<CreateLabCategoryData>
): Promise<LabCategory> => {
  const response = await api.patch<LabCategory>(
    `/laboratory/categories/${id}/`,
    data
  );
  return response.data;
};

export const deactivateLabCategory = async (
  id: number
): Promise<void> => {
  await api.delete(`/laboratory/categories/${id}/`);
};

// Tests
export const getLabTests = async (
  category?: number
): Promise<LabTest[]> => {
  const response = await api.get<
    LabTest[] | { results: LabTest[] }
  >("/laboratory/tests/", {
    params: category ? { category } : {},
  });

  return extractResults(response.data);
};

export const createLabTest = async (
  data: CreateLabTestData
): Promise<LabTest> => {
  const response = await api.post<LabTest>(
    "/laboratory/tests/",
    data
  );
  return response.data;
};

export const updateLabTest = async (
  id: number,
  data: Partial<CreateLabTestData>
): Promise<LabTest> => {
  const response = await api.patch<LabTest>(
    `/laboratory/tests/${id}/`,
    data
  );
  return response.data;
};

export const deactivateLabTest = async (
  id: number
): Promise<void> => {
  await api.delete(`/laboratory/tests/${id}/`);
};

// Orders
export const getLabOrders = async (): Promise<LabOrder[]> => {
  const response = await api.get<LabOrder[]>("/laboratory/orders/");
  return response.data;
};

export const createLabOrder = async (
  data: CreateLabOrderData
): Promise<LabOrder> => {
  const response = await api.post<LabOrder>(
    "/laboratory/orders/",
    data
  );
  return response.data;
};

export const updateLabOrderNotes = async (
  id: number,
  clinical_notes: string
): Promise<LabOrder> => {
  const response = await api.patch<LabOrder>(
    `/laboratory/orders/${id}/`,
    { clinical_notes }
  );
  return response.data;
};

export const getLabOrderItems = async (
  orderId: number
): Promise<LabOrder["items"]> => {
  const response = await api.get<LabOrder["items"]>(
    `/laboratory/orders/${orderId}/items/`
  );
  return response.data;
};

// Samples
export const getLabSamples = async (
  status?: LabSampleStatus
): Promise<LabSample[]> => {
  const response = await api.get<LabSample[]>(
    "/laboratory/samples/",
    { params: status ? { status } : {} }
  );
  return response.data;
};

export const collectLabSample = async (
  orderItemId: number,
  notes: string
): Promise<LabSample> => {
  const response = await api.post<LabSample>(
    `/laboratory/order-items/${orderItemId}/collect-sample/`,
    { notes }
  );
  return response.data;
};

export const updateLabSampleStatus = async (
  sampleId: number,
  status: LabSampleStatus,
  notes = "",
  rejection_reason = ""
): Promise<LabSample> => {
  const response = await api.patch<LabSample>(
    `/laboratory/samples/${sampleId}/status/`,
    { status, notes, rejection_reason }
  );
  return response.data;
};

export const getLabSampleHistory = async (
  sampleId: number
): Promise<LabSampleHistory[]> => {
  const response = await api.get<LabSampleHistory[]>(
    `/laboratory/samples/${sampleId}/history/`
  );
  return response.data;
};

// Results
export const getLabResults = async (): Promise<LabResult[]> => {
  const response = await api.get<LabResult[]>("/laboratory/results/");
  return response.data;
};

export const createLabResult = async (
  sampleId: number,
  data: CreateLabResultData
): Promise<LabResult> => {
  const response = await api.post<LabResult>(
    `/laboratory/samples/${sampleId}/results/`,
    data
  );
  return response.data;
};

export const verifyLabResult = async (
  resultId: number,
  status: Exclude<LabVerificationStatus, "PENDING">,
  review_notes: string
) => {
  const response = await api.post(
    `/laboratory/results/${resultId}/verify/`,
    { status, review_notes }
  );
  return response.data;
};

// Patient released reports
export const getPatientLabReports = async (): Promise<LabResult[]> => {
  const response = await api.get<LabResult[]>(
    "/laboratory/patient/reports/"
  );
  return response.data;
};

function extractResults<T>(
  data: T[] | { results: T[] }
): T[] {
  return Array.isArray(data) ? data : data.results;
}