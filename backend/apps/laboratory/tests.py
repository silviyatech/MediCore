
from django.contrib.auth import get_user_model
from django.utils import timezone

from rest_framework.test import APITestCase

from apps.patients.models import Patient
from apps.staff.models import Department, Staff, DoctorProfile

from .models import (
    LabCategory,
    LabTest,
    LabOrder,
    LabOrderItem,
    LabSample,
    LabResult,
    LabResultVerification,
)


User = get_user_model()


class LaboratoryAPITests(APITestCase):

    def setUp(self):
        # Super Administrator
        self.admin = User.objects.create_superuser(
            username="labadmin",
            email="labadmin@example.com",
            password="TestPassword123!",
        )

        self.client.force_authenticate(user=self.admin)

        # Department
        self.department = Department.objects.create(
            name="General Medicine",
            code="GEN",
        )

        # Doctor account and profile
        self.doctor_user = User.objects.create_user(
            username="doctor01",
            email="doctor01@example.com",
            password="TestPassword123!",
        )

        self.staff = Staff.objects.create(
            user=self.doctor_user,
            department=self.department,
            first_name="Arjun",
            last_name="Mehta",
            email="doctor01@example.com",
            phone="9876543210",
            designation="Doctor",
            date_of_joining=timezone.localdate(),
        )

        self.doctor = DoctorProfile.objects.create(
            staff=self.staff,
            specialization="General Medicine",
            qualifications="MBBS, MD",
            license_number="TEST-LIC-001",
            experience_years=5,
            consultation_fee="500.00",
        )

        # Patient
        self.patient = Patient.objects.create(
            first_name="Priya",
            last_name="Sharma",
            gender=Patient.Gender.FEMALE,
            blood_group=Patient.BloodGroup.O_POSITIVE,
            phone="9876543211",
            email="priya.test@example.com",
        )

        # Laboratory category
        self.category = LabCategory.objects.create(
            name="Hematology",
            description="Blood investigations",
        )

        # Laboratory test
        self.lab_test = LabTest.objects.create(
            category=self.category,
            name="Complete Blood Count",
            code="CBC-TEST-001",
            price="500.00",
            sample_type=LabTest.SampleType.BLOOD,
            reference_range="As per laboratory reference values",
        )

    def create_lab_order(self):
        response = self.client.post(
            "/api/laboratory/orders/",
            {
                "patient": self.patient.id,
                "doctor": self.doctor.id,
                "items": [
                    {
                        "lab_test": self.lab_test.id,
                    }
                ],
                "clinical_notes": "Routine blood investigation",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201)
        return response.data

    def test_lab_category_list(self):
        response = self.client.get(
            "/api/laboratory/categories/"
        )

        self.assertEqual(response.status_code, 200)

    def test_lab_test_list(self):
        response = self.client.get(
            "/api/laboratory/tests/"
        )

        self.assertEqual(response.status_code, 200)

    def test_lab_order_creation(self):
        order_data = self.create_lab_order()

        self.assertEqual(
            order_data["patient"],
            self.patient.id,
        )

        self.assertEqual(
            order_data["doctor"],
            self.doctor.id,
        )

        self.assertEqual(
            order_data["status"],
            LabOrder.Status.ORDERED,
        )

        self.assertEqual(len(order_data["items"]), 1)

    def test_sample_collection(self):
        order_data = self.create_lab_order()

        order_item_id = order_data["items"][0]["id"]

        response = self.client.post(
            f"/api/laboratory/order-items/{order_item_id}/collect-sample/",
            {
                "notes": "Sample collected for testing",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201)

        sample = LabSample.objects.get(
            order_item_id=order_item_id
        )

        self.assertEqual(
            sample.status,
            LabSample.Status.COLLECTED,
        )

        self.assertEqual(
            sample.sample_type,
            LabTest.SampleType.BLOOD,
        )

    def test_sample_processing_and_result_verification(self):
        order_data = self.create_lab_order()
        order_item_id = order_data["items"][0]["id"]

        # Collect sample
        collection_response = self.client.post(
            f"/api/laboratory/order-items/{order_item_id}/collect-sample/",
            {"notes": "Sample collected"},
            format="json",
        )

        self.assertEqual(collection_response.status_code, 201)

        sample = LabSample.objects.get(
            order_item_id=order_item_id
        )

        # Receive sample
        response = self.client.patch(
            f"/api/laboratory/samples/{sample.id}/status/",
            {"status": "RECEIVED"},
            format="json",
        )

        self.assertEqual(response.status_code, 200)

        # Start processing
        response = self.client.patch(
            f"/api/laboratory/samples/{sample.id}/status/",
            {"status": "PROCESSING"},
            format="json",
        )

        self.assertEqual(response.status_code, 200)

        # Enter laboratory result
        response = self.client.post(
            f"/api/laboratory/samples/{sample.id}/results/",
            {
                "result_value": "Normal",
                "unit": "cells/mcL",
                "flag": "NORMAL",
                "technician_comments": "Test result entered",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201)

        result = LabResult.objects.get(sample=sample)

        # Verify result
        response = self.client.post(
            f"/api/laboratory/results/{result.id}/verify/",
            {
                "status": "VERIFIED",
                "review_notes": "Result reviewed and verified",
            },
            format="json",
        )

        self.assertEqual(response.status_code, 201)

        result.refresh_from_db()
        sample.refresh_from_db()

        self.assertTrue(
            LabResultVerification.objects.filter(
                result=result,
                status=LabResultVerification.Status.VERIFIED,
            ).exists()
        )

        self.assertEqual(
            sample.status,
            LabSample.Status.COMPLETED,
        )
