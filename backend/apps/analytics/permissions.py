
from rest_framework.permissions import BasePermission


class IsAnalyticsAdmin(BasePermission):
    """
    Only Super Administrators can access the global analytics dashboard.
    """

    message = "Only Super Administrators can access hospital analytics."

    def has_permission(self, request, view):
        user = request.user

        return bool(
            user
            and user.is_authenticated
            and (
                user.is_superuser
                or user.groups.filter(
                    name="Super Administrator"
                ).exists()
            )
        )
