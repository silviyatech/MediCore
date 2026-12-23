
import api from "./api";

import type {
  Department,
  Staff,
  DoctorProfile,
  StaffSchedule,
  StaffLeave,
  PaginatedResponse,
} from "../types/staff";

function extractResults<T>(data: T[] | PaginatedResponse<T>): T[] {
  return Array.isArray(data) ? data : data.results;
}

// Departments
export const getDepartments = async () => {
  const response = await api.get<Department[] | PaginatedResponse<Department>>(
    "/staff/departments/"
  );
  return extractResults(response.data);
};

export const createDepartment = async (data: Partial<Department>) => {
  const response = await api.post<Department>("/staff/departments/", data);
  return response.data;
};

export const updateDepartment = async (
  id: number,
  data: Partial<Department>
) => {
  const response = await api.patch<Department>(
    `/staff/departments/${id}/`,
    data
  );
  return response.data;
};

// Staff
export const getStaff = async (params = {}) => {
  const response = await api.get<Staff[] | PaginatedResponse<Staff>>(
    "/staff/",
    { params }
  );
  return extractResults(response.data);
};

export const getStaffById = async (id: number) => {
  const response = await api.get<Staff>(`/staff/${id}/`);
  return response.data;
};

export const createStaff = async (data: Partial<Staff>) => {
  const response = await api.post<Staff>("/staff/", data);
  return response.data;
};

export const updateStaff = async (
  id: number,
  data: Partial<Staff>
) => {
  const response = await api.patch<Staff>(`/staff/${id}/`, data);
  return response.data;
};

// Doctors
export const getDoctors = async () => {
  const response = await api.get<
    DoctorProfile[] | PaginatedResponse<DoctorProfile>
  >("/staff/doctors/");

  return extractResults(response.data);
};

export const createDoctorProfile = async (
  data: Partial<DoctorProfile>
) => {
  const response = await api.post<DoctorProfile>(
    "/staff/doctors/",
    data
  );
  return response.data;
};

export const updateDoctorProfile = async (
  id: number,
  data: Partial<DoctorProfile>
) => {
  const response = await api.patch<DoctorProfile>(
    `/staff/doctors/${id}/`,
    data
  );
  return response.data;
};

// Schedules
export const getSchedules = async () => {
  const response = await api.get<
    StaffSchedule[] | PaginatedResponse<StaffSchedule>
  >("/staff/schedules/");

  return extractResults(response.data);
};

export const createSchedule = async (
  data: Partial<StaffSchedule>
) => {
  const response = await api.post<StaffSchedule>(
    "/staff/schedules/",
    data
  );
  return response.data;
};

export const updateSchedule = async (
  id: number,
  data: Partial<StaffSchedule>
) => {
  const response = await api.patch<StaffSchedule>(
    `/staff/schedules/${id}/`,
    data
  );
  return response.data;
};

export const deleteSchedule = async (id: number) => {
  await api.delete(`/staff/schedules/${id}/`);
};

// Leave
export const getLeaves = async () => {
  const response = await api.get<
    StaffLeave[] | PaginatedResponse<StaffLeave>
  >("/staff/leaves/");

  return extractResults(response.data);
};

export const createLeave = async (data: Partial<StaffLeave>) => {
  const response = await api.post<StaffLeave>("/staff/leaves/", data);
  return response.data;
};

export const reviewLeave = async (
  id: number,
  decision: "APPROVED" | "REJECTED",
  remarks: string
) => {
  const response = await api.post<StaffLeave>(
    `/staff/leaves/${id}/review/`,
    {
      status: decision,
      review_remarks: remarks,
    }
  );

  return response.data;
};
