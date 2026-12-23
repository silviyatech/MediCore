from rest_framework.permissions import BasePermission


class IsInGroup(BasePermission):
    """
    Allows access only to authenticated users
    belonging to one of the specified Django Groups.
    """

    allowed_groups = ()

    def has_permission(self, request, view):
        user = request.user

        return bool(
            user
            and user.is_authenticated
            and user.groups.filter(
                name__in=self.allowed_groups
            ).exists()
        )


class IsSuperAdministrator(BasePermission):
    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.is_superuser
        )