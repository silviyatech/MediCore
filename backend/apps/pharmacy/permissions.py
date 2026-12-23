
from rest_framework.permissions import BasePermission, SAFE_METHODS


# =========================================================
# ROLE HELPERS
# =========================================================

def is_in_group(user, group_name):
    return (
        user.is_authenticated
        and user.groups.filter(name=group_name).exists()
    )


def is_admin(user):
    return (
        user.is_authenticated
        and (
            user.is_superuser
            or is_in_group(user, "Super Administrator")
        )
    )


def is_pharmacist(user):
    return is_in_group(user, "Pharmacist")


def can_manage_pharmacy(user):
    return is_admin(user) or is_pharmacist(user)


# =========================================================
# 1. PHARMACY ACCESS
# =========================================================

class IsPharmacyStaff(BasePermission):
    def has_permission(self, request, view):
        return (
            request.user.is_authenticated
            and (
                can_manage_pharmacy(request.user)
                or is_in_group(request.user, "Doctor")
                or is_in_group(request.user, "Nurse")
                or is_in_group(request.user, "Receptionist")
                or is_in_group(request.user, "Accountant")
            )
        )


# =========================================================
# 2. MEDICINE CATALOGUE MANAGEMENT
# =========================================================

class CanManageMedicineCatalogue(BasePermission):
    def has_permission(self, request, view):
        return can_manage_pharmacy(request.user)


# =========================================================
# 3. SUPPLIER MANAGEMENT
# =========================================================

class CanManageSuppliers(BasePermission):
    def has_permission(self, request, view):
        return can_manage_pharmacy(request.user)


# =========================================================
# 4. PURCHASE MANAGEMENT
# =========================================================

class CanManagePurchases(BasePermission):
    def has_permission(self, request, view):
        return can_manage_pharmacy(request.user)


# =========================================================
# 5. INVENTORY MANAGEMENT
# =========================================================

class CanManageInventory(BasePermission):
    def has_permission(self, request, view):
        return can_manage_pharmacy(request.user)


# =========================================================
# 6. MEDICINE DISPENSING
# =========================================================

class CanDispenseMedicine(BasePermission):
    def has_permission(self, request, view):
        return can_manage_pharmacy(request.user)


# =========================================================
# 7. STOCK MOVEMENT ACCESS
# =========================================================

class CanViewStockMovements(BasePermission):
    def has_permission(self, request, view):
        return (
            request.user.is_authenticated
            and (
                can_manage_pharmacy(request.user)
                or is_in_group(request.user, "Accountant")
            )
        )


# =========================================================
# 8. PHARMACY READ ACCESS
# =========================================================

class CanViewPharmacy(BasePermission):
    def has_permission(self, request, view):
        return (
            request.user.is_authenticated
            and (
                can_manage_pharmacy(request.user)
                or is_in_group(request.user, "Doctor")
                or is_in_group(request.user, "Nurse")
                or is_in_group(request.user, "Receptionist")
                or is_in_group(request.user, "Accountant")
                or is_in_group(request.user, "Patient")
            )
        )


# =========================================================
# 9. READ-ONLY OR PHARMACY STAFF
# =========================================================

class IsReadOnlyOrPharmacyStaff(BasePermission):
    def has_permission(self, request, view):
        if not request.user.is_authenticated:
            return False

        if request.method in SAFE_METHODS:
            return CanViewPharmacy().has_permission(request, view)

        return can_manage_pharmacy(request.user)
