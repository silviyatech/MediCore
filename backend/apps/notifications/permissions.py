
from rest_framework.permissions import BasePermission, SAFE_METHODS


def is_admin(user):
    return (
        user
        and user.is_authenticated
        and (
            user.is_superuser
            or user.groups.filter(
                name="Super Administrator"
            ).exists()
        )
    )


class IsNotificationOwner(BasePermission):
    """
    Users can access only their own notifications.
    Super Administrators can access all notifications.
    """

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
        )

    def has_object_permission(self, request, view, obj):
        return (
            is_admin(request.user)
            or obj.recipient_id == request.user.id
        )


class IsNotificationPreferenceOwner(BasePermission):
    """
    Users can manage only their own notification preferences.
    """

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
        )

    def has_object_permission(self, request, view, obj):
        return (
            is_admin(request.user)
            or obj.user_id == request.user.id
        )
