
from datetime import date, timedelta
from decimal import Decimal

from django.db.models import Count, Sum, Q, F, ExpressionWrapper, DecimalField
from django.db.models.functions import TruncMonth
from django.utils import timezone

from apps.patients.models import Patient
from apps.staff.models import Department, Staff, DoctorProfile, StaffLeave
from apps.appointments.models import Appointment, QueueEntry
from apps.medical_records.models import MedicalRecord, Prescription
from apps.laboratory.models import (
    LabTest,
    LabOrder,
    LabSample,
    LabResultVerification,
)
from apps.pharmacy.models import (
    Medicine,
    MedicineBatch,
    MedicineDispense,
    PharmacyStockAlert,
    PurchaseOrder,
    StockMovement,
)
from apps.billing.models import Invoice, Payment, Refund
from apps.inpatient.models import (
    Ward,
    Room,
    Bed,
    InpatientAdmission,
    BedAllocation,
    BedTransfer,
)


def count_by_status(queryset, field="status"):
    return {
        item[field]: item["total"]
        for item in queryset.values(field).annotate(total=Count("id"))
    }


def apply_date_filter(queryset, field, start_date=None, end_date=None,
                      is_datetime=False):
    if start_date:
        lookup = f"{field}__date__gte" if is_datetime else f"{field}__gte"
        queryset = queryset.filter(**{lookup: start_date})

    if end_date:
        lookup = f"{field}__date__lte" if is_datetime else f"{field}__lte"
        queryset = queryset.filter(**{lookup: end_date})

    return queryset


def get_patient_analytics(start_date=None, end_date=None):
    patients = apply_date_filter(
        Patient.objects.all(), "created_at",
        start_date, end_date, True
    )

    return {
        "total_patients": patients.count(),
        "active_patients": patients.filter(is_active=True).count(),
        "inactive_patients": patients.filter(is_active=False).count(),
        "gender_distribution": count_by_status(patients, "gender"),
        "blood_group_distribution": count_by_status(patients, "blood_group"),
    }


def get_staff_analytics(start_date=None, end_date=None):
    staff = apply_date_filter(
        Staff.objects.all(), "created_at",
        start_date, end_date, True
    )

    departments = Department.objects.all()

    leaves = apply_date_filter(
        StaffLeave.objects.all(), "created_at",
        start_date, end_date, True
    )

    doctors = DoctorProfile.objects.filter(
        staff__in=staff
    )

    return {
        "total_staff": staff.count(),
        "employment_status": count_by_status(
            staff, "employment_status"
        ),
        "total_departments": departments.count(),
        "active_departments": departments.filter(is_active=True).count(),
        "total_doctors": doctors.count(),
        "available_doctors": doctors.filter(
            is_available_for_appointments=True,
            staff__employment_status=Staff.EmploymentStatus.ACTIVE,
        ).count(),
        "leave_status": count_by_status(leaves, "status"),
    }


def get_appointment_analytics(start_date=None, end_date=None):
    appointments = apply_date_filter(
        Appointment.objects.all(),
        "appointment_date",
        start_date,
        end_date,
    )

    today = timezone.localdate()

    queue = QueueEntry.objects.filter(queue_date=today)

    return {
        "total_appointments": appointments.count(),
        "appointment_status": count_by_status(appointments),
        "appointment_types": count_by_status(
            appointments, "appointment_type"
        ),
        "today_appointments": Appointment.objects.filter(
            appointment_date=today
        ).count(),
        "today_queue": {
            "waiting": queue.filter(
               status=QueueEntry.QueueStatus.WAITING
            ).count(),
            "called": queue.filter(
                status=QueueEntry.QueueStatus.CALLED
            ).count(),
            "in_consultation": queue.filter(
                status=QueueEntry.QueueStatus.IN_CONSULTATION
            ).count(),
            "completed": queue.filter(
                status=QueueEntry.QueueStatus.COMPLETED
            ).count(),
        },
    }


def get_medical_records_analytics(start_date=None, end_date=None):
    records = apply_date_filter(
        MedicalRecord.objects.all(),
        "created_at",
        start_date,
        end_date,
        True,
    )

    prescriptions = apply_date_filter(
        Prescription.objects.all(),
        "prescribed_at",
        start_date,
        end_date,
        True,
    )

    return {
        "total_medical_records": records.count(),
        "total_prescriptions": prescriptions.count(),
        "prescription_status": count_by_status(
            prescriptions, "status"
        ),
    }


def get_laboratory_analytics(start_date=None, end_date=None):
    orders = apply_date_filter(
        LabOrder.objects.all(),
        "ordered_at",
        start_date,
        end_date,
        True,
    )

    samples = apply_date_filter(
        LabSample.objects.all(),
        "created_at",
        start_date,
        end_date,
        True,
    )

    verifications = apply_date_filter(
        LabResultVerification.objects.all(),
        "created_at",
        start_date,
        end_date,
        True,
    )

    return {
        "total_lab_tests": LabTest.objects.count(),
        "active_lab_tests": LabTest.objects.filter(
            is_active=True
        ).count(),
        "total_orders": orders.count(),
        "order_status": count_by_status(orders),
        "total_samples": samples.count(),
        "sample_status": count_by_status(samples),
        "result_verification_status": count_by_status(
            verifications
        ),
    }


def get_pharmacy_analytics(start_date=None, end_date=None):
    today = timezone.localdate()

    medicines = Medicine.objects.filter(is_active=True)

    batches = MedicineBatch.objects.filter(
        status=MedicineBatch.Status.ACTIVE,
        expiry_date__gte=today,
    )

    stock_value_expression = ExpressionWrapper(
        F("quantity_available") * F("purchase_price"),
        output_field=DecimalField(max_digits=18, decimal_places=2),
    )

    total_stock = batches.aggregate(
        total=Sum("quantity_available")
    )["total"] or 0

    inventory_value = batches.aggregate(
        total=Sum(stock_value_expression)
    )["total"] or Decimal("0.00")

    medicine_stock = medicines.annotate(
        current_stock=Sum(
            "batches__quantity_available",
            filter=Q(
                batches__status=MedicineBatch.Status.ACTIVE,
                batches__expiry_date__gte=today,
            ),
        )
    )

    low_stock = medicine_stock.filter(
        current_stock__gt=0,
        current_stock__lte=F("reorder_level"),
    ).count()

    out_of_stock = medicine_stock.filter(
        Q(current_stock=0) | Q(current_stock__isnull=True)
    ).count()

    expiring_soon = MedicineBatch.objects.filter(
        status=MedicineBatch.Status.ACTIVE,
        expiry_date__gte=today,
        expiry_date__lte=today + timedelta(days=30),
        quantity_available__gt=0,
    ).count()

    expired = MedicineBatch.objects.filter(
        expiry_date__lt=today,
        quantity_available__gt=0,
    ).count()

    dispenses = apply_date_filter(
        MedicineDispense.objects.all(),
        "created_at",
        start_date,
        end_date,
        True,
    )

    purchases = apply_date_filter(
        PurchaseOrder.objects.all(),
        "order_date",
        start_date,
        end_date,
    )

    movements = apply_date_filter(
        StockMovement.objects.all(),
        "created_at",
        start_date,
        end_date,
        True,
    )

    alerts = PharmacyStockAlert.objects.filter(is_resolved=False)

    return {
        "total_medicines": medicines.count(),
        "total_available_stock": total_stock,
        "inventory_value": inventory_value,
        "low_stock_medicines": low_stock,
        "out_of_stock_medicines": out_of_stock,
        "expiring_batches": expiring_soon,
        "expired_batches": expired,
        "unresolved_alerts": alerts.count(),
        "dispense_status": count_by_status(dispenses),
        "total_dispenses": dispenses.count(),
        "purchase_order_status": count_by_status(purchases),
        "stock_movement_types": count_by_status(
            movements, "movement_type"
        ),
    }


def get_billing_analytics(start_date=None, end_date=None):
    today = timezone.localdate()

    invoices = apply_date_filter(
        Invoice.objects.all(),
        "invoice_date",
        start_date,
        end_date,
    )

    payments = apply_date_filter(
        Payment.objects.filter(
            status=Payment.Status.SUCCESS
        ),
        "paid_at",
        start_date,
        end_date,
        True,
    )

    refunds = apply_date_filter(
        Refund.objects.filter(
            status=Refund.Status.PROCESSED
        ),
        "processed_at",
        start_date,
        end_date,
        True,
    )

    total_invoiced = invoices.exclude(
        status__in=[
            Invoice.Status.DRAFT,
            Invoice.Status.CANCELLED,
        ]
    ).aggregate(total=Sum("total_amount"))["total"] or Decimal("0.00")

    collected = payments.aggregate(
        total=Sum("amount")
    )["total"] or Decimal("0.00")

    refunded = refunds.aggregate(
        total=Sum("amount")
    )["total"] or Decimal("0.00")

    outstanding = invoices.filter(
        balance_due__gt=0
    ).exclude(
        status__in=[
            Invoice.Status.DRAFT,
            Invoice.Status.CANCELLED,
            Invoice.Status.REFUNDED,
        ]
    ).aggregate(
        total=Sum("balance_due")
    )["total"] or Decimal("0.00")

    overdue = invoices.filter(
        due_date__lt=today,
        balance_due__gt=0,
    ).exclude(
        status__in=[
            Invoice.Status.DRAFT,
            Invoice.Status.CANCELLED,
            Invoice.Status.REFUNDED,
        ]
    )

    return {
        "total_invoices": invoices.count(),
        "invoice_status": count_by_status(invoices),
        "total_invoiced_amount": total_invoiced,
        "successful_payment_count": payments.count(),
        "collected_amount": collected,
        "processed_refund_count": refunds.count(),
        "refunded_amount": refunded,
        "net_collected_amount": collected - refunded,
        "outstanding_balance": outstanding,
        "overdue_invoice_count": overdue.count(),
        "overdue_amount": overdue.aggregate(
            total=Sum("balance_due")
        )["total"] or Decimal("0.00"),
        "payment_methods": count_by_status(
            payments, "payment_method"
        ),
        "payment_status": count_by_status(
            apply_date_filter(
                Payment.objects.all(),
                "created_at",
                start_date,
                end_date,
                True,
            )
        ),
    }


def get_inpatient_analytics(start_date=None, end_date=None):
    admissions = apply_date_filter(
        InpatientAdmission.objects.all(),
        "admission_date",
        start_date,
        end_date,
        True,
    )

    beds = Bed.objects.filter(is_active=True)

    total_beds = beds.count()
    occupied_beds = beds.filter(
        status=Bed.BedStatus.OCCUPIED
    ).count()

    occupancy_percentage = (
        round((occupied_beds / total_beds) * 100, 2)
        if total_beds else 0
    )

    transfers = apply_date_filter(
        BedTransfer.objects.all(),
        "requested_at",
        start_date,
        end_date,
        True,
    )

    return {
        "total_wards": Ward.objects.filter(is_active=True).count(),
        "total_rooms": Room.objects.filter(is_active=True).count(),
        "total_beds": total_beds,
        "bed_status": count_by_status(beds),
        "occupied_beds": occupied_beds,
        "available_beds": beds.filter(
            status=Bed.BedStatus.AVAILABLE
        ).count(),
        "bed_occupancy_percentage": occupancy_percentage,
        "total_admissions": admissions.count(),
        "admission_status": count_by_status(
            admissions, "admission_status"
        ),
        "admission_types": count_by_status(
            admissions, "admission_type"
        ),
        "currently_admitted": InpatientAdmission.objects.filter(
            admission_status__in=[
                InpatientAdmission.AdmissionStatus.ADMITTED,
                InpatientAdmission.AdmissionStatus.UNDER_TREATMENT,
                InpatientAdmission.AdmissionStatus.DISCHARGE_PENDING,
            ]
        ).count(),
        "total_discharges": admissions.filter(
            admission_status=InpatientAdmission.AdmissionStatus.DISCHARGED
        ).count(),
        "bed_transfer_status": count_by_status(
            transfers, "transfer_status"
        ),
    }


def get_monthly_appointment_trend(months=6):
    today = timezone.localdate()
    start_date = today.replace(day=1) - timedelta(days=months * 31)

    return list(
        Appointment.objects.filter(
            appointment_date__gte=start_date,
            appointment_date__lte=today,
        )
        .annotate(month=TruncMonth("appointment_date"))
        .values("month")
        .annotate(total=Count("id"))
        .order_by("month")
    )


def get_monthly_revenue_trend(months=6):
    today = timezone.now()
    start_date = today - timedelta(days=months * 31)

    return list(
        Payment.objects.filter(
            status=Payment.Status.SUCCESS,
            paid_at__isnull=False,
            paid_at__gte=start_date,
            paid_at__lte=today,
        )
        .annotate(month=TruncMonth("paid_at"))
        .values("month")
        .annotate(total=Sum("amount"))
        .order_by("month")
    )
