
import api from "./api";

import type {
  Diagnosis,
  DiagnosisPayload,
  MedicalRecord,
  MedicalRecordAttachment,
  MedicalRecordPayload,
  PaginatedMedicalRecords,
} from "../types/medicalRecord";

function extractRecords(
  data: PaginatedMedicalRecords | MedicalRecord[]
): MedicalRecord[] {
  return Array.isArray(data) ? data : data.results ?? [];
}

export const getMedicalRecords = async (): Promise<MedicalRecord[]> => {
  const response = await api.get<
    PaginatedMedicalRecords | MedicalRecord[]
  >("/medical-records/");

  return extractRecords(response.data);
};

export const getMedicalRecord = async (
  id: number
): Promise<MedicalRecord> => {
  const response = await api.get<MedicalRecord>(
    `/medical-records/${id}/`
  );

  return response.data;
};

export const createMedicalRecord = async (
  payload: MedicalRecordPayload
): Promise<MedicalRecord> => {
  const response = await api.post<MedicalRecord>(
    "/medical-records/",
    payload
  );

  return response.data;
};

export const updateMedicalRecord = async (
  id: number,
  payload: Partial<MedicalRecordPayload>
): Promise<MedicalRecord> => {
  const response = await api.patch<MedicalRecord>(
    `/medical-records/${id}/`,
    payload
  );

  return response.data;
};

export const createDiagnosis = async (
  recordId: number,
  payload: DiagnosisPayload
): Promise<Diagnosis> => {
  const response = await api.post<Diagnosis>(
    `/medical-records/${recordId}/diagnoses/`,
    payload
  );

  return response.data;
};

export const updateDiagnosis = async (
  recordId: number,
  diagnosisId: number,
  payload: DiagnosisPayload
): Promise<Diagnosis> => {
  const response = await api.patch<Diagnosis>(
    `/medical-records/${recordId}/diagnoses/${diagnosisId}/`,
    payload
  );

  return response.data;
};

export const deleteDiagnosis = async (
  recordId: number,
  diagnosisId: number
): Promise<void> => {
  await api.delete(
    `/medical-records/${recordId}/diagnoses/${diagnosisId}/`
  );
};

export const uploadMedicalAttachment = async (
  recordId: number,
  file: File,
  attachmentType: string,
  description: string
): Promise<MedicalRecordAttachment> => {
  const formData = new FormData();

  formData.append("file", file);
  formData.append("attachment_type", attachmentType);
  formData.append("description", description);

  const response = await api.post<MedicalRecordAttachment>(
    `/medical-records/${recordId}/attachments/`,
    formData
  );

  return response.data;
};

export const deleteMedicalAttachment = async (
  recordId: number,
  attachmentId: number
): Promise<void> => {
  await api.delete(
    `/medical-records/${recordId}/attachments/${attachmentId}/`
  );
};
