
import uuid

from django.conf import settings
from django.core.validators import MinValueValidator
from django.db import models
from django.db.models import Q
from django.utils import timezone


# =========================================================
# HELPER FUNCTIONS
# =========================================================

def generate_admission_number():
    return f"ADM-{uuid.uuid4().hex[:10].upper()}"


def generate_transfer_number():
    return f"TRF-{uuid.uuid4().hex[:10].upper()}"


# =========================================================
# 1. WARD
# =========================================================

class Ward(models.Model):

    class WardType(models.TextChoices):
        GENERAL = "GENERAL", "General"
        PRIVATE = "PRIVATE", "Private"
        ICU = "ICU", "Intensive Care Unit"
        NICU = "NICU", "Neonatal ICU"
        PEDIATRIC = "PEDIATRIC", "Pediatric"
        MATERNITY = "MATERNITY", "Maternity"
        EMERGENCY = "EMERGENCY", "Emergency"
        SURGICAL = "SURGICAL", "Surgical"
        OTHER = "OTHER", "Other"

    name = models.CharField(max_length=150, unique=True)
    code = models.CharField(max_length=30, unique=True)
    ward_type = models.CharField(
        max_length=20,
        choices=WardType.choices
    )
    description = models.TextField(blank=True)
    floor_number = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return f"{self.name} ({self.code})"


# =========================================================
# 2. ROOM
# =========================================================

class Room(models.Model):

    ward = models.ForeignKey(
        Ward,
        on_delete=models.PROTECT,
        related_name="rooms"
    )

    room_number = models.CharField(max_length=30)

    room_type = models.CharField(
        max_length=50,
        default="STANDARD"
    )

    capacity = models.PositiveIntegerField(
        default=1,
        validators=[MinValueValidator(1)]
    )

    is_active = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["ward", "room_number"]
        constraints = [
            models.UniqueConstraint(
                fields=["ward", "room_number"],
                name="unique_room_number_per_ward"
            ),
            models.CheckConstraint(
                condition=Q(capacity__gte=1),
                name="room_capacity_at_least_one"
            ),
        ]

    def __str__(self):
        return f"{self.ward.code} - Room {self.room_number}"


# =========================================================
# 3. BED
# =========================================================

class Bed(models.Model):

    class BedStatus(models.TextChoices):
        AVAILABLE = "AVAILABLE", "Available"
        OCCUPIED = "OCCUPIED", "Occupied"
        RESERVED = "RESERVED", "Reserved"
        MAINTENANCE = "MAINTENANCE", "Maintenance"
        INACTIVE = "INACTIVE", "Inactive"

    room = models.ForeignKey(
        Room,
        on_delete=models.PROTECT,
        related_name="beds"
    )

    bed_number = models.CharField(max_length=30)

    bed_type = models.CharField(
        max_length=50,
        default="STANDARD"
    )

    status = models.CharField(
        max_length=20,
        choices=BedStatus.choices,
        default=BedStatus.AVAILABLE
    )

    daily_charge = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0,
        validators=[MinValueValidator(0)]
    )

    is_active = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["room", "bed_number"]
        constraints = [
            models.UniqueConstraint(
                fields=["room", "bed_number"],
                name="unique_bed_number_per_room"
            ),
            models.CheckConstraint(
                condition=Q(daily_charge__gte=0),
                name="bed_daily_charge_nonnegative"
            ),
        ]
        indexes = [
            models.Index(fields=["status", "is_active"]),
        ]

    def __str__(self):
        return f"{self.room} - Bed {self.bed_number}"


# =========================================================
# 4. INPATIENT ADMISSION
# =========================================================

class InpatientAdmission(models.Model):

    class AdmissionStatus(models.TextChoices):
        ADMITTED = "ADMITTED", "Admitted"
        UNDER_TREATMENT = "UNDER_TREATMENT", "Under Treatment"
        DISCHARGE_PENDING = "DISCHARGE_PENDING", "Discharge Pending"
        DISCHARGED = "DISCHARGED", "Discharged"
        CANCELLED = "CANCELLED", "Cancelled"

    class AdmissionType(models.TextChoices):
        EMERGENCY = "EMERGENCY", "Emergency"
        PLANNED = "PLANNED", "Planned"
        REFERRAL = "REFERRAL", "Referral"

    admission_number = models.CharField(
        max_length=30,
        unique=True,
        default=generate_admission_number,
        editable=False
    )

    patient = models.ForeignKey(
        "patients.Patient",
        on_delete=models.PROTECT,
        related_name="inpatient_admissions"
    )

    attending_doctor = models.ForeignKey(
        "staff.DoctorProfile",
        on_delete=models.PROTECT,
        related_name="inpatient_admissions"
    )

    appointment = models.ForeignKey(
        "appointments.Appointment",
        on_delete=models.PROTECT,
        related_name="inpatient_admissions",
        null=True,
        blank=True
    )

    admission_type = models.CharField(
        max_length=20,
        choices=AdmissionType.choices,
        default=AdmissionType.PLANNED
    )

    admission_status = models.CharField(
        max_length=25,
        choices=AdmissionStatus.choices,
        default=AdmissionStatus.ADMITTED
    )

    admission_date = models.DateTimeField(default=timezone.now)

    expected_discharge_date = models.DateField(
        null=True,
        blank=True
    )

    actual_discharge_date = models.DateTimeField(
        null=True,
        blank=True
    )

    admission_reason = models.TextField()

    clinical_notes = models.TextField(blank=True)

    admitted_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="created_inpatient_admissions"
    )

    discharged_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="discharged_inpatient_admissions",
        null=True,
        blank=True
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-admission_date"]
        indexes = [
            models.Index(fields=["patient", "admission_status"]),
            models.Index(fields=["admission_date", "admission_status"]),
        ]
        constraints = [
            models.CheckConstraint(
                condition=(
                    Q(actual_discharge_date__isnull=True)
                    | Q(actual_discharge_date__gte=models.F("admission_date"))
                ),
                name="discharge_not_before_admission"
            ),
        ]

    def __str__(self):
        return f"{self.admission_number} - {self.patient}"


# =========================================================
# 5. BED ALLOCATION
# =========================================================

class BedAllocation(models.Model):

    class AllocationStatus(models.TextChoices):
        ACTIVE = "ACTIVE", "Active"
        RELEASED = "RELEASED", "Released"
        TRANSFERRED = "TRANSFERRED", "Transferred"
        CANCELLED = "CANCELLED", "Cancelled"

    admission = models.ForeignKey(
        InpatientAdmission,
        on_delete=models.PROTECT,
        related_name="bed_allocations"
    )

    bed = models.ForeignKey(
        Bed,
        on_delete=models.PROTECT,
        related_name="allocations"
    )

    allocated_at = models.DateTimeField(default=timezone.now)

    released_at = models.DateTimeField(
        null=True,
        blank=True
    )

    allocation_status = models.CharField(
        max_length=20,
        choices=AllocationStatus.choices,
        default=AllocationStatus.ACTIVE
    )

    allocated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="bed_allocations"
    )

    release_notes = models.TextField(blank=True)

class Meta:
    ordering = ["-allocated_at"]
    indexes = [
        models.Index(fields=["bed", "allocation_status"]),
        models.Index(fields=["admission", "allocation_status"]),
    ]
    constraints = [
        models.CheckConstraint(
            condition=(
                Q(released_at__isnull=True)
                | Q(released_at__gte=models.F("allocated_at"))
            ),
            name="bed_release_not_before_allocation"
        ),
    ]

    def __str__(self):
        return f"{self.admission.admission_number} - {self.bed}"


# =========================================================
# 6. BED TRANSFER
# =========================================================

class BedTransfer(models.Model):

    class TransferStatus(models.TextChoices):
        PENDING = "PENDING", "Pending"
        COMPLETED = "COMPLETED", "Completed"
        CANCELLED = "CANCELLED", "Cancelled"

    transfer_number = models.CharField(
        max_length=30,
        unique=True,
        default=generate_transfer_number,
        editable=False
    )

    admission = models.ForeignKey(
        InpatientAdmission,
        on_delete=models.PROTECT,
        related_name="bed_transfers"
    )

    from_bed = models.ForeignKey(
        Bed,
        on_delete=models.PROTECT,
        related_name="outgoing_transfers"
    )

    to_bed = models.ForeignKey(
        Bed,
        on_delete=models.PROTECT,
        related_name="incoming_transfers"
    )

    transfer_status = models.CharField(
        max_length=20,
        choices=TransferStatus.choices,
        default=TransferStatus.PENDING
    )

    transfer_reason = models.TextField()

    requested_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="requested_bed_transfers"
    )

    approved_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="approved_bed_transfers",
        null=True,
        blank=True
    )

    requested_at = models.DateTimeField(auto_now_add=True)

    completed_at = models.DateTimeField(
        null=True,
        blank=True
    )

    class Meta:
        ordering = ["-requested_at"]
        indexes = [
            models.Index(fields=["admission", "transfer_status"]),
        ]
        constraints = [
            models.CheckConstraint(
                condition=~Q(from_bed=models.F("to_bed")),
                name="transfer_to_different_bed"
            ),
        ]

    def __str__(self):
        return self.transfer_number


# =========================================================
# 7. DISCHARGE SUMMARY
# =========================================================

class DischargeSummary(models.Model):

    class DischargeType(models.TextChoices):
        NORMAL = "NORMAL", "Normal"
        REFERRED = "REFERRED", "Referred"
        LEFT_AGAINST_ADVICE = "LAMA", "Left Against Medical Advice"
        TRANSFERRED = "TRANSFERRED", "Transferred"
        DEATH = "DEATH", "Death"

    admission = models.OneToOneField(
        InpatientAdmission,
        on_delete=models.PROTECT,
        related_name="discharge_summary"
    )

    discharge_type = models.CharField(
        max_length=20,
        choices=DischargeType.choices,
        default=DischargeType.NORMAL
    )

    final_diagnosis = models.TextField()

    treatment_summary = models.TextField()

    procedures_performed = models.TextField(blank=True)

    medications_on_discharge = models.TextField(blank=True)

    follow_up_instructions = models.TextField(blank=True)

    discharge_notes = models.TextField(blank=True)

    discharged_by = models.ForeignKey(
        "staff.DoctorProfile",
        on_delete=models.PROTECT,
        related_name="discharge_summaries"
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Discharge Summary - {self.admission.admission_number}"


# =========================================================
# 8. INPATIENT STATUS HISTORY
# =========================================================

class InpatientStatusHistory(models.Model):

    admission = models.ForeignKey(
        InpatientAdmission,
        on_delete=models.CASCADE,
        related_name="status_history"
    )

    previous_status = models.CharField(
        max_length=25,
        blank=True
    )

    new_status = models.CharField(
        max_length=25,
        choices=InpatientAdmission.AdmissionStatus.choices
    )

    changed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="inpatient_status_changes"
    )

    notes = models.TextField(blank=True)

    changed_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-changed_at"]
        indexes = [
            models.Index(fields=["admission", "changed_at"]),
        ]

    def __str__(self):
        return (
            f"{self.admission.admission_number}: "
            f"{self.previous_status} -> {self.new_status}"
        )
