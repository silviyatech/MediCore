
from django.contrib.auth import get_user_model

from .models import Notification, NotificationPreference


User = get_user_model()


NOTIFICATION_PREFERENCE_MAP = {
    Notification.NotificationType.APPOINTMENT:
        "appointment_notifications",

    Notification.NotificationType.ADMISSION:
        "admission_notifications",

    Notification.NotificationType.DISCHARGE:
        "admission_notifications",

    Notification.NotificationType.LABORATORY:
        "laboratory_notifications",

    Notification.NotificationType.PHARMACY:
        "pharmacy_notifications",

    Notification.NotificationType.BILLING:
        "billing_notifications",

    Notification.NotificationType.PRESCRIPTION:
        "prescription_notifications",

    Notification.NotificationType.SYSTEM:
        "system_notifications",

    Notification.NotificationType.GENERAL:
        "general_notifications",
}


def create_notification(
    recipient,
    title,
    message,
    notification_type=Notification.NotificationType.GENERAL,
    priority=Notification.Priority.NORMAL,
    sender=None,
    action_url="",
    metadata=None,
    expires_at=None,
):
    """
    Creates an in-app notification for a user.

    Respects the user's in-app notification preferences.
    Returns the Notification instance or None if disabled.
    """

    if not recipient or not recipient.is_authenticated:
        raise ValueError("A valid authenticated recipient is required.")

    if not isinstance(recipient, User):
        raise ValueError("Recipient must be a valid user.")

    if sender is not None and not isinstance(sender, User):
        raise ValueError("Sender must be a valid user.")

    if not title or not title.strip():
        raise ValueError("Notification title cannot be empty.")

    if not message or not message.strip():
        raise ValueError("Notification message cannot be empty.")

    valid_types = Notification.NotificationType.values

    if notification_type not in valid_types:
        raise ValueError("Invalid notification type.")

    valid_priorities = Notification.Priority.values

    if priority not in valid_priorities:
        raise ValueError("Invalid notification priority.")

    if metadata is not None and not isinstance(metadata, dict):
        raise ValueError("Notification metadata must be a dictionary.")

    preferences, created = (
        NotificationPreference.objects.get_or_create(
            user=recipient
        )
    )

    if not preferences.in_app_enabled:
        return None

    preference_field = NOTIFICATION_PREFERENCE_MAP.get(
        notification_type
    )

    if preference_field and not getattr(
        preferences,
        preference_field,
        False,
    ):
        return None

    notification = Notification.objects.create(
        recipient=recipient,
        sender=sender,
        notification_type=notification_type,
        priority=priority,
        title=title.strip(),
        message=message.strip(),
        action_url=action_url,
        metadata=metadata or {},
        expires_at=expires_at,
    )

    return notification
