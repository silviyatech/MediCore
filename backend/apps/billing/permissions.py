
from rest_framework.permissions import BasePermission


# =========================================================
# ROLE HELPER FUNCTIONS
# =========================================================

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


def is_accountant(user):
    return (
        user.is_authenticated
        and user.groups.filter(
            name="Accountant"
        ).exists()
    )


def is_receptionist(user):
    return (
        user.is_authenticated
        and user.groups.filter(
            name="Receptionist"
        ).exists()
    )


def is_doctor(user):
    return (
        user.is_authenticated
        and user.groups.filter(
            name="Doctor"
        ).exists()
    )


def is_patient(user):
    return (
        user.is_authenticated
        and user.groups.filter(
            name="Patient"
        ).exists()
    )


def can_manage_billing(user):
    return (
        is_admin(user)
        or is_accountant(user)
        or is_receptionist(user)
    )


# =========================================================
# 1. VIEW BILLING INFORMATION
# =========================================================

class CanViewBilling(BasePermission):

    message = "You do not have permission to view billing information."

    def has_permission(self, request, view):
        user = request.user

        return (
            can_manage_billing(user)
            or is_doctor(user)
            or is_patient(user)
        )


# =========================================================
# 2. MANAGE INVOICES
# =========================================================

class CanManageInvoices(BasePermission):

    message = "Only authorized billing staff can manage invoices."

    def has_permission(self, request, view):
        return can_manage_billing(request.user)


# =========================================================
# 3. MANAGE SERVICE PRICES
# =========================================================

class CanManageServicePrices(BasePermission):

    message = "You do not have permission to manage service prices."

    def has_permission(self, request, view):
        return (
            is_admin(request.user)
            or is_accountant(request.user)
        )


# =========================================================
# 4. MANAGE PAYMENTS
# =========================================================

class CanManagePayments(BasePermission):

    message = "Only authorized billing staff can manage payments."

    def has_permission(self, request, view):
        return can_manage_billing(request.user)


# =========================================================
# 5. MANAGE REFUNDS
# =========================================================

class CanManageRefunds(BasePermission):

    message = "Only authorized billing staff can manage refunds."

    def has_permission(self, request, view):
        return (
            is_admin(request.user)
            or is_accountant(request.user)
        )


# =========================================================
# 6. VIEW PAYMENT TRANSACTIONS
# =========================================================

class CanViewPaymentTransactions(BasePermission):

    message = "You do not have permission to view payment transactions."

    def has_permission(self, request, view):
        return can_manage_billing(request.user)


# =========================================================
# 7. READ-ONLY OR BILLING STAFF
# =========================================================

class IsReadOnlyOrBillingStaff(BasePermission):

    message = "You do not have permission to modify billing information."

    def has_permission(self, request, view):

        if request.method in ("GET", "HEAD", "OPTIONS"):
            return CanViewBilling().has_permission(request, view)

        return can_manage_billing(request.user)
