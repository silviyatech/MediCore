
from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from rest_framework import status
from rest_framework.test import APITestCase

User = get_user_model()


class AuthenticationAPITests(APITestCase):

    def setUp(self):
        self.patient_group, _ = Group.objects.get_or_create(
            name="Patient"
        )

        self.register_url = "/api/auth/register/"
        self.login_url = "/api/auth/login/"
        self.profile_url = "/api/auth/profile/"

        self.user_data = {
            "username": "testpatient",
            "email": "testpatient@example.com",
            "first_name": "Test",
            "last_name": "Patient",
            "password": "TestPatient@123",
            "password_confirm": "TestPatient@123",
        }

    def test_patient_registration(self):
        response = self.client.post(
            self.register_url,
            self.user_data,
            format="json"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED
        )

        user = User.objects.get(
            email="testpatient@example.com"
        )

        self.assertTrue(user.groups.filter(
            name="Patient"
        ).exists())

    def test_duplicate_email_rejected(self):
        User.objects.create_user(
            username="existing",
            email="testpatient@example.com",
            password="Existing@123"
        )

        response = self.client.post(
            self.register_url,
            self.user_data,
            format="json"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST
        )

    def test_email_login(self):
        User.objects.create_user(
            username="loginpatient",
            email="login@example.com",
            password="Login@12345"
        )

        response = self.client.post(
            self.login_url,
            {
                "email": "login@example.com",
                "password": "Login@12345",
            },
            format="json"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK
        )

        self.assertIn("access", response.data)
        self.assertIn("refresh", response.data)

    def test_invalid_login_rejected(self):
        response = self.client.post(
            self.login_url,
            {
                "email": "wrong@example.com",
                "password": "WrongPassword@123",
            },
            format="json"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED
        )

    def test_authenticated_profile(self):
        user = User.objects.create_user(
            username="profilepatient",
            email="profile@example.com",
            password="Profile@12345"
        )

        self.client.force_authenticate(user=user)

        response = self.client.get(self.profile_url)

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK
        )

        self.assertEqual(
            response.data["email"],
            "profile@example.com"
        )

    def test_unauthenticated_profile_rejected(self):
        response = self.client.get(self.profile_url)

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED
        )
