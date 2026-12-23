
import api from "./api";

import type {
  Prescription,
  PrescriptionItem,
  PrescriptionPayload,
  PrescriptionItemPayload,
} from "../types/medicalRecord";

export const createPrescription = async (
  recordId: number,
  payload: PrescriptionPayload
): Promise<Prescription> => {
  const response = await api.post<Prescription>(
    `/medical-records/${recordId}/prescriptions/`,
    payload
  );

  return response.data;
};

export const updatePrescription = async (
  recordId: number,
  prescriptionId: number,
  payload: Partial<PrescriptionPayload>
): Promise<Prescription> => {
  const response = await api.patch<Prescription>(
    `/medical-records/${recordId}/prescriptions/${prescriptionId}/`,
    payload
  );

  return response.data;
};

export const createPrescriptionItem = async (
  recordId: number,
  prescriptionId: number,
  payload: PrescriptionItemPayload
): Promise<PrescriptionItem> => {
  const response = await api.post<PrescriptionItem>(
    `/medical-records/${recordId}/prescriptions/${prescriptionId}/items/`,
    payload
  );

  return response.data;
};

export const updatePrescriptionItem = async (
  recordId: number,
  prescriptionId: number,
  itemId: number,
  payload: PrescriptionItemPayload
): Promise<PrescriptionItem> => {
  const response = await api.patch<PrescriptionItem>(
    `/medical-records/${recordId}/prescriptions/${prescriptionId}/items/${itemId}/`,
    payload
  );

  return response.data;
};

export const deletePrescriptionItem = async (
  recordId: number,
  prescriptionId: number,
  itemId: number
): Promise<void> => {
  await api.delete(
    `/medical-records/${recordId}/prescriptions/${prescriptionId}/items/${itemId}/`
  );
};
