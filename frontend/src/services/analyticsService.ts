
import api from "./api";

export interface TrendItem {
  month: string;
  total: number;
}

export interface AnalyticsResponse {
  message: string;
  filters: {
    start_date: string | null;
    end_date: string | null;
  };
  data: {
    patients: {
      total_patients: number;
      active_patients: number;
      inactive_patients: number;
      gender_distribution: Record<string, number>;
      blood_group_distribution: Record<string, number>;
    };
    staff: {
      total_staff: number;
      employment_status: Record<string, number>;
      total_departments: number;
      active_departments: number;
      total_doctors: number;
      available_doctors: number;
      leave_status: Record<string, number>;
    };
    appointments: {
      total_appointments: number;
      appointment_status: Record<string, number>;
      appointment_types: Record<string, number>;
      today_appointments: number;
      today_queue: {
        waiting: number;
        called: number;
        in_consultation: number;
        completed: number;
      };
    };
    medical_records: {
      total_medical_records: number;
      total_prescriptions: number;
      prescription_status: Record<string, number>;
    };
    laboratory: {
      total_lab_tests: number;
      active_lab_tests: number;
      total_orders: number;
      order_status: Record<string, number>;
      total_samples: number;
      sample_status: Record<string, number>;
      result_verification_status: Record<string, number>;
    };
    pharmacy: {
      total_medicines: number;
      total_available_stock: number;
      inventory_value: number;
      low_stock_medicines: number;
      out_of_stock_medicines: number;
      expiring_batches: number;
      expired_batches: number;
      unresolved_alerts: number;
      dispense_status: Record<string, number>;
      total_dispenses: number;
      purchase_order_status: Record<string, number>;
      stock_movement_types: Record<string, number>;
    };
    billing: {
      total_invoices: number;
      invoice_status: Record<string, number>;
      total_invoiced_amount: number;
      successful_payment_count: number;
      collected_amount: number;
      processed_refund_count: number;
      refunded_amount: number;
      net_collected_amount: number;
      outstanding_balance: number;
      overdue_invoice_count: number;
      overdue_amount: number;
      payment_methods: Record<string, number>;
      payment_status: Record<string, number>;
    };
    inpatient: {
      total_wards: number;
      total_rooms: number;
      total_beds: number;
      bed_status: Record<string, number>;
      occupied_beds: number;
      available_beds: number;
      bed_occupancy_percentage: number;
      total_admissions: number;
      admission_status: Record<string, number>;
      admission_types: Record<string, number>;
      currently_admitted: number;
      total_discharges: number;
      bed_transfer_status: Record<string, number>;
    };
    trends: {
      monthly_appointments: TrendItem[];
      monthly_revenue: TrendItem[];
    };
  };
}

export const getDashboardAnalytics = async (
  startDate?: string,
  endDate?: string
): Promise<AnalyticsResponse> => {
  const response = await api.get<AnalyticsResponse>(
    "/analytics/dashboard/",
    {
      params: {
        ...(startDate && { start_date: startDate }),
        ...(endDate && { end_date: endDate }),
      },
    }
  );

  return response.data;
};