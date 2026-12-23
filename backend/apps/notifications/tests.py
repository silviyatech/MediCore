
from django.contrib.auth import get_user_model

from rest_framework import status
from rest_framework.test import APITestCase

from .models import Notification, NotificationPreference
from .services import create_notification


User = get_user_model()


class NotificationAPITests(APITestCase):

    def setUp(self):
        self.admin = User.objects.create_superuser(
            username="notificationadmin",
            email="notificationadmin@example.com",
            password="TestPass123!",
        )

        self.user = User.objects.create_user(
            username="notificationuser",
            email="notificationuser@example.com",
            password="TestPass123!",
        )

        self.other_user = User.objects.create_user(
            username="otheruser",
            email="otheruser@example.com",
            password="TestPass123!",
        )

        self.notification = Notification.objects.create(
            recipient=self.user,
            notification_type=Notification.NotificationType.GENERAL,
            priority=Notification.Priority.NORMAL,
            title="Welcome",
            message="Welcome to MediCore.",
        )

        self.client.force_authenticate(user=self.user)

    # -----------------------------------------------------
    # NOTIFICATION SERVICE
    # -----------------------------------------------------

    def test_create_notification(self):
        notification = create_notification(
            recipient=self.user,
            title="Appointment Confirmed",
            message="Your appointment has been confirmed.",
            notification_type="APPOINTMENT",
        )

        self.assertIsNotNone(notification)
        self.assertEqual(notification.recipient, self.user)
        self.assertEqual(
            notification.notification_type,
            "APPOINTMENT",
        )

    def test_notification_respects_disabled_preferences(self):
        NotificationPreference.objects.create(
            user=self.user,
            in_app_enabled=False,
        )

        notification = create_notification(
            recipient=self.user,
            title="Test Notification",
            message="This should not be created.",
        )

        self.assertIsNone(notification)

    def test_notification_category_preference(self):
        NotificationPreference.objects.create(
            user=self.user,
            appointment_notifications=False,
        )

        notification = create_notification(
            recipient=self.user,
            title="Appointment Update",
            message="Appointment information.",
            notification_type="APPOINTMENT",
        )

        self.assertIsNone(notification)

    # -----------------------------------------------------
    # NOTIFICATION LIST AND DETAIL
    # -----------------------------------------------------

    def test_list_own_notifications(self):
        response = self.client.get("/api/notifications/")

        self.assertEqual(response.status_code, status.HTTP_200_OK)

    def test_user_cannot_retrieve_another_users_notification(self):
        other_notification = Notification.objects.create(
            recipient=self.other_user,
            title="Private Notification",
            message="This belongs to another user.",
        )

        response = self.client.get(
            f"/api/notifications/{other_notification.id}/"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_404_NOT_FOUND,
        )

    def test_filter_unread_notifications(self):
        response = self.client.get(
            "/api/notifications/?is_read=false"
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)

    # -----------------------------------------------------
    # READ AND UNREAD
    # -----------------------------------------------------

    def test_mark_notification_as_read(self):
        response = self.client.post(
            f"/api/notifications/{self.notification.id}/read/"
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        self.notification.refresh_from_db()

        self.assertTrue(self.notification.is_read)
        self.assertIsNotNone(self.notification.read_at)

    def test_mark_notification_as_unread(self):
        self.notification.mark_as_read()

        response = self.client.post(
            f"/api/notifications/{self.notification.id}/unread/"
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        self.notification.refresh_from_db()

        self.assertFalse(self.notification.is_read)
        self.assertIsNone(self.notification.read_at)

    def test_mark_all_notifications_as_read(self):
        Notification.objects.create(
            recipient=self.user,
            title="Second Notification",
            message="Another notification.",
        )

        response = self.client.post(
            "/api/notifications/mark-all-read/"
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        self.assertFalse(
            Notification.objects.filter(
                recipient=self.user,
                is_read=False,
            ).exists()
        )

    # -----------------------------------------------------
    # NOTIFICATION PREFERENCES
    # -----------------------------------------------------

    def test_retrieve_notification_preferences(self):
        response = self.client.get(
            "/api/notifications/preferences/"
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        self.assertTrue(
            NotificationPreference.objects.filter(
                user=self.user
            ).exists()
        )

    def test_update_notification_preferences(self):
        response = self.client.patch(
            "/api/notifications/preferences/",
            {
                "email_enabled": True,
                "appointment_notifications": False,
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)

        preference = NotificationPreference.objects.get(
            user=self.user
        )

        self.assertTrue(preference.email_enabled)
        self.assertFalse(preference.appointment_notifications)

    # -----------------------------------------------------
    # DELETE NOTIFICATION
    # -----------------------------------------------------

    def test_delete_own_notification(self):
        response = self.client.delete(
            f"/api/notifications/{self.notification.id}/delete/"
        )

        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)

        self.assertFalse(
            Notification.objects.filter(
                id=self.notification.id
            ).exists()
        )

    # -----------------------------------------------------
    # AUTHENTICATION
    # -----------------------------------------------------

    def test_unauthenticated_user_cannot_access_notifications(self):
        self.client.force_authenticate(user=None)

        response = self.client.get("/api/notifications/")

        self.assertIn(
            response.status_code,
            [
                status.HTTP_401_UNAUTHORIZED,
                status.HTTP_403_FORBIDDEN,
            ],
        )
