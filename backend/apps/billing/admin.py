
from django.contrib import admin

from .models import (
    ServicePrice,
    Invoice,
    InvoiceItem,
    Payment,
    Refund,
    PaymentTransaction,
)


# =========================================================
# INVOICE ITEM INLINE
# =========================================================

class InvoiceItemInline(admin.TabularInline):
    model = InvoiceItem
    extra = 0
    readonly_fields = ("line_total",)


# =========================================================
# PAYMENT INLINE
# =========================================================

class PaymentInline(admin.TabularInline):
    model = Payment
    extra = 0
    readonly_fields = (
        "payment_number",
        "paid_at",
        "created_at",
    )


# =========================================================
# REFUND INLINE
# =========================================================

class RefundInline(admin.TabularInline):
    model = Refund
    extra = 0
    readonly_fields = (
        "refund_number",
        "created_at",
        "processed_at",
    )


# =========================================================
# SERVICE PRICE ADMIN
# =========================================================

@admin.register(ServicePrice)
class ServicePriceAdmin(admin.ModelAdmin):

    list_display = (
        "name",
        "code",
        "charge_type",
        "unit_price",
        "tax_rate",
        "is_active",
    )

    list_filter = (
        "charge_type",
        "is_active",
    )

    search_fields = (
        "name",
        "code",
    )

    list_editable = (
        "unit_price",
        "tax_rate",
        "is_active",
    )


# =========================================================
# INVOICE ADMIN
# =========================================================

@admin.register(Invoice)
class InvoiceAdmin(admin.ModelAdmin):

    list_display = (
        "invoice_number",
        "patient",
        "invoice_date",
        "due_date",
        "total_amount",
        "paid_amount",
        "balance_due",
        "status",
    )

    list_filter = (
        "status",
        "invoice_date",
    )

    search_fields = (
        "invoice_number",
        "patient__patient_number",
        "patient__user__email",
    )

    readonly_fields = (
        "invoice_number",
        "subtotal",
        "discount_amount",
        "tax_amount",
        "total_amount",
        "paid_amount",
        "balance_due",
        "created_at",
        "updated_at",
    )

    inlines = [
        InvoiceItemInline,
        PaymentInline,
    ]


# =========================================================
# INVOICE ITEM ADMIN
# =========================================================

@admin.register(InvoiceItem)
class InvoiceItemAdmin(admin.ModelAdmin):

    list_display = (
        "invoice",
        "description",
        "charge_type",
        "quantity",
        "unit_price",
        "discount_amount",
        "line_total",
    )

    list_filter = (
        "charge_type",
    )

    search_fields = (
        "description",
        "invoice__invoice_number",
    )

    readonly_fields = (
        "line_total",
        "created_at",
    )


# =========================================================
# PAYMENT ADMIN
# =========================================================

@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):

    list_display = (
        "payment_number",
        "invoice",
        "amount",
        "payment_method",
        "status",
        "paid_at",
    )

    list_filter = (
        "payment_method",
        "status",
        "created_at",
    )

    search_fields = (
        "payment_number",
        "invoice__invoice_number",
        "transaction_reference",
    )

    readonly_fields = (
        "payment_number",
        "created_at",
    )

    inlines = [
        RefundInline,
    ]


# =========================================================
# REFUND ADMIN
# =========================================================

@admin.register(Refund)
class RefundAdmin(admin.ModelAdmin):

    list_display = (
        "refund_number",
        "payment",
        "amount",
        "status",
        "requested_by",
        "processed_by",
        "created_at",
    )

    list_filter = (
        "status",
        "created_at",
    )

    search_fields = (
        "refund_number",
        "payment__payment_number",
        "reason",
    )

    readonly_fields = (
        "refund_number",
        "created_at",
    )


# =========================================================
# PAYMENT TRANSACTION ADMIN
# =========================================================

@admin.register(PaymentTransaction)
class PaymentTransactionAdmin(admin.ModelAdmin):

    list_display = (
        "payment",
        "transaction_type",
        "provider",
        "provider_reference",
        "amount",
        "created_at",
    )

    list_filter = (
        "transaction_type",
        "provider",
        "created_at",
    )

    search_fields = (
        "payment__payment_number",
        "provider_reference",
        "response_code",
    )

    readonly_fields = (
        "created_at",
    )
