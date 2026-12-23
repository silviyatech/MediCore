
from datetime import date, time, timedelta

from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group

from rest_framework import status
from rest_framework.test import APITestCase, APIClient

from .models import (
    Department,
    Staff,
    DoctorProfile,
    StaffSchedule,
    StaffLeave,
)

User = get_user_model()


class StaffManagementAPITests(APITestCase):

    def setUp(self):
        # Create administrator
        self.admin_user = User.objects.create_superuser(
            username="staffadmin",
            email="staffadmin@example.com",
            password="AdminPass123!",
        )

        self.client = APIClient()
        self.client.force_authenticate(user=self.admin_user)

        # Create department
        self.department = Department.objects.create(
            name="Cardiology",
            code="CARD",
            description="Heart and cardiovascular department.",
        )

        # Create Doctor role
        doctor_group, _ = Group.objects.get_or_create(name="Doctor")

        # Create doctor user
        self.staff_user = User.objects.create_user(
            username="doctor01",
            email="doctor01@example.com",
            password="DoctorPass123!",
        )

        self.staff_user.groups.add(doctor_group)

        # Create staff profile
        self.staff = Staff.objects.create(
            user=self.staff_user,
            department=self.department,
            first_name="Aarav",
            last_name="Sharma",
            email="doctor01@example.com",
            phone="9876543210",
            designation="Consultant",
            date_of_joining=date.today() - timedelta(days=365),
        )

    def test_department_creation(self):
        response = self.client.post(
            "/api/staff/departments/",
            {
                "name": "Neurology",
                "code": "NEURO",
                "description": "Neurology department",
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED,
        )

    def test_department_list(self):
        response = self.client.get("/api/staff/departments/")

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )

    def test_staff_creation(self):
        # Create Nurse role
        nurse_group, _ = Group.objects.get_or_create(name="Nurse")

        # Create nurse user
        new_user = User.objects.create_user(
            username="nurse01",
            email="nurse01@example.com",
            password="NursePass123!",
        )

        new_user.groups.add(nurse_group)

        response = self.client.post(
            "/api/staff/",
            {
                "user": new_user.id,
                "department": self.department.id,
                "first_name": "Priya",
                "last_name": "Patel",
                "email": "nurse01@example.com",
                "phone": "9876543211",
                "designation": "Staff Nurse",
                "employment_type": "FULL_TIME",
                "employment_status": "ACTIVE",
                "date_of_joining": str(date.today()),
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED,
        )

    def test_staff_list(self):
        response = self.client.get("/api/staff/")

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )

    def test_staff_detail(self):
        response = self.client.get(
            f"/api/staff/{self.staff.id}/"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )

    def test_doctor_profile_creation(self):
        response = self.client.post(
            "/api/staff/doctors/",
            {
                "staff": self.staff.id,
                "specialization": "Cardiology",
                "qualifications": "MBBS, MD",
                "license_number": "MED-LIC-001",
                "experience_years": 8,
                "consultation_fee": "800.00",
                "bio": "Experienced cardiology consultant.",
                "is_available_for_appointments": True,
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED,
        )

    def test_schedule_creation(self):
        response = self.client.post(
            "/api/staff/schedules/",
            {
                "staff": self.staff.id,
                "weekday": 0,
                "start_time": "09:00:00",
                "end_time": "13:00:00",
                "slot_duration_minutes": 30,
                "is_available": True,
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED,
        )

    def test_overlapping_schedule_rejected(self):
        StaffSchedule.objects.create(
            staff=self.staff,
            weekday=0,
            start_time=time(9, 0),
            end_time=time(13, 0),
        )

        response = self.client.post(
            "/api/staff/schedules/",
            {
                "staff": self.staff.id,
                "weekday": 0,
                "start_time": "11:00:00",
                "end_time": "15:00:00",
                "slot_duration_minutes": 30,
                "is_available": True,
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )

    def test_leave_request_creation(self):
        response = self.client.post(
            "/api/staff/leaves/",
            {
                "staff": self.staff.id,
                "leave_type": "CASUAL",
                "start_date": str(date.today() + timedelta(days=5)),
                "end_date": str(date.today() + timedelta(days=7)),
                "reason": "Personal work",
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED,
        )

    def test_leave_approval(self):
        leave = StaffLeave.objects.create(
            staff=self.staff,
            leave_type="CASUAL",
            start_date=date.today() + timedelta(days=5),
            end_date=date.today() + timedelta(days=7),
            reason="Personal work",
        )

        response = self.client.post(
            f"/api/staff/leaves/{leave.id}/review/",
            {
                "status": "APPROVED",
                "review_remarks": "Approved by administration.",
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )

        leave.refresh_from_db()

        self.assertEqual(
            leave.status,
            "APPROVED",
        )

    def test_patient_cannot_manage_staff(self):
        # Create Patient role
        patient_group, _ = Group.objects.get_or_create(name="Patient")

        # Create patient user
        patient = User.objects.create_user(
            username="patientstafftest",
            email="patientstafftest@example.com",
            password="PatientPass123!",
        )

        patient.groups.add(patient_group)

        self.client.force_authenticate(user=patient)

        response = self.client.get("/api/staff/")

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN,
        )
