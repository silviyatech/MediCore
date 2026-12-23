
import api from "./api";

import type {
  Patient,
  PatientCreateData,
  PatientUpdateData,
  PaginatedPatients,
  PatientAddress,
  EmergencyContact,
} from "../types/patient";

export interface PatientFilters {
  search?: string;
  gender?: string;
  blood_group?: string;
  is_active?: boolean;
  ordering?: string;
  page?: number;
}

export type PatientAddressData = Omit<
  PatientAddress,
  "id" | "patient" | "created_at"
>;

export type EmergencyContactData = Omit<
  EmergencyContact,
  "id" | "patient" | "created_at"
>;

// Patient list
export const getPatients = async (
  page = 1
): Promise<PaginatedPatients> => {
  const response = await api.get<PaginatedPatients>("/patients/", {
    params: { page },
  });

  return response.data;
};

// Filter and search patients
export const getFilteredPatients = async (
  filters: PatientFilters = {}
): Promise<PaginatedPatients> => {
  const response = await api.get<PaginatedPatients>("/patients/", {
    params: filters,
  });

  return response.data;
};

// Patient details
export const getPatientById = async (
  id: number
): Promise<Patient> => {
  const response = await api.get<Patient>(`/patients/${id}/`);

  return response.data;
};

// Register patient
export const createPatient = async (
  data: PatientCreateData
): Promise<Patient> => {
  const response = await api.post<Patient>("/patients/", data);

  return response.data;
};

// Update patient
export const updatePatient = async (
  id: number,
  data: PatientUpdateData
): Promise<Patient> => {
  const response = await api.patch<Patient>(
    `/patients/${id}/`,
    data
  );

  return response.data;
};

// Deactivate patient
export const deactivatePatient = async (
  id: number
): Promise<void> => {
  await api.patch(`/patients/${id}/deactivate/`, {
    is_active: false,
  });
};

// Create patient address
export const createPatientAddress = async (
  patientId: number,
  data: PatientAddressData
): Promise<PatientAddress> => {
  const response = await api.post<PatientAddress>(
    `/patients/${patientId}/addresses/`,
    data
  );

  return response.data;
};

// Update patient address
export const updatePatientAddress = async (
  patientId: number,
  addressId: number,
  data: Partial<PatientAddressData>
): Promise<PatientAddress> => {
  const response = await api.patch<PatientAddress>(
    `/patients/${patientId}/addresses/${addressId}/`,
    data
  );

  return response.data;
};

// Delete patient address
export const deletePatientAddress = async (
  patientId: number,
  addressId: number
): Promise<void> => {
  await api.delete(
    `/patients/${patientId}/addresses/${addressId}/`
  );
};

// Create emergency contact
export const createEmergencyContact = async (
  patientId: number,
  data: EmergencyContactData
): Promise<EmergencyContact> => {
  const response = await api.post<EmergencyContact>(
    `/patients/${patientId}/emergency-contacts/`,
    data
  );

  return response.data;
};

// Update emergency contact
export const updateEmergencyContact = async (
  patientId: number,
  contactId: number,
  data: Partial<EmergencyContactData>
): Promise<EmergencyContact> => {
  const response = await api.patch<EmergencyContact>(
    `/patients/${patientId}/emergency-contacts/${contactId}/`,
    data
  );

  return response.data;
};

// Delete emergency contact
export const deleteEmergencyContact = async (
  patientId: number,
  contactId: number
): Promise<void> => {
  await api.delete(
    `/patients/${patientId}/emergency-contacts/${contactId}/`
  );
};
