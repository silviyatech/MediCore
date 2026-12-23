
from rest_framework.permissions import BasePermission


class CanManageAppointments(BasePermission):
    """
    Allows authorized hospital staff and patients
    to access appointment operations.
    """

    allowed_groups = [
        "Super Administrator",
        "Receptionist",
        "Doctor",
        "Patient",
    ]

    def has_permission(self, request, view):
        user = request.user

        if not user or not user.is_authenticated:
            return False

        if user.is_superuser:
            return True

        return user.groups.filter(
            name__in=self.allowed_groups
        ).exists()


class CanManageAppointmentQueue(BasePermission):
    """
    Queue operations are restricted to authorized hospital staff.
    """

    allowed_groups = [
        "Super Administrator",
        "Receptionist",
        "Doctor",
        "Nurse",
    ]

    def has_permission(self, request, view):
        user = request.user

        if not user or not user.is_authenticated:
            return False

        if user.is_superuser:
            return True

        return user.groups.filter(
            name__in=self.allowed_groups
        ).exists()
