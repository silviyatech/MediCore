
export type AppointmentStatus =
  | "SCHEDULED"
  | "CONFIRMED"
  | "CHECKED_IN"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "CANCELLED"
  | "NO_SHOW"
  | "RESCHEDULED";

export type AppointmentType =
  | "CONSULTATION"
  | "FOLLOW_UP"
  | "EMERGENCY";

export interface Appointment {
  id: number;
  appointment_number: string;
  patient: number;
  patient_name: string;
  doctor: number;
  doctor_name: string;
  appointment_date: string;
  start_time: string;
  end_time: string;
  appointment_type: AppointmentType;
  status: AppointmentStatus;
  appointment_status: string;
  reason: string;
  notes: string;
  cancellation_reason: string;
  created_by: number | null;
  created_at: string;
  updated_at: string;
}

export interface AppointmentHistory {
  id: number;
  appointment: number;
  previous_status: string;
  new_status: string;
  remarks: string;
  changed_by: number | null;
  changed_by_email: string | null;
  changed_at: string;
}

export interface AppointmentCreateData {
  patient: number;
  doctor: number;
  appointment_date: string;
  start_time: string;
  end_time: string;
  appointment_type: AppointmentType;
  reason: string;
  notes?: string;
}

export interface AppointmentFilters {
  search?: string;
  status?: string;
  appointment_type?: string;
  appointment_date?: string;
  doctor?: number;
  patient?: number;
  ordering?: string;
}

export interface DoctorOption {
  id: number;
  staff: number;
  specialization: string;
  staff_name?: string;
  doctor_name?: string;
}

export interface PatientOption {
  id: number;
  first_name: string;
  last_name: string;
  patient_number?: string;
  is_active?: boolean;
}

export interface PaginatedAppointments {
  count: number;
  next: string | null;
  previous: string | null;
  results: Appointment[];
}
