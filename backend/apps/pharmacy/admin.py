
from django.contrib import admin

from .models import (
    MedicineCategory,
    Medicine,
    Supplier,
    PurchaseOrder,
    PurchaseOrderItem,
    MedicineBatch,
    StockMovement,
    MedicineDispense,
    MedicineDispenseItem,
    PharmacyStockAlert,
)


@admin.register(MedicineCategory)
class MedicineCategoryAdmin(admin.ModelAdmin):
    list_display = ("name", "is_active", "created_at")
    search_fields = ("name",)
    list_filter = ("is_active",)


@admin.register(Medicine)
class MedicineAdmin(admin.ModelAdmin):
    list_display = (
        "name", "medicine_code", "category",
        "dosage_form", "manufacturer", "is_active"
    )
    search_fields = ("name", "medicine_code", "generic_name")
    list_filter = ("category", "dosage_form", "is_active")


@admin.register(Supplier)
class SupplierAdmin(admin.ModelAdmin):
    list_display = ("name", "contact_person", "phone", "email", "is_active")
    search_fields = ("name", "phone", "email")
    list_filter = ("is_active",)


class PurchaseOrderItemInline(admin.TabularInline):
    model = PurchaseOrderItem
    extra = 0


@admin.register(PurchaseOrder)
class PurchaseOrderAdmin(admin.ModelAdmin):
    list_display = (
        "purchase_number", "supplier", "status",
        "order_date", "expected_delivery_date"
    )
    search_fields = ("purchase_number", "supplier__name")
    list_filter = ("status", "order_date")
    inlines = [PurchaseOrderItemInline]
    readonly_fields = ("purchase_number", "created_at", "updated_at")


@admin.register(PurchaseOrderItem)
class PurchaseOrderItemAdmin(admin.ModelAdmin):
    list_display = (
        "purchase_order", "medicine",
        "quantity_ordered", "quantity_received", "unit_cost"
    )
    search_fields = ("medicine__name", "purchase_order__purchase_number")


@admin.register(MedicineBatch)
class MedicineBatchAdmin(admin.ModelAdmin):
    list_display = (
        "batch_number", "medicine", "manufacturer_batch_number",
        "expiry_date", "quantity_available", "status"
    )
    search_fields = (
        "batch_number", "manufacturer_batch_number", "medicine__name"
    )
    list_filter = ("status", "expiry_date")


@admin.register(StockMovement)
class StockMovementAdmin(admin.ModelAdmin):
    list_display = (
        "medicine", "batch", "movement_type",
        "quantity", "performed_by", "created_at"
    )
    search_fields = ("medicine__name", "reference")
    list_filter = ("movement_type", "created_at")
    readonly_fields = ("created_at",)


class MedicineDispenseItemInline(admin.TabularInline):
    model = MedicineDispenseItem
    extra = 0


@admin.register(MedicineDispense)
class MedicineDispenseAdmin(admin.ModelAdmin):
    list_display = (
        "dispense_number", "patient", "status",
        "dispensed_by", "dispensed_at"
    )
    search_fields = ("dispense_number", "patient__first_name")
    list_filter = ("status", "dispensed_at")
    inlines = [MedicineDispenseItemInline]
    readonly_fields = ("dispense_number", "created_at")


@admin.register(MedicineDispenseItem)
class MedicineDispenseItemAdmin(admin.ModelAdmin):
    list_display = ("dispense", "medicine", "batch", "quantity", "unit_price")
    search_fields = ("medicine__name", "dispense__dispense_number")


@admin.register(PharmacyStockAlert)
class PharmacyStockAlertAdmin(admin.ModelAdmin):
    list_display = (
        "medicine", "batch", "alert_type",
        "is_resolved", "created_at"
    )
    list_filter = ("alert_type", "is_resolved")
    search_fields = ("medicine__name", "message")
