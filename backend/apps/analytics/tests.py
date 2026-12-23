from django.contrib.auth import get_user_model
from rest_framework import status
from rest_framework.test import APITestCase


User = get_user_model()


class AnalyticsDashboardTests(APITestCase):

    def setUp(self):
        self.admin = User.objects.create_superuser(
            username="analyticsadmin",
            email="analyticsadmin@medicore.com",
            password="Admin@12345",
        )

        self.normal_user = User.objects.create_user(
            username="normaluser",
            email="normaluser@medicore.com",
            password="User@12345",
        )

        self.url = "/api/analytics/dashboard/"

    def test_superuser_can_access_dashboard(self):
        self.client.force_authenticate(user=self.admin)

        response = self.client.get(self.url)

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )

    def test_normal_user_cannot_access_dashboard(self):
        self.client.force_authenticate(user=self.normal_user)

        response = self.client.get(self.url)

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN,
        )

    def test_unauthenticated_user_cannot_access_dashboard(self):
        response = self.client.get(self.url)

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED,
        )

    def test_invalid_start_date_returns_400(self):
        self.client.force_authenticate(user=self.admin)

        response = self.client.get(
            self.url,
            {"start_date": "invalid-date"},
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )

    def test_reversed_date_range_returns_400(self):
        self.client.force_authenticate(user=self.admin)

        response = self.client.get(
            self.url,
            {
                "start_date": "2026-12-20",
                "end_date": "2026-12-10",
            },
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )