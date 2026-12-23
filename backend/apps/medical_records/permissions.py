
from rest_framework.permissions import BasePermission


class CanManageMedicalRecords(BasePermission):
    allowed_groups = [
        "Super Administrator",
        "Doctor",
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


class CanViewMedicalRecords(BasePermission):
    allowed_groups = [
        "Super Administrator",
        "Doctor",
        "Nurse",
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

    def has_object_permission(self, request, view, obj):
        user = request.user

        if user.is_superuser:
            return True

        if user.groups.filter(
            name="Super Administrator"
        ).exists():
            return True

        if user.groups.filter(name="Doctor").exists():
            return obj.doctor.staff.user_id == user.id

        if user.groups.filter(name="Patient").exists():
            return obj.patient.user_id == user.id

        if user.groups.filter(name="Nurse").exists():
            return True

        return False
