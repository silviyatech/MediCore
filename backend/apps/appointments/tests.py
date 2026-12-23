
from datetime import timedelta

from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.utils import timezone

from rest_framework import status
from rest_framework.test import APITestCase, APIClient

from apps.patients.models import Patient
from apps.staff.models import Department, Staff, DoctorProfile, StaffSchedule

from .models import Appointment, AppointmentStatusHistory, QueueEntry


User = get_user_model()


class AppointmentManagementAPITests(APITestCase):

    def setUp(self):
        self.client = APIClient()

        # Administrator
        self.admin_user = User.objects.create_superuser(
            username="appointmentadmin",
            email="appointmentadmin@example.com",
            password="AdminPass123!",
        )
        self.client.force_authenticate(user=self.admin_user)

        # Groups
        doctor_group, _ = Group.objects.get_or_create(name="Doctor")
        patient_group, _ = Group.objects.get_or_create(name="Patient")

        # Doctor user
        self.doctor_user = User.objects.create_user(
            username="appointmentdoctor",
            email="appointmentdoctor@example.com",
            password="DoctorPass123!",
        )
        self.doctor_user.groups.add(doctor_group)

        # Department
        self.department = Department.objects.create(
            name="General Medicine",
            code="GEN",
            description="General medicine department",
        )

        # Staff
        self.staff = Staff.objects.create(
            user=self.doctor_user,
            department=self.department,
            first_name="Arjun",
            last_name="Mehta",
            email="appointmentdoctor@example.com",
            phone="9876543210",
            designation="Consultant",
            date_of_joining=timezone.localdate() - timedelta(days=365),
        )

        # Doctor profile
        self.doctor = DoctorProfile.objects.create(
            staff=self.staff,
            specialization="General Medicine",
            qualifications="MBBS, MD",
            license_number="TEST-LIC-001",
            experience_years=5,
            consultation_fee="500.00",
            bio="Test doctor profile",
            is_available_for_appointments=True,
        )

        # Patient user
        self.patient_user = User.objects.create_user(
            username="appointmentpatient",
            email="appointmentpatient@example.com",
            password="PatientPass123!",
        )
        self.patient_user.groups.add(patient_group)

        # Patient
        self.patient = Patient.objects.create(
            user=self.patient_user,
            first_name="Priya",
            last_name="Sharma",
            gender=Patient.Gender.FEMALE,
            phone="9123456789",
            email="appointmentpatient@example.com",
        )

        # Second patient for access-control tests
        self.other_patient = Patient.objects.create(
            first_name="Rahul",
            last_name="Sharma",
            gender=Patient.Gender.MALE,
            phone="9123456780",
            email="rahultest@example.com",
        )

        # Use today's weekday for appointment and queue tests.
        self.appointment_date = timezone.localdate()

        # Doctor's working schedule
        StaffSchedule.objects.create(
            staff=self.staff,
            weekday=self.appointment_date.weekday(),
            start_time="09:00:00",
            end_time="13:00:00",
            slot_duration_minutes=30,
            is_available=True,
        )

        self.appointment_payload = {
            "patient": self.patient.id,
            "doctor": self.doctor.id,
            "appointment_date": str(self.appointment_date),
            "start_time": "09:00:00",
            "end_time": "09:30:00",
            "appointment_type": "CONSULTATION",
            "reason": "General health consultation",
            "notes": "Automated testing",
        }

    def create_appointment(self, payload=None):
        data = payload or self.appointment_payload.copy()

        response = self.client.post(
            "/api/appointments/",
            data,
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED,
            response.data,
        )

        return Appointment.objects.get(id=response.data["id"])

    # --------------------------------------------------
    # APPOINTMENT CREATION
    # --------------------------------------------------

    def test_appointment_creation(self):
        response = self.client.post(
            "/api/appointments/",
            self.appointment_payload,
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED,
            response.data,
        )

        self.assertTrue(
            Appointment.objects.filter(
                appointment_number=response.data["appointment_number"]
            ).exists()
        )

        self.assertTrue(
            AppointmentStatusHistory.objects.filter(
                appointment_id=response.data["id"],
                new_status="SCHEDULED",
            ).exists()
        )

    def test_overlapping_appointment_rejected(self):
        self.create_appointment()

        payload = self.appointment_payload.copy()
        payload["start_time"] = "09:15:00"
        payload["end_time"] = "09:45:00"

        response = self.client.post(
            "/api/appointments/",
            payload,
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )

    def test_appointment_outside_doctor_schedule_rejected(self):
        payload = self.appointment_payload.copy()
        payload["start_time"] = "14:00:00"
        payload["end_time"] = "14:30:00"

        response = self.client.post(
            "/api/appointments/",
            payload,
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )

    def test_inactive_patient_appointment_rejected(self):
        self.patient.is_active = False
        self.patient.save()

        response = self.client.post(
            "/api/appointments/",
            self.appointment_payload,
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )

    def test_unavailable_doctor_appointment_rejected(self):
        self.doctor.is_available_for_appointments = False
        self.doctor.save()

        response = self.client.post(
            "/api/appointments/",
            self.appointment_payload,
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )

    # --------------------------------------------------
    # APPOINTMENT RETRIEVAL
    # --------------------------------------------------

    def test_appointment_list(self):
        self.create_appointment()

        response = self.client.get("/api/appointments/")

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )

    def test_appointment_detail(self):
        appointment = self.create_appointment()

        response = self.client.get(
            f"/api/appointments/{appointment.id}/"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )

    def test_appointment_search(self):
        self.create_appointment()

        response = self.client.get(
            "/api/appointments/?search=Priya"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )

        self.assertEqual(response.data["count"], 1)

    # --------------------------------------------------
    # CANCELLATION AND RESCHEDULING
    # --------------------------------------------------

    def test_appointment_cancellation(self):
        appointment = self.create_appointment()

        response = self.client.post(
            f"/api/appointments/{appointment.id}/cancel/",
            {
                "cancellation_reason": "Patient requested cancellation."
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )

        appointment.refresh_from_db()

        self.assertEqual(appointment.status, "CANCELLED")

        self.assertTrue(
            AppointmentStatusHistory.objects.filter(
                appointment=appointment,
                new_status="CANCELLED",
            ).exists()
        )

    def test_appointment_rescheduling(self):
        appointment = self.create_appointment()

        new_date = self.appointment_date + timedelta(days=7)

        response = self.client.patch(
            f"/api/appointments/{appointment.id}/reschedule/",
            {
                "appointment_date": str(new_date),
                "start_time": "10:00:00",
                "end_time": "10:30:00",
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
            response.data,
        )

        appointment.refresh_from_db()

        self.assertEqual(appointment.appointment_date, new_date)

        self.assertTrue(
            AppointmentStatusHistory.objects.filter(
                appointment=appointment,
            ).count() >= 2
        )

    # --------------------------------------------------
    # APPOINTMENT CHECK-IN
    # --------------------------------------------------

    def test_appointment_check_in(self):
        appointment = self.create_appointment()

        response = self.client.post(
            f"/api/appointments/{appointment.id}/check-in/"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED,
            response.data,
        )

        appointment.refresh_from_db()

        self.assertEqual(appointment.status, "CHECKED_IN")

        self.assertTrue(
            QueueEntry.objects.filter(
                appointment=appointment,
                status="WAITING",
            ).exists()
        )

    def test_duplicate_check_in_rejected(self):
        appointment = self.create_appointment()

        first_response = self.client.post(
            f"/api/appointments/{appointment.id}/check-in/"
        )

        self.assertEqual(
            first_response.status_code,
            status.HTTP_201_CREATED,
        )

        second_response = self.client.post(
            f"/api/appointments/{appointment.id}/check-in/"
        )

        self.assertEqual(
            second_response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )

    # --------------------------------------------------
    # QUEUE MANAGEMENT
    # --------------------------------------------------

    def test_complete_queue_lifecycle(self):
        appointment = self.create_appointment()

        check_in = self.client.post(
            f"/api/appointments/{appointment.id}/check-in/"
        )

        self.assertEqual(
            check_in.status_code,
            status.HTTP_201_CREATED,
        )

        queue_id = check_in.data["id"]

        # Call patient
        call_response = self.client.post(
            f"/api/appointments/queue/{queue_id}/call/"
        )

        self.assertEqual(
            call_response.status_code,
            status.HTTP_200_OK,
        )
        self.assertEqual(call_response.data["status"], "CALLED")

        # Start consultation
        start_response = self.client.post(
            f"/api/appointments/queue/{queue_id}/start/"
        )

        self.assertEqual(
            start_response.status_code,
            status.HTTP_200_OK,
        )
        self.assertEqual(
            start_response.data["status"],
            "IN_CONSULTATION",
        )

        # Complete consultation
        complete_response = self.client.post(
            f"/api/appointments/queue/{queue_id}/complete/"
        )

        self.assertEqual(
            complete_response.status_code,
            status.HTTP_200_OK,
        )
        self.assertEqual(
            complete_response.data["status"],
            "COMPLETED",
        )

        appointment.refresh_from_db()

        self.assertEqual(appointment.status, "COMPLETED")

        queue = QueueEntry.objects.get(id=queue_id)
        self.assertIsNotNone(queue.consultation_completed_at)

    def test_queue_skip_action(self):
        appointment = self.create_appointment()

        check_in = self.client.post(
            f"/api/appointments/{appointment.id}/check-in/"
        )

        queue_id = check_in.data["id"]

        response = self.client.post(
            f"/api/appointments/queue/{queue_id}/skip/"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )
        self.assertEqual(response.data["status"], "SKIPPED")

        appointment.refresh_from_db()

        self.assertEqual(appointment.status, "NO_SHOW")

    def test_daily_queue_list(self):
        appointment = self.create_appointment()

        self.client.post(
            f"/api/appointments/{appointment.id}/check-in/"
        )

        response = self.client.get(
            "/api/appointments/queue/"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )

        self.assertEqual(response.data["count"], 1)

    def test_invalid_queue_action_rejected(self):
        appointment = self.create_appointment()

        check_in = self.client.post(
            f"/api/appointments/{appointment.id}/check-in/"
        )

        queue_id = check_in.data["id"]

        # A waiting patient cannot start consultation directly.
        response = self.client.post(
            f"/api/appointments/queue/{queue_id}/start/"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )

    # --------------------------------------------------
    # ROLE-BASED ACCESS
    # --------------------------------------------------

    def test_patient_cannot_access_queue(self):
        self.client.force_authenticate(user=self.patient_user)

        response = self.client.get(
            "/api/appointments/queue/"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN,
        )

    def test_patient_sees_only_own_appointments(self):
        self.create_appointment()

        self.client.force_authenticate(user=self.patient_user)

        response = self.client.get(
            "/api/appointments/"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )

        self.assertEqual(response.data["count"], 1)

    def test_patient_cannot_view_another_patient_appointment(self):
        appointment = self.create_appointment()

        # Create an appointment for another patient.
        payload = self.appointment_payload.copy()
        payload["patient"] = self.other_patient.id
        payload["start_time"] = "09:30:00"
        payload["end_time"] = "10:00:00"

        other_appointment = self.create_appointment(payload)

        self.client.force_authenticate(user=self.patient_user)

        response = self.client.get(
            f"/api/appointments/{other_appointment.id}/"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_404_NOT_FOUND,
        )
