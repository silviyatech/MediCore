
import uuid

from django.conf import settings
from django.db import models


def generate_record_number():
    return f"MR-{uuid.uuid4().hex[:10].upper()}"


class MedicalRecord(models.Model):

    patient = models.ForeignKey(
        "patients.Patient",
        on_delete=models.PROTECT,
        related_name="medical_records"
    )

    doctor = models.ForeignKey(
        "staff.DoctorProfile",
        on_delete=models.PROTECT,
        related_name="medical_records"
    )

    appointment = models.OneToOneField(
        "appointments.Appointment",
        on_delete=models.PROTECT,
        related_name="medical_record",
        null=True,
        blank=True
    )

    record_number = models.CharField(
        max_length=20,
        unique=True,
        default=generate_record_number,
        editable=False
    )

    chief_complaint = models.TextField()

    symptoms = models.TextField(blank=True)

    medical_history = models.TextField(blank=True)

    clinical_examination = models.TextField(blank=True)

    vital_signs = models.JSONField(default=dict, blank=True)

    doctor_notes = models.TextField(blank=True)

    follow_up_date = models.DateField(null=True, blank=True)

    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="created_medical_records"
    )

    created_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["patient", "created_at"]),
            models.Index(fields=["doctor", "created_at"]),
        ]

    def __str__(self):
        return f"{self.record_number} - {self.patient}"


class Diagnosis(models.Model):

    class DiagnosisType(models.TextChoices):
        PRIMARY = "PRIMARY", "Primary"
        SECONDARY = "SECONDARY", "Secondary"

    medical_record = models.ForeignKey(
        MedicalRecord,
        on_delete=models.CASCADE,
        related_name="diagnoses"
    )

    diagnosis_name = models.CharField(max_length=255)

    diagnosis_code = models.CharField(
        max_length=50,
        blank=True
    )

    diagnosis_type = models.CharField(
        max_length=20,
        choices=DiagnosisType.choices,
        default=DiagnosisType.PRIMARY
    )

    description = models.TextField(blank=True)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["diagnosis_code"]),
        ]

    def __str__(self):
        return f"{self.diagnosis_name} - {self.medical_record.record_number}"


class Prescription(models.Model):

    class PrescriptionStatus(models.TextChoices):
        ACTIVE = "ACTIVE", "Active"
        COMPLETED = "COMPLETED", "Completed"
        CANCELLED = "CANCELLED", "Cancelled"

    medical_record = models.ForeignKey(
        MedicalRecord,
        on_delete=models.PROTECT,
        related_name="prescriptions"
    )

    prescribed_by = models.ForeignKey(
        "staff.DoctorProfile",
        on_delete=models.PROTECT,
        related_name="prescriptions"
    )

    prescription_number = models.CharField(
        max_length=20,
        unique=True,
        editable=False
    )

    instructions = models.TextField(blank=True)

    status = models.CharField(
        max_length=20,
        choices=PrescriptionStatus.choices,
        default=PrescriptionStatus.ACTIVE
    )

    prescribed_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)

    def save(self, *args, **kwargs):
        if not self.prescription_number:
            self.prescription_number = (
                f"RX-{uuid.uuid4().hex[:10].upper()}"
            )
        super().save(*args, **kwargs)

    class Meta:
        ordering = ["-prescribed_at"]
        indexes = [
            models.Index(fields=["status", "prescribed_at"]),
        ]

    def __str__(self):
        return self.prescription_number


class PrescriptionItem(models.Model):

    prescription = models.ForeignKey(
        Prescription,
        on_delete=models.CASCADE,
        related_name="items"
    )

    medicine_name = models.CharField(max_length=255)

    dosage = models.CharField(max_length=100)

    frequency = models.CharField(max_length=100)

    duration = models.CharField(max_length=100)

    quantity = models.PositiveIntegerField()

    instructions = models.TextField(blank=True)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["id"]

    def __str__(self):
        return f"{self.medicine_name} - {self.prescription.prescription_number}"


class MedicalRecordAttachment(models.Model):

    class AttachmentType(models.TextChoices):
        LAB_REPORT = "LAB_REPORT", "Lab Report"
        SCAN = "SCAN", "Scan"
        PRESCRIPTION = "PRESCRIPTION", "Prescription"
        OTHER = "OTHER", "Other"

    medical_record = models.ForeignKey(
        MedicalRecord,
        on_delete=models.CASCADE,
        related_name="attachments"
    )

    file = models.FileField(
        upload_to="medical_records/attachments/"
    )

    attachment_type = models.CharField(
        max_length=20,
        choices=AttachmentType.choices,
        default=AttachmentType.OTHER
    )

    description = models.CharField(
        max_length=255,
        blank=True
    )

    uploaded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="uploaded_medical_attachments"
    )

    uploaded_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-uploaded_at"]

    def __str__(self):
        return f"Attachment - {self.medical_record.record_number}"
