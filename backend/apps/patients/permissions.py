from rest_framework.permissions import BasePermission


class CanManagePatients(BasePermission):
    """
    Only Super Administrators and Receptionists
    can manage patient records.
    """

    def has_permission(self, request, view):
        user = request.user

        if not user or not user.is_authenticated:
            return False

        return (
            user.is_superuser
            or user.groups.filter(name="Super Administrator").exists()
            or user.groups.filter(name="Receptionist").exists()
        )