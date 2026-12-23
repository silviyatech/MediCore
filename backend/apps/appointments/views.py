
from django.db import transaction
from django.db.models import Max
from django.shortcuts import get_object_or_404
from django.utils import timezone

from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.staff.models import Staff, DoctorProfile

from .models import (
    Appointment,
    AppointmentStatusHistory,
    QueueEntry,
)

from .serializers import (
    AppointmentSerializer,
    AppointmentStatusHistorySerializer,
    QueueEntrySerializer,
)

from .permissions import (
    CanManageAppointments,
    CanManageAppointmentQueue,
)


class AppointmentListCreateView(generics.ListCreateAPIView):

    serializer_class = AppointmentSerializer
    permission_classes = [CanManageAppointments]

    filterset_fields = [
        "status",
        "appointment_type",
        "appointment_date",
        "doctor",
        "patient",
    ]

    search_fields = [
        "appointment_number",
        "patient__first_name",
        "patient__last_name",
        "doctor__staff__first_name",
        "doctor__staff__last_name",
    ]

    ordering_fields = [
        "appointment_date",
        "start_time",
        "created_at",
    ]

    ordering = ["appointment_date", "start_time"]

    def get_queryset(self):
        user = self.request.user

        queryset = Appointment.objects.select_related(
            "patient",
            "doctor",
            "doctor__staff",
            "created_by",
        )

        if user.is_superuser or user.groups.filter(
            name__in=["Super Administrator", "Receptionist"]
        ).exists():
            return queryset

        if user.groups.filter(name="Patient").exists():
            return queryset.filter(patient__user=user)

        if user.groups.filter(name="Doctor").exists():
            return queryset.filter(doctor__staff__user=user)

        return queryset.none()

    @transaction.atomic
    def create(self, request, *args, **kwargs):

        doctor_id = request.data.get("doctor")

        if not doctor_id:
            return Response(
                {"doctor": "Doctor is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        doctor = get_object_or_404(
            DoctorProfile.objects.select_related("staff"),
            pk=doctor_id,
        )

        # Lock the doctor's staff row before validating
        # the appointment to prevent concurrent bookings.
        Staff.objects.select_for_update().get(
            pk=doctor.staff_id
        )

        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        self.perform_create(serializer)

        headers = self.get_success_headers(serializer.data)

        return Response(
            serializer.data,
            status=status.HTTP_201_CREATED,
            headers=headers,
        )

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)


class AppointmentDetailView(generics.RetrieveAPIView):

    serializer_class = AppointmentSerializer
    permission_classes = [CanManageAppointments]

    def get_queryset(self):
        user = self.request.user

        queryset = Appointment.objects.select_related(
            "patient",
            "doctor",
            "doctor__staff",
        )

        if user.is_superuser or user.groups.filter(
            name__in=["Super Administrator", "Receptionist"]
        ).exists():
            return queryset

        if user.groups.filter(name="Patient").exists():
            return queryset.filter(patient__user=user)

        if user.groups.filter(name="Doctor").exists():
            return queryset.filter(doctor__staff__user=user)

        return queryset.none()


class AppointmentCancelView(APIView):

    permission_classes = [CanManageAppointments]

    @transaction.atomic
    def post(self, request, pk):

        appointment = get_object_or_404(
            Appointment.objects.select_for_update(),
            pk=pk,
        )

        user = request.user

        # Enforce record-level access.
        is_admin_or_receptionist = (
            user.is_superuser
            or user.groups.filter(
                name__in=["Super Administrator", "Receptionist"]
            ).exists()
        )

        is_own_patient_appointment = (
            user.groups.filter(name="Patient").exists()
            and appointment.patient.user_id == user.id
        )

        if not (
            is_admin_or_receptionist
            or is_own_patient_appointment
        ):
            return Response(
                {"detail": "You cannot cancel this appointment."},
                status=status.HTTP_403_FORBIDDEN,
            )

        if appointment.status not in [
            Appointment.AppointmentStatus.SCHEDULED,
            Appointment.AppointmentStatus.CONFIRMED,
        ]:
            return Response(
                {"detail": "This appointment cannot be cancelled."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        previous_status = appointment.status

        appointment.status = Appointment.AppointmentStatus.CANCELLED
        appointment.cancellation_reason = request.data.get(
            "cancellation_reason", ""
        )

        appointment.save(
            update_fields=[
                "status",
                "cancellation_reason",
                "updated_at",
            ]
        )

        AppointmentStatusHistory.objects.create(
            appointment=appointment,
            previous_status=previous_status,
            new_status=appointment.status,
            remarks=appointment.cancellation_reason,
            changed_by=user,
        )

        return Response(
            AppointmentSerializer(appointment).data,
            status=status.HTTP_200_OK,
        )


class AppointmentCheckInView(APIView):

    permission_classes = [CanManageAppointmentQueue]

    @transaction.atomic
    def post(self, request, pk):

        appointment = get_object_or_404(
            Appointment.objects.select_for_update(),
            pk=pk,
        )

        today = timezone.localdate()

        if appointment.appointment_date != today:
            return Response(
                {"detail": "Only today's appointments can be checked in."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if appointment.status not in [
            Appointment.AppointmentStatus.SCHEDULED,
            Appointment.AppointmentStatus.CONFIRMED,
        ]:
            return Response(
                {"detail": "This appointment cannot be checked in."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if QueueEntry.objects.filter(
            appointment=appointment
        ).exists():
            return Response(
                {"detail": "This appointment is already checked in."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Lock doctor staff record before generating a queue number.
        Staff.objects.select_for_update().get(
            pk=appointment.doctor.staff_id
        )

        last_queue_number = QueueEntry.objects.filter(
            doctor=appointment.doctor,
            queue_date=today,
        ).aggregate(
            maximum=Max("queue_number")
        )["maximum"]

        next_queue_number = (
            (last_queue_number or 0) + 1
        )

        queue_entry = QueueEntry.objects.create(
            appointment=appointment,
            doctor=appointment.doctor,
            queue_date=today,
            queue_number=next_queue_number,
            status=QueueEntry.QueueStatus.WAITING,
            checked_in_at=timezone.now(),
        )

        previous_status = appointment.status

        appointment.status = Appointment.AppointmentStatus.CHECKED_IN

        appointment.save(
            update_fields=["status", "updated_at"]
        )

        AppointmentStatusHistory.objects.create(
            appointment=appointment,
            previous_status=previous_status,
            new_status=appointment.status,
            changed_by=request.user,
            remarks="Patient checked in.",
        )

        return Response(
            QueueEntrySerializer(queue_entry).data,
            status=status.HTTP_201_CREATED,
        )


class AppointmentHistoryView(generics.ListAPIView):

    serializer_class = AppointmentStatusHistorySerializer
    permission_classes = [CanManageAppointments]

    def get_queryset(self):
        user = self.request.user

        queryset = AppointmentStatusHistory.objects.select_related(
            "appointment",
            "changed_by",
        )

        if user.is_superuser or user.groups.filter(
            name__in=["Super Administrator", "Receptionist"]
        ).exists():
            return queryset.filter(
                appointment_id=self.kwargs["appointment_id"]
            )

        if user.groups.filter(name="Patient").exists():
            return queryset.filter(
                appointment__patient__user=user,
                appointment_id=self.kwargs["appointment_id"],
            )

        if user.groups.filter(name="Doctor").exists():
            return queryset.filter(
                appointment__doctor__staff__user=user,
                appointment_id=self.kwargs["appointment_id"],
            )

        return queryset.none()

class AppointmentRescheduleView(APIView):
    permission_classes = [CanManageAppointments]

    @transaction.atomic
    def patch(self, request, pk):
        appointment = get_object_or_404(
            Appointment.objects.select_for_update(),
            pk=pk
        )

        user = request.user
        is_admin_or_receptionist = (
            user.is_superuser
            or user.groups.filter(
                name__in=["Super Administrator", "Receptionist"]
            ).exists()
        )

        # Only administrators and receptionists can reschedule.
        if not is_admin_or_receptionist:
            return Response(
                {"detail": "You do not have permission to reschedule appointments."},
                status=status.HTTP_403_FORBIDDEN
            )

        if appointment.status not in [
            Appointment.AppointmentStatus.SCHEDULED,
            Appointment.AppointmentStatus.CONFIRMED,
        ]:
            return Response(
                {"detail": "Only scheduled or confirmed appointments can be rescheduled."},
                status=status.HTTP_400_BAD_REQUEST
            )

        old_date = appointment.appointment_date
        old_start = appointment.start_time
        old_end = appointment.end_time

        serializer = AppointmentSerializer(
            appointment,
            data=request.data,
            partial=True,
            context={"request": request}
        )

        serializer.is_valid(raise_exception=True)
        updated_appointment = serializer.save()

        AppointmentStatusHistory.objects.create(
            appointment=updated_appointment,
            previous_status=appointment.status,
            new_status=appointment.status,
            changed_by=request.user,
            remarks=(
                f"Appointment rescheduled from "
                f"{old_date} {old_start}-{old_end} to "
                f"{updated_appointment.appointment_date} "
                f"{updated_appointment.start_time}-"
                f"{updated_appointment.end_time}."
            )
        )

        return Response(
            AppointmentSerializer(updated_appointment).data,
            status=status.HTTP_200_OK
        )

class QueueActionView(APIView):
    permission_classes = [CanManageAppointmentQueue]

    @transaction.atomic
    def post(self, request, pk, action):
        queue = get_object_or_404(
            QueueEntry.objects.select_for_update().select_related(
                "appointment", "doctor", "doctor__staff"
            ),
            pk=pk
        )

        user = request.user
        is_admin = user.is_superuser or user.groups.filter(
            name__in=["Super Administrator", "Receptionist", "Nurse"]
        ).exists()

        is_own_doctor = (
            user.groups.filter(name="Doctor").exists()
            and queue.doctor.staff.user_id == user.id
        )

        if not (is_admin or is_own_doctor):
            return Response(
                {"detail": "You cannot manage this doctor's queue."},
                status=status.HTTP_403_FORBIDDEN
            )

        now = timezone.now()
        appointment = queue.appointment
        old_appointment_status = appointment.status

        if action == "call":
            if queue.status != QueueEntry.QueueStatus.WAITING:
                return Response(
                    {"detail": "Only waiting patients can be called."},
                    status=400
                )

            queue.status = QueueEntry.QueueStatus.CALLED
            queue.called_at = now

        elif action == "start":
            if queue.status != QueueEntry.QueueStatus.CALLED:
                return Response(
                    {"detail": "Call the patient before starting consultation."},
                    status=400
                )

            queue.status = QueueEntry.QueueStatus.IN_CONSULTATION
            queue.consultation_started_at = now
            appointment.status = Appointment.AppointmentStatus.IN_PROGRESS

        elif action == "complete":
            if queue.status != QueueEntry.QueueStatus.IN_CONSULTATION:
                return Response(
                    {"detail": "Consultation must be in progress."},
                    status=400
                )

            queue.status = QueueEntry.QueueStatus.COMPLETED
            queue.consultation_completed_at = now
            appointment.status = Appointment.AppointmentStatus.COMPLETED

        elif action == "skip":
            if queue.status not in [
                QueueEntry.QueueStatus.WAITING,
                QueueEntry.QueueStatus.CALLED,
            ]:
                return Response(
                    {"detail": "Only waiting or called patients can be skipped."},
                    status=400
                )

            queue.status = QueueEntry.QueueStatus.SKIPPED
            appointment.status = Appointment.AppointmentStatus.NO_SHOW

        else:
            return Response(
                {"detail": "Invalid queue action."},
                status=400
            )

        queue.save()

        if appointment.status != old_appointment_status:
            appointment.save(update_fields=["status", "updated_at"])

            AppointmentStatusHistory.objects.create(
                appointment=appointment,
                previous_status=old_appointment_status,
                new_status=appointment.status,
                changed_by=user,
                remarks=f"Appointment status updated through queue action: {action}."
            )

        return Response(QueueEntrySerializer(queue).data)

class DailyQueueListView(generics.ListAPIView):
    serializer_class = QueueEntrySerializer
    permission_classes = [CanManageAppointmentQueue]

    def get_queryset(self):
        user = self.request.user

        queryset = QueueEntry.objects.select_related(
            "appointment",
            "appointment__patient",
            "doctor",
            "doctor__staff",
        )

        # Restrict doctors to their own queue.
        if user.groups.filter(name="Doctor").exists():
            queryset = queryset.filter(doctor__staff__user=user)

        elif not (
            user.is_superuser
            or user.groups.filter(
                name__in=[
                    "Super Administrator",
                    "Receptionist",
                    "Nurse",
                ]
            ).exists()
        ):
            return queryset.none()

        # Default to today's queue.
        queue_date = self.request.query_params.get(
            "date",
            timezone.localdate()
        )
        queryset = queryset.filter(queue_date=queue_date)

        # Optional doctor filter.
        doctor_id = self.request.query_params.get("doctor")
        if doctor_id:
            queryset = queryset.filter(doctor_id=doctor_id)

        return queryset.order_by("queue_number")
