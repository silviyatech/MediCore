
from django.db import transaction
from django.utils import timezone

from rest_framework import serializers

from .models import (
    Appointment,
    AppointmentStatusHistory,
    QueueEntry,
)

from apps.patients.models import Patient
from apps.staff.models import StaffLeave, StaffSchedule


class AppointmentSerializer(serializers.ModelSerializer):

    patient_name = serializers.CharField(
        source="patient.first_name",
        read_only=True,
    )

    doctor_name = serializers.SerializerMethodField()

    appointment_status = serializers.CharField(
        source="get_status_display",
        read_only=True,
    )

    class Meta:
        model = Appointment

        fields = [
            "id",
            "appointment_number",
            "patient",
            "patient_name",
            "doctor",
            "doctor_name",
            "appointment_date",
            "start_time",
            "end_time",
            "appointment_type",
            "status",
            "appointment_status",
            "reason",
            "notes",
            "cancellation_reason",
            "created_by",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "appointment_number",
            "status",
            "created_by",
            "created_at",
            "updated_at",
        ]

    def get_doctor_name(self, obj):
        staff = obj.doctor.staff
        return f"{staff.first_name} {staff.last_name}"

    def validate_patient(self, value):
        if not value.is_active:
            raise serializers.ValidationError(
                "Cannot book an appointment for an inactive patient."
            )

        return value

    def validate_doctor(self, value):
        if not value.is_available_for_appointments:
            raise serializers.ValidationError(
                "This doctor is currently unavailable for appointments."
            )

        return value

    def validate(self, attrs):
        attrs = super().validate(attrs)

        appointment_date = attrs.get(
            "appointment_date",
            getattr(self.instance, "appointment_date", None),
        )

        start_time = attrs.get(
            "start_time",
            getattr(self.instance, "start_time", None),
        )

        end_time = attrs.get(
            "end_time",
            getattr(self.instance, "end_time", None),
        )

        doctor = attrs.get(
            "doctor",
            getattr(self.instance, "doctor", None),
        )

        patient = attrs.get(
            "patient",
            getattr(self.instance, "patient", None),
        )

        if not all([
            appointment_date,
            start_time,
            end_time,
            doctor,
            patient,
        ]):
            return attrs

        if appointment_date < timezone.localdate():
            raise serializers.ValidationError({
                "appointment_date": "Appointments cannot be booked in the past."
            })

        if end_time <= start_time:
            raise serializers.ValidationError({
                "end_time": "End time must be later than start time."
            })

        # Check doctor working schedule.
        weekday = appointment_date.weekday()

        schedule_exists = StaffSchedule.objects.filter(
            staff=doctor.staff,
            weekday=weekday,
            is_available=True,
            start_time__lte=start_time,
            end_time__gte=end_time,
        ).exists()

        if not schedule_exists:
            raise serializers.ValidationError({
                "start_time": (
                    "The appointment is outside the doctor's "
                    "available working schedule."
                )
            })

        # Check approved staff leave.
        leave_exists = StaffLeave.objects.filter(
            staff=doctor.staff,
            status=StaffLeave.LeaveStatus.APPROVED,
            start_date__lte=appointment_date,
            end_date__gte=appointment_date,
        ).exists()

        if leave_exists:
            raise serializers.ValidationError({
                "appointment_date": (
                    "The doctor is on approved leave on this date."
                )
            })

        # Check overlapping appointments.
        conflicting_appointments = Appointment.objects.filter(
            doctor=doctor,
            appointment_date=appointment_date,
            start_time__lt=end_time,
            end_time__gt=start_time,
        ).exclude(
            status__in=[
                Appointment.AppointmentStatus.CANCELLED,
                Appointment.AppointmentStatus.RESCHEDULED,
            ]
        )

        if self.instance:
            conflicting_appointments = conflicting_appointments.exclude(
                pk=self.instance.pk
            )

        if conflicting_appointments.exists():
            raise serializers.ValidationError({
                "start_time": (
                    "This doctor already has an appointment "
                    "during the selected time."
                )
            })

        return attrs

    @transaction.atomic
    def create(self, validated_data):
        appointment = Appointment.objects.create(**validated_data)

        AppointmentStatusHistory.objects.create(
            appointment=appointment,
            previous_status="",
            new_status=appointment.status,
            changed_by=self.context["request"].user,
            remarks="Appointment created.",
        )

        return appointment


class AppointmentStatusHistorySerializer(
    serializers.ModelSerializer
):

    changed_by_email = serializers.CharField(
        source="changed_by.email",
        read_only=True,
        default=None,
    )

    class Meta:
        model = AppointmentStatusHistory

        fields = [
            "id",
            "appointment",
            "previous_status",
            "new_status",
            "remarks",
            "changed_by",
            "changed_by_email",
            "changed_at",
        ]

        read_only_fields = fields


class QueueEntrySerializer(serializers.ModelSerializer):

    appointment_number = serializers.CharField(
        source="appointment.appointment_number",
        read_only=True,
    )

    patient_name = serializers.SerializerMethodField()

    class Meta:
        model = QueueEntry

        fields = [
            "id",
            "appointment",
            "appointment_number",
            "patient_name",
            "doctor",
            "queue_date",
            "queue_number",
            "status",
            "checked_in_at",
            "called_at",
            "consultation_started_at",
            "consultation_completed_at",
            "created_at",
            "updated_at",
        ]

        read_only_fields = fields

    def get_patient_name(self, obj):
        patient = obj.appointment.patient
        return f"{patient.first_name} {patient.last_name}"
