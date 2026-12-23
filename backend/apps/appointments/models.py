
import uuid

from django.conf import settings
from django.db import models


def generate_appointment_number():
    return f"APT-{uuid.uuid4().hex[:10].upper()}"


class Appointment(models.Model):

    class AppointmentStatus(models.TextChoices):
        SCHEDULED = "SCHEDULED", "Scheduled"
        CONFIRMED = "CONFIRMED", "Confirmed"
        CHECKED_IN = "CHECKED_IN", "Checked In"
        IN_PROGRESS = "IN_PROGRESS", "In Progress"
        COMPLETED = "COMPLETED", "Completed"
        CANCELLED = "CANCELLED", "Cancelled"
        NO_SHOW = "NO_SHOW", "No Show"
        RESCHEDULED = "RESCHEDULED", "Rescheduled"

    class AppointmentType(models.TextChoices):
        CONSULTATION = "CONSULTATION", "Consultation"
        FOLLOW_UP = "FOLLOW_UP", "Follow Up"
        EMERGENCY = "EMERGENCY", "Emergency"

    appointment_number = models.CharField(
        max_length=20,
        unique=True,
        default=generate_appointment_number,
        editable=False,
    )

    patient = models.ForeignKey(
        "patients.Patient",
        on_delete=models.PROTECT,
        related_name="appointments",
    )

    doctor = models.ForeignKey(
        "staff.DoctorProfile",
        on_delete=models.PROTECT,
        related_name="appointments",
    )

    appointment_date = models.DateField()

    start_time = models.TimeField()

    end_time = models.TimeField()

    appointment_type = models.CharField(
        max_length=20,
        choices=AppointmentType.choices,
        default=AppointmentType.CONSULTATION,
    )

    status = models.CharField(
        max_length=20,
        choices=AppointmentStatus.choices,
        default=AppointmentStatus.SCHEDULED,
    )

    reason = models.TextField()

    notes = models.TextField(blank=True)

    cancellation_reason = models.TextField(blank=True)

    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name="created_appointments",
    )

    created_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["appointment_date", "start_time"]

        indexes = [
            models.Index(
                fields=["appointment_date", "status"],
            ),
            models.Index(
                fields=["doctor", "appointment_date"],
            ),
            models.Index(
                fields=["patient", "appointment_date"],
            ),
        ]

        constraints = [
            models.CheckConstraint(
                condition=models.Q(end_time__gt=models.F("start_time")),
                name="appointment_end_after_start",
            ),
        ]

    def __str__(self):
        return (
            f"{self.appointment_number} - "
            f"{self.patient} - {self.doctor}"
        )


class AppointmentStatusHistory(models.Model):

    appointment = models.ForeignKey(
        Appointment,
        on_delete=models.CASCADE,
        related_name="status_history",
    )

    previous_status = models.CharField(
        max_length=20,
        choices=Appointment.AppointmentStatus.choices,
        blank=True,
    )

    new_status = models.CharField(
        max_length=20,
        choices=Appointment.AppointmentStatus.choices,
    )

    remarks = models.TextField(blank=True)

    changed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="appointment_status_changes",
    )

    changed_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-changed_at"]

        indexes = [
            models.Index(
                fields=["appointment", "changed_at"],
            ),
        ]

    def __str__(self):
        return (
            f"{self.appointment.appointment_number}: "
            f"{self.previous_status} -> {self.new_status}"
        )


class QueueEntry(models.Model):

    class QueueStatus(models.TextChoices):
        WAITING = "WAITING", "Waiting"
        CALLED = "CALLED", "Called"
        IN_CONSULTATION = "IN_CONSULTATION", "In Consultation"
        COMPLETED = "COMPLETED", "Completed"
        SKIPPED = "SKIPPED", "Skipped"

    appointment = models.OneToOneField(
        Appointment,
        on_delete=models.CASCADE,
        related_name="queue_entry",
    )

    doctor = models.ForeignKey(
        "staff.DoctorProfile",
        on_delete=models.PROTECT,
        related_name="queue_entries",
    )

    queue_date = models.DateField()

    queue_number = models.PositiveIntegerField()

    status = models.CharField(
        max_length=25,
        choices=QueueStatus.choices,
        default=QueueStatus.WAITING,
    )

    checked_in_at = models.DateTimeField(null=True, blank=True)

    called_at = models.DateTimeField(null=True, blank=True)

    consultation_started_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    consultation_completed_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    created_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["queue_number"]

        constraints = [
            models.UniqueConstraint(
                fields=["doctor", "queue_date", "queue_number"],
                name="unique_doctor_daily_queue_number",
            ),
        ]

        indexes = [
            models.Index(
                fields=["doctor", "queue_date", "status"],
            ),
        ]

    def __str__(self):
        return (
            f"Queue {self.queue_number} - "
            f"{self.appointment.appointment_number}"
        )
