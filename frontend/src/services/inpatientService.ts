import api from "./api";

import type {
  Ward,
  Room,
  Bed,
  InpatientAdmission,
  BedAllocation,
  BedTransfer,
  DischargeSummary,
  InpatientStatusHistory,
  InpatientDashboard,
  BedAvailability,
} from "../types/inpatient";

interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

function extractResults<T>(
  data: T[] | PaginatedResponse<T>
): T[] {
  return Array.isArray(data) ? data : data.results;
}

// Dashboard
export const getInpatientDashboard = async (): Promise<InpatientDashboard> => {
  const response = await api.get<InpatientDashboard>(
    "/inpatient/dashboard/"
  );
  return response.data;
};

// Wards
export const getWards = async (): Promise<Ward[]> => {
  const response = await api.get<Ward[] | PaginatedResponse<Ward>>(
    "/inpatient/wards/"
  );
  return extractResults(response.data);
};

export const createWard = async (
  data: Partial<Ward>
): Promise<Ward> => {
  const response = await api.post<Ward>(
    "/inpatient/wards/",
    data
  );
  return response.data;
};

export const updateWard = async (
  id: number,
  data: Partial<Ward>
): Promise<Ward> => {
  const response = await api.patch<Ward>(
    `/inpatient/wards/${id}/`,
    data
  );
  return response.data;
};

export const deleteWard = async (id: number): Promise<void> => {
  await api.delete(`/inpatient/wards/${id}/`);
};

// Rooms
export const getRooms = async (
  params: Record<string, unknown> = {}
): Promise<Room[]> => {
  const response = await api.get<Room[] | PaginatedResponse<Room>>(
    "/inpatient/rooms/",
    { params }
  );
  return extractResults(response.data);
};

export const createRoom = async (
  data: Partial<Room>
): Promise<Room> => {
  const response = await api.post<Room>(
    "/inpatient/rooms/",
    data
  );
  return response.data;
};

export const updateRoom = async (
  id: number,
  data: Partial<Room>
): Promise<Room> => {
  const response = await api.patch<Room>(
    `/inpatient/rooms/${id}/`,
    data
  );
  return response.data;
};

export const deleteRoom = async (id: number): Promise<void> => {
  await api.delete(`/inpatient/rooms/${id}/`);
};

// Beds
export const getBeds = async (
  params: Record<string, unknown> = {}
): Promise<Bed[]> => {
  const response = await api.get<Bed[] | PaginatedResponse<Bed>>(
    "/inpatient/beds/",
    { params }
  );
  return extractResults(response.data);
};

export const createBed = async (
  data: Partial<Bed>
): Promise<Bed> => {
  const response = await api.post<Bed>(
    "/inpatient/beds/",
    data
  );
  return response.data;
};

export const updateBed = async (
  id: number,
  data: Partial<Bed>
): Promise<Bed> => {
  const response = await api.patch<Bed>(
    `/inpatient/beds/${id}/`,
    data
  );
  return response.data;
};

export const deleteBed = async (id: number): Promise<void> => {
  await api.delete(`/inpatient/beds/${id}/`);
};

export const getBedAvailability = async (
  ward?: number
): Promise<BedAvailability> => {
  const response = await api.get<BedAvailability>(
    "/inpatient/beds/availability/",
    { params: ward ? { ward } : {} }
  );
  return response.data;
};

// Admissions
export const getAdmissions = async (
  params: Record<string, unknown> = {}
): Promise<InpatientAdmission[]> => {
  const response = await api.get<
    InpatientAdmission[] | PaginatedResponse<InpatientAdmission>
  >("/inpatient/admissions/", { params });

  return extractResults(response.data);
};

export const createAdmission = async (
  data: Record<string, unknown>
): Promise<InpatientAdmission> => {
  const response = await api.post<InpatientAdmission>(
    "/inpatient/admissions/",
    data
  );
  return response.data;
};

export const updateAdmission = async (
  id: number,
  data: Record<string, unknown>
): Promise<InpatientAdmission> => {
  const response = await api.patch<InpatientAdmission>(
    `/inpatient/admissions/${id}/`,
    data
  );
  return response.data;
};

export const updateAdmissionStatus = async (
  id: number,
  admission_status: string,
  notes: string
) => {
  const response = await api.post(
    `/inpatient/admissions/${id}/status/`,
    { admission_status, notes }
  );
  return response.data;
};

export const dischargeAdmission = async (
  id: number,
  data: Record<string, unknown>
) => {
  const response = await api.post<{
    detail: string;
    admission: InpatientAdmission;
    discharge_summary: DischargeSummary;
  }>(
    `/inpatient/admissions/${id}/discharge/`,
    data
  );
  return response.data;
};

// Bed allocations
export const getAllocations = async (
  params: Record<string, unknown> = {}
): Promise<BedAllocation[]> => {
  const response = await api.get<
    BedAllocation[] | PaginatedResponse<BedAllocation>
  >("/inpatient/allocations/", { params });

  return extractResults(response.data);
};

export const createAllocation = async (
  admission: number,
  bed: number
): Promise<BedAllocation> => {
  const response = await api.post<BedAllocation>(
    "/inpatient/allocations/",
    { admission, bed }
  );
  return response.data;
};

export const releaseAllocation = async (
  id: number,
  release_notes: string
) => {
  const response = await api.post(
    `/inpatient/allocations/${id}/release/`,
    { release_notes }
  );
  return response.data;
};

// Bed transfers
export const getTransfers = async (
  params: Record<string, unknown> = {}
): Promise<BedTransfer[]> => {
  const response = await api.get<
    BedTransfer[] | PaginatedResponse<BedTransfer>
  >("/inpatient/transfers/", { params });

  return extractResults(response.data);
};

export const createTransfer = async (
  data: Record<string, unknown>
): Promise<BedTransfer> => {
  const response = await api.post<BedTransfer>(
    "/inpatient/transfers/",
    data
  );
  return response.data;
};

// Admission history
export const getAdmissionHistory = async (
  admissionId: number
): Promise<InpatientStatusHistory[]> => {
  const response = await api.get<
    InpatientStatusHistory[] | PaginatedResponse<InpatientStatusHistory>
  >(`/inpatient/admissions/${admissionId}/history/`);

  return extractResults(response.data);
};