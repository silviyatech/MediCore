export type LabSampleType =
  | "BLOOD"
  | "URINE"
  | "STOOL"
  | "SWAB"
  | "TISSUE"
  | "OTHER";

export type LabOrderStatus =
  | "ORDERED"
  | "SAMPLE_COLLECTION"
  | "PROCESSING"
  | "COMPLETED"
  | "CANCELLED";

export type LabOrderItemStatus =
  | "PENDING"
  | "SAMPLE_COLLECTED"
  | "PROCESSING"
  | "COMPLETED"
  | "CANCELLED";

export type LabSampleStatus =
  | "PENDING"
  | "COLLECTED"
  | "RECEIVED"
  | "PROCESSING"
  | "REJECTED"
  | "COMPLETED";

export type LabResultFlag =
  | "NORMAL"
  | "LOW"
  | "HIGH"
  | "CRITICAL"
  | "ABNORMAL";

export type LabVerificationStatus =
  | "PENDING"
  | "VERIFIED"
  | "REJECTED";

export interface LabCategory {
  id: number;
  name: string;
  description: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface LabTest {
  id: number;
  category: number;
  category_name: string;
  name: string;
  code: string;
  description: string;
  price: string;
  sample_type: LabSampleType;
  reference_range: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface LabOrderItem {
  id: number;
  lab_order: number;
  lab_test: number;
  test_name: string;
  test_code: string;
  price_at_order: string;
  status: LabOrderItemStatus;
  created_at: string;
  updated_at: string;
}

export interface LabOrder {
  id: number;
  order_number: string;
  patient: number;
  patient_name: string;
  doctor: number;
  doctor_name: string;
  medical_record: number | null;
  ordered_by: number;
  status: LabOrderStatus;
  clinical_notes: string;
  items: LabOrderItem[];
  ordered_at: string;
  updated_at: string;
}

export interface LabSample {
  id: number;
  sample_id: string;
  order_item: number;
  order_number: string;
  patient_name: string;
  test_name: string;
  sample_type: LabSampleType;
  status: LabSampleStatus;
  collected_by: number | null;
  collected_by_name: string;
  collected_at: string | null;
  received_at: string | null;
  rejection_reason: string;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface LabSampleHistory {
  id: number;
  sample: number;
  previous_status: string;
  new_status: LabSampleStatus;
  changed_by: number;
  changed_by_name: string;
  notes: string;
  changed_at: string;
}

export interface LabResultVerification {
  id: number;
  result: number;
  status: LabVerificationStatus;
  reviewed_by: number | null;
  reviewed_by_name: string;
  review_notes: string;
  reviewed_at: string | null;
  created_at: string;
}

export interface LabResult {
  id: number;
  sample: number;
  sample_id: string;
  test_name: string;
  patient_name: string;
  result_value: string;
  unit: string;
  reference_range: string;
  flag: LabResultFlag;
  technician_comments: string;
  entered_by: number;
  entered_by_name: string;
  entered_at: string;
  updated_at: string;
  verifications?: LabResultVerification[];
}

export interface LabDashboardStats {
  total_orders: number;
  today_orders: number;
  pending_orders: number;
  processing_orders: number;
  completed_orders: number;
  cancelled_orders: number;
  pending_samples: number;
  collected_samples: number;
  received_samples: number;
  processing_samples: number;
  rejected_samples: number;
  completed_samples: number;
  pending_verifications: number;
  verified_results: number;
  total_results: number;
}

export interface CreateLabOrderData {
  patient: number;
  doctor: number;
  medical_record?: number | null;
  clinical_notes: string;
  items: { lab_test: number }[];
}

export interface CreateLabCategoryData {
  name: string;
  description: string;
  is_active?: boolean;
}

export interface CreateLabTestData {
  category: number;
  name: string;
  code: string;
  description: string;
  price: string;
  sample_type: LabSampleType;
  reference_range: string;
  is_active?: boolean;
}

export interface CreateLabResultData {
  result_value: string;
  unit: string;
  reference_range: string;
  flag: LabResultFlag;
  technician_comments: string;
}