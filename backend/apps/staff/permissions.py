from rest_framework.permissions import BasePermission


class CanManageStaff(BasePermission):
    allowed_groups = [
        "Super Administrator",
        "Receptionist",
    ]

    def has_permission(self, request, view):
        user = request.user

        return bool(
            user
            and user.is_authenticated
            and (
                user.is_superuser
                or user.groups.filter(
                    name__in=self.allowed_groups
                ).exists()
            )
        )


class CanManageSchedules(BasePermission):
    allowed_groups = [
        "Super Administrator",
        "Receptionist",
        "Doctor",
    ]

    def has_permission(self, request, view):
        user = request.user

        return bool(
            user
            and user.is_authenticated
            and (
                user.is_superuser
                or user.groups.filter(
                    name__in=self.allowed_groups
                ).exists()
            )
        )


class CanManageLeave(BasePermission):
    allowed_groups = [
        "Super Administrator",
        "Receptionist",
    ]

    def has_permission(self, request, view):
        user = request.user

        return bool(
            user
            and user.is_authenticated
            and (
                user.is_superuser
                or user.groups.filter(
                    name__in=self.allowed_groups
                ).exists()
            )
        )