
import api from "./api";

import type {
  Appointment,
  AppointmentCreateData,
  AppointmentFilters,
  AppointmentHistory,
  PaginatedAppointments,
} from "../types/appointment";

export const getAppointments = async (
  filters: AppointmentFilters = {}
): Promise<PaginatedAppointments> => {
  const response = await api.get("/appointments/", {
    params: filters,
  });

  return response.data;
};

export const getAppointmentById = async (
  id: number
): Promise<Appointment> => {
  const response = await api.get(`/appointments/${id}/`);
  return response.data;
};

export const createAppointment = async (
  data: AppointmentCreateData
): Promise<Appointment> => {
  const response = await api.post("/appointments/", data);
  return response.data;
};

export const cancelAppointment = async (
  id: number,
  cancellation_reason: string
): Promise<Appointment> => {
  const response = await api.post(
    `/appointments/${id}/cancel/`,
    { cancellation_reason }
  );

  return response.data;
};

export const rescheduleAppointment = async (
  id: number,
  data: Partial<AppointmentCreateData>
): Promise<Appointment> => {
  const response = await api.patch(
    `/appointments/${id}/reschedule/`,
    data
  );

  return response.data;
};

export const checkInAppointment = async (id: number) => {
  const response = await api.post(
    `/appointments/${id}/check-in/`
  );

  return response.data;
};

export const getAppointmentHistory = async (
  id: number
): Promise<AppointmentHistory[]> => {
  const response = await api.get(
    `/appointments/${id}/history/`
  );

  return Array.isArray(response.data)
    ? response.data
    : response.data.results ?? [];
};
