
from django.db import transaction
from django.shortcuts import get_object_or_404

from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from django.utils import timezone

from .models import Notification, NotificationPreference
from .serializers import (
    NotificationSerializer,
    NotificationPreferenceSerializer,
)
from .permissions import (
    IsNotificationOwner,
    IsNotificationPreferenceOwner,
    is_admin,
)


# =========================================================
# NOTIFICATION LIST
# =========================================================

class NotificationListView(generics.ListAPIView):

    serializer_class = NotificationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user

        queryset = Notification.objects.all()

        if not is_admin(user):
            queryset = queryset.filter(recipient=user)

        is_read = self.request.query_params.get("is_read")

        if is_read is not None:
            if is_read.lower() in ("true", "1"):
                queryset = queryset.filter(is_read=True)
            elif is_read.lower() in ("false", "0"):
                queryset = queryset.filter(is_read=False)

        notification_type = self.request.query_params.get(
            "notification_type"
        )

        if notification_type:
            queryset = queryset.filter(
                notification_type=notification_type.upper()
            )

        return queryset


# =========================================================
# NOTIFICATION DETAIL
# =========================================================

class NotificationDetailView(generics.RetrieveAPIView):

    serializer_class = NotificationSerializer
    permission_classes = [
        IsAuthenticated,
        IsNotificationOwner,
    ]

    def get_queryset(self):
        user = self.request.user

        if is_admin(user):
            return Notification.objects.all()

        return Notification.objects.filter(recipient=user)


# =========================================================
# MARK NOTIFICATION AS READ
# =========================================================

class NotificationMarkReadView(APIView):

    permission_classes = [
        IsAuthenticated,
        IsNotificationOwner,
    ]

    def post(self, request, pk):

        with transaction.atomic():

            notification = get_object_or_404(
                Notification.objects.select_for_update(),
                pk=pk,
            )

            self.check_object_permissions(
                request,
                notification,
            )

            notification.mark_as_read()

        return Response(
            {
                "message": "Notification marked as read.",
                "is_read": notification.is_read,
                "read_at": notification.read_at,
            },
            status=status.HTTP_200_OK,
        )


# =========================================================
# MARK NOTIFICATION AS UNREAD
# =========================================================

class NotificationMarkUnreadView(APIView):

    permission_classes = [
        IsAuthenticated,
        IsNotificationOwner,
    ]

    def post(self, request, pk):

        with transaction.atomic():

            notification = get_object_or_404(
                Notification.objects.select_for_update(),
                pk=pk,
            )

            self.check_object_permissions(
                request,
                notification,
            )

            notification.mark_as_unread()

        return Response(
            {
                "message": "Notification marked as unread.",
                "is_read": notification.is_read,
            },
            status=status.HTTP_200_OK,
        )


# =========================================================
# MARK ALL NOTIFICATIONS AS READ
# =========================================================

class NotificationMarkAllReadView(APIView):

    permission_classes = [IsAuthenticated]

    def post(self, request):

        updated_count = Notification.objects.filter(
            recipient=request.user,
            is_read=False,
        ).update(
            is_read=True,
            read_at=__import__(
                "django.utils.timezone",
                fromlist=["now"],
            ).now(),
        )

        return Response(
            {
                "message": "All notifications marked as read.",
                "updated_count": updated_count,
            },
            status=status.HTTP_200_OK,
        )


# =========================================================
# DELETE NOTIFICATION
# =========================================================

class NotificationDeleteView(generics.DestroyAPIView):

    permission_classes = [
        IsAuthenticated,
        IsNotificationOwner,
    ]

    def get_queryset(self):
        user = self.request.user

        if is_admin(user):
            return Notification.objects.all()

        return Notification.objects.filter(recipient=user)


# =========================================================
# NOTIFICATION PREFERENCES
# =========================================================

class NotificationPreferenceView(
    generics.RetrieveUpdateAPIView
):

    serializer_class = NotificationPreferenceSerializer

    permission_classes = [
        IsAuthenticated,
        IsNotificationPreferenceOwner,
    ]

    def get_object(self):

        preference, created = (
            NotificationPreference.objects.get_or_create(
                user=self.request.user
            )
        )

        self.check_object_permissions(
            self.request,
            preference,
        )

        return preference
