
from rest_framework import serializers

from .models import Notification, NotificationPreference


class NotificationSerializer(serializers.ModelSerializer):

    recipient_name = serializers.CharField(
        source="recipient.username",
        read_only=True,
    )

    sender_name = serializers.CharField(
        source="sender.username",
        read_only=True,
    )

    is_expired = serializers.BooleanField(read_only=True)

    class Meta:
        model = Notification
        fields = "__all__"

        read_only_fields = (
            "id",
            "recipient",
            "sender",
            "notification_type",
            "priority",
            "title",
            "message",
            "action_url",
            "metadata",
            "is_read",
            "read_at",
            "expires_at",
            "created_at",
            "updated_at",
        )


class NotificationPreferenceSerializer(serializers.ModelSerializer):

    class Meta:
        model = NotificationPreference
        fields = "__all__"

        read_only_fields = (
            "id",
            "user",
            "created_at",
            "updated_at",
        )
