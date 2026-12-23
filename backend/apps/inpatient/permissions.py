
from rest_framework.permissions import BasePermission


def is_admin(user):
    return (
        user.is_authenticated
        and (
            user.is_superuser
            or user.groups.filter(
                name="Super Administrator"
            ).exists()
        )
    )


def is_receptionist(user):
    return (
        user.is_authenticated
        and user.groups.filter(name="Receptionist").exists()
    )


def is_doctor(user):
    return (
        user.is_authenticated
        and user.groups.filter(name="Doctor").exists()
    )


def is_nurse(user):
    return (
        user.is_authenticated
        and user.groups.filter(name="Nurse").exists()
    )


def is_patient(user):
    return (
        user.is_authenticated
        and user.groups.filter(name="Patient").exists()
    )


def can_manage_inpatient(user):
    return (
        is_admin(user)
        or is_receptionist(user)
        or is_doctor(user)
        or is_nurse(user)
    )


class CanViewInpatient(BasePermission):
    def has_permission(self, request, view):
        return (
            is_admin(request.user)
            or is_receptionist(request.user)
            or is_doctor(request.user)
            or is_nurse(request.user)
            or is_patient(request.user)
        )


class CanManageWardsAndRooms(BasePermission):
    def has_permission(self, request, view):
        return is_admin(request.user)


class CanManageBeds(BasePermission):
    def has_permission(self, request, view):
        return (
            is_admin(request.user)
            or is_receptionist(request.user)
        )


class CanManageAdmissions(BasePermission):
    def has_permission(self, request, view):
        return (
            is_admin(request.user)
            or is_receptionist(request.user)
            or is_doctor(request.user)
        )


class CanManageBedAllocations(BasePermission):
    def has_permission(self, request, view):
        return (
            is_admin(request.user)
            or is_receptionist(request.user)
            or is_nurse(request.user)
        )


class CanManageBedTransfers(BasePermission):
    def has_permission(self, request, view):
        return (
            is_admin(request.user)
            or is_receptionist(request.user)
            or is_nurse(request.user)
            or is_doctor(request.user)
        )


class CanManageDischarges(BasePermission):
    def has_permission(self, request, view):
        return (
            is_admin(request.user)
            or is_doctor(request.user)
        )


class IsReadOnlyOrInpatientStaff(BasePermission):
    def has_permission(self, request, view):
        if request.method in ("GET", "HEAD", "OPTIONS"):
            return CanViewInpatient().has_permission(request, view)

        return can_manage_inpatient(request.user)
