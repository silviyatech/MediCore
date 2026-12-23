
from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from rest_framework import status
from rest_framework.test import APITestCase

from .models import Patient, PatientAddress, EmergencyContact

User = get_user_model()


class PatientManagementAPITests(APITestCase):

    def setUp(self):
        # Create Super Administrator
        self.admin = User.objects.create_superuser(
            username="admin",
            email="admin@medicore.com",
            password="AdminPass123!"
        )

        # Create Patient account
        self.patient_user = User.objects.create_user(
            username="patient",
            email="patient@medicore.com",
            password="PatientPass123!"
        )

        patient_group, _ = Group.objects.get_or_create(name="Patient")
        self.patient_user.groups.add(patient_group)

        # Authenticate as administrator
        self.client.force_authenticate(user=self.admin)

        # Create sample patient
        self.patient = Patient.objects.create(
            first_name="Rahul",
            last_name="Sharma",
            gender="MALE",
            blood_group="O+",
            phone="9876543210",
            email="rahul@example.com",
        )

        self.patient_url = (
            f"/api/patients/{self.patient.id}/"
        )

    def test_patient_creation(self):
        response = self.client.post(
            "/api/patients/",
            {
                "first_name": "Amit",
                "last_name": "Patil",
                "gender": "MALE",
                "blood_group": "A+",
                "phone": "9876543211",
                "email": "amit@example.com",
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertTrue(
            Patient.objects.filter(email="amit@example.com").exists()
        )

    def test_patient_list(self):
        response = self.client.get("/api/patients/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 1)

    def test_patient_detail(self):
        response = self.client.get(self.patient_url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["first_name"], "Rahul")

    def test_patient_update(self):
        response = self.client.patch(
            self.patient_url,
            {"phone": "9123456789"},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        self.patient.refresh_from_db()
        self.assertEqual(self.patient.phone, "9123456789")

    def test_patient_search(self):
        response = self.client.get(
            "/api/patients/?search=Rahul"
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 1)

    def test_patient_gender_filter(self):
        response = self.client.get(
            "/api/patients/?gender=MALE"
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 1)

    def test_address_creation(self):
        response = self.client.post(
            f"/api/patients/{self.patient.id}/addresses/",
            {
                "address_type": "HOME",
                "address_line_1": "24 MG Road",
                "city": "Pune",
                "state": "Maharashtra",
                "postal_code": "411001",
                "country": "India",
                "is_primary": True,
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(
            PatientAddress.objects.filter(patient=self.patient).count(),
            1,
        )

    def test_emergency_contact_creation(self):
        response = self.client.post(
            f"/api/patients/{self.patient.id}/emergency-contacts/",
            {
                "name": "Anita Sharma",
                "relationship": "Wife",
                "phone": "9876543210",
                "email": "anita@example.com",
                "is_primary": True,
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(
            EmergencyContact.objects.filter(patient=self.patient).count(),
            1,
        )

    def test_patient_soft_deactivation(self):
        response = self.client.patch(
            f"/api/patients/{self.patient.id}/deactivate/",
            {},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        self.patient.refresh_from_db()
        self.assertFalse(self.patient.is_active)

    def test_patient_cannot_access_management_api(self):
        self.client.force_authenticate(user=self.patient_user)

        response = self.client.get("/api/patients/")

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN,
        )

    def test_unauthenticated_user_cannot_access_patients(self):
        self.client.force_authenticate(user=None)

        response = self.client.get("/api/patients/")

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED,
        )
