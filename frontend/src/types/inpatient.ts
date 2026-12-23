export type WardType =
  | "GENERAL"
  | "PRIVATE"
  | "ICU"
  | "NICU"
  | "PEDIATRIC"
  | "MATERNITY"
  | "EMERGENCY"
  | "SURGICAL"
  | "OTHER";

export type AdmissionType = "EMERGENCY" | "PLANNED" | "REFERRAL";

export type AdmissionStatus =
  | "ADMITTED"
  | "UNDER_TREATMENT"
  | "DISCHARGE_PENDING"
  | "DISCHARGED"
  | "CANCELLED";

export type BedStatus =
  | "AVAILABLE"
  | "OCCUPIED"
  | "RESERVED"
  | "MAINTENANCE"
  | "INACTIVE";

export type AllocationStatus =
  | "ACTIVE"
  | "RELEASED"
  | "TRANSFERRED"
  | "CANCELLED";

export type TransferStatus = "PENDING" | "COMPLETED" | "CANCELLED";

export type DischargeType =
  | "NORMAL"
  | "REFERRED"
  | "LAMA"
  | "TRANSFERRED"
  | "DEATH";

export interface Ward {
  id: number;
  name: string;
  code: string;
  ward_type: WardType;
  description: string;
  floor_number: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Room {
  id: number;
  ward: number;
  ward_name: string;
  room_number: string;
  room_type: string;
  capacity: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Bed {
  id: number;
  room: number;
  room_number: string;
  ward_name: string;
  bed_number: string;
  bed_type: string;
  status: BedStatus;
  daily_charge: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface InpatientAdmission {
  id: number;
  admission_number: string;
  patient: number;
  patient_name: string;
  attending_doctor: number;
  doctor_name: string;
  appointment: number | null;
  admission_type: AdmissionType;
  admission_status: AdmissionStatus;
  admission_date: string;
  expected_discharge_date: string | null;
  actual_discharge_date: string | null;
  admission_reason: string;
  clinical_notes: string;
  admitted_by: number;
  discharged_by: number | null;
  created_at: string;
  updated_at: string;
}

export interface BedAllocation {
  id: number;
  admission: number;
  admission_number: string;
  bed: number;
  bed_number: string;
  allocated_at: string;
  released_at: string | null;
  allocation_status: AllocationStatus;
  allocated_by: number;
  release_notes: string;
}

export interface BedTransfer {
  id: number;
  transfer_number: string;
  admission: number;
  from_bed: number;
  to_bed: number;
  transfer_status: TransferStatus;
  transfer_reason: string;
  requested_by: number;
  approved_by: number | null;
  requested_at: string;
  completed_at: string | null;
}

export interface DischargeSummary {
  id: number;
  admission: number;
  admission_number: string;
  discharge_type: DischargeType;
  final_diagnosis: string;
  treatment_summary: string;
  procedures_performed: string;
  medications_on_discharge: string;
  follow_up_instructions: string;
  discharge_notes: string;
  discharged_by: number;
  created_at: string;
  updated_at: string;
}

export interface InpatientStatusHistory {
  id: number;
  admission: number;
  previous_status: string;
  new_status: string;
  changed_by: number;
  notes: string;
  changed_at: string;
}

export interface InpatientDashboard {
  total_beds: number;
  available_beds: number;
  occupied_beds: number;
  reserved_beds: number;
  maintenance_beds: number;
  active_admissions: number;
}

export interface BedAvailability {
  available_bed_count: number;
  beds: Bed[];
}