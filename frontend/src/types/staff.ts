
export interface Department {
  id: number;
  name: string;
  code: string;
  description: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface DoctorProfile {
  id: number;
  staff: number;
  specialization: string;
  qualifications: string;
  license_number: string;
  experience_years: number;
  consultation_fee: string;
  bio: string;
  is_available_for_appointments: boolean;
}

export interface Staff {
  id: number;
  user: number;
  employee_id: string;
  department: number;
  department_name: string;
  first_name: string;
  last_name: string;
  full_name: string;
  email: string;
  phone: string;
  designation: string;
  employment_type: string;
  employment_status: string;
  date_of_joining: string;
  date_of_birth: string | null;
  address: string;
  doctor_profile: DoctorProfile | null;
}

export interface StaffSchedule {
  id: number;
  staff: number;
  staff_name: string;
  weekday: number;
  start_time: string;
  end_time: string;
  slot_duration_minutes: number;
  is_available: boolean;
}

export interface StaffLeave {
  id: number;
  staff: number;
  staff_name: string;
  leave_type: string;
  start_date: string;
  end_date: string;
  reason: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  reviewed_by: number | null;
  review_remarks: string;
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}
