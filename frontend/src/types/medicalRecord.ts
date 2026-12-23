
export interface VitalSigns {
  temperature?: number | string;
  blood_pressure?: number | string;
  heart_rate?: number | string;
  respiratory_rate?: number | string;
  oxygen_saturation?: number | string;
  weight?: number | string;
  height?: number | string;
  bmi?: number | string;
}

export interface Diagnosis {
  id: number;
  medical_record: number;
  diagnosis_name: string;
  diagnosis_code: string;
  diagnosis_type: "PRIMARY" | "SECONDARY";
  description: string;
  created_at: string;
}

export interface PrescriptionItem {
  id: number;
  prescription: number;
  medicine_name: string;
  dosage: string;
  frequency: string;
  duration: string;
  quantity: number;
  instructions: string;
  created_at: string;
}

export type PrescriptionStatus = "ACTIVE" | "COMPLETED" | "CANCELLED";

export interface Prescription {
  id: number;
  prescription_number: string;
  medical_record: number;
  medical_record_number: string;
  prescribed_by: number;
  doctor_name: string;
  instructions: string;
  status: PrescriptionStatus;
  prescribed_at: string;
  updated_at: string;
  items: PrescriptionItem[];
}

export interface PrescriptionPayload {
  instructions: string;
  status?: PrescriptionStatus;
}

export interface PrescriptionItemPayload {
  medicine_name: string;
  dosage: string;
  frequency: string;
  duration: string;
  quantity: number;
  instructions: string;
}

export interface MedicalRecordAttachment {
  id: number;
  medical_record: number;
  file: string;
  attachment_type: "LAB_REPORT" | "SCAN" | "PRESCRIPTION" | "OTHER";
  description: string;
  uploaded_by: number;
  uploaded_by_email: string;
  uploaded_at: string;
}

export interface MedicalRecord {
  id: number;
  record_number: string;
  patient: number;
  patient_name: string;
  doctor: number;
  doctor_name: string;
  appointment: number | null;
  chief_complaint: string;
  symptoms: string;
  medical_history: string;
  clinical_examination: string;
  vital_signs: VitalSigns;
  doctor_notes: string;
  follow_up_date: string | null;
  created_by: number;
  created_at: string;
  updated_at: string;
  diagnoses: Diagnosis[];
  prescriptions: Prescription[];
  attachments: MedicalRecordAttachment[];
}

export interface PaginatedMedicalRecords {
  count: number;
  next: string | null;
  previous: string | null;
  results: MedicalRecord[];
}

export interface MedicalRecordPayload {
  patient: number;
  doctor: number;
  appointment?: number | null;
  chief_complaint: string;
  symptoms: string;
  medical_history: string;
  clinical_examination: string;
  vital_signs: VitalSigns;
  doctor_notes: string;
  follow_up_date: string | null;
}

export interface DiagnosisPayload {
  diagnosis_name: string;
  diagnosis_code: string;
  diagnosis_type: "PRIMARY" | "SECONDARY";
  description: string;
}
