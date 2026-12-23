export type QueueStatus =
  | "WAITING"
  | "CALLED"
  | "IN_CONSULTATION"
  | "COMPLETED"
  | "SKIPPED";

export interface QueueEntry {
  id: number;
  appointment: number;
  appointment_number: string;
  patient_name: string;
  doctor: number;
  queue_date: string;
  queue_number: number;
  status: QueueStatus;
  checked_in_at?: string | null;
  called_at?: string | null;
  consultation_started_at?: string | null;
  consultation_completed_at?: string | null;
}

export interface PaginatedQueue {
  count: number;
  next: string | null;
  previous: string | null;
  results: QueueEntry[];
}