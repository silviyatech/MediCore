
export interface PatientAddress {
  id: number;
  patient: number;
  address_type: "HOME" | "WORK" | "OTHER";
  address_line_1: string;
  address_line_2: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  is_primary: boolean;
  created_at: string;
}

export interface EmergencyContact {
  id: number;
  patient: number;
  name: string;
  relationship: string;
  phone: string;
  email: string;
  is_primary: boolean;
  created_at: string;
}

export interface Patient {
  id: number;
  patient_number: string;
  user: number | null;
  first_name: string;
  last_name: string;
  full_name: string;
  date_of_birth: string | null;
  gender: "MALE" | "FEMALE" | "OTHER" | "PREFER_NOT_TO_SAY";
  blood_group:
    | "A+"
    | "A-"
    | "B+"
    | "B-"
    | "AB+"
    | "AB-"
    | "O+"
    | "O-"
    | "UNKNOWN";
  phone: string;
  email: string;
  marital_status:
    | "SINGLE"
    | "MARRIED"
    | "DIVORCED"
    | "WIDOWED"
    | "OTHER"
    | "";
  occupation: string;
  is_active: boolean;
  addresses: PatientAddress[];
  emergency_contacts: EmergencyContact[];
  created_at: string;
  updated_at: string;
}

export interface PatientCreateData {
  first_name: string;
  last_name: string;
  date_of_birth: string | null;
  gender: Patient["gender"];
  blood_group: Patient["blood_group"];
  phone: string;
  email: string;
  marital_status: Patient["marital_status"];
  occupation: string;
}

export type PatientUpdateData = Partial<PatientCreateData>;
export interface PaginatedPatients {
  count: number;
  next: string | null;
  previous: string | null;
  results: Patient[];
}