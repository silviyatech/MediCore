
from rest_framework.permissions import BasePermission, SAFE_METHODS


def is_in_group(user, group_name):
    return (
        user.is_authenticated
        and user.groups.filter(name=group_name).exists()
    )


class IsLaboratoryStaff(BasePermission):
    """Only laboratory technicians and administrators."""

    def has_permission(self, request, view):
        user = request.user

        return (
            user.is_authenticated
            and (
                user.is_superuser
                or is_in_group(user, "Super Administrator")
                or is_in_group(user, "Laboratory Technician")
            )
        )


class CanManageLabCatalogue(BasePermission):
    """Only administrators can manage laboratory categories and tests."""

    def has_permission(self, request, view):
        user = request.user

        return (
            user.is_authenticated
            and (
                user.is_superuser
                or is_in_group(user, "Super Administrator")
            )
        )


class CanManageLabOrders(BasePermission):
    """Doctors and administrators can create/manage lab orders."""

    def has_permission(self, request, view):
        user = request.user

        return (
            user.is_authenticated
            and (
                user.is_superuser
                or is_in_group(user, "Super Administrator")
                or is_in_group(user, "Doctor")
            )
        )


class CanCollectLabSamples(BasePermission):
    """Nurses, laboratory technicians and administrators can collect samples."""

    def has_permission(self, request, view):
        user = request.user

        return (
            user.is_authenticated
            and (
                user.is_superuser
                or is_in_group(user, "Super Administrator")
                or is_in_group(user, "Nurse")
                or is_in_group(user, "Laboratory Technician")
            )
        )


class CanProcessLabSamples(BasePermission):
    """Laboratory technicians and administrators can process samples."""

    def has_permission(self, request, view):
        user = request.user

        return (
            user.is_authenticated
            and (
                user.is_superuser
                or is_in_group(user, "Super Administrator")
                or is_in_group(user, "Laboratory Technician")
            )
        )


class CanManageLabResults(BasePermission):
    """Laboratory technicians and administrators can enter results."""

    def has_permission(self, request, view):
        user = request.user

        return (
            user.is_authenticated
            and (
                user.is_superuser
                or is_in_group(user, "Super Administrator")
                or is_in_group(user, "Laboratory Technician")
            )
        )


class CanVerifyLabResults(BasePermission):
    """Only authorized doctors and administrators can verify results."""

    def has_permission(self, request, view):
        user = request.user

        return (
            user.is_authenticated
            and (
                user.is_superuser
                or is_in_group(user, "Super Administrator")
                or is_in_group(user, "Doctor")
            )
        )


class CanViewLabOrders(BasePermission):
    """Authenticated users can view orders subject to queryset scoping."""

    def has_permission(self, request, view):
        return request.user.is_authenticated


class CanViewLabResults(BasePermission):
    """Authenticated users can view results subject to queryset scoping."""

    def has_permission(self, request, view):
        return request.user.is_authenticated


class IsReadOnlyOrLaboratoryStaff(BasePermission):
    """
    Read access is controlled separately by queryset scoping.
    Write access is restricted to laboratory staff.
    """

    def has_permission(self, request, view):
        if request.method in SAFE_METHODS:
            return request.user.is_authenticated

        return IsLaboratoryStaff().has_permission(request, view)
