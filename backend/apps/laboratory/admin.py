
from django.contrib import admin

from .models import (
    LabCategory,
    LabTest,
    LabOrder,
    LabOrderItem,
    LabSample,
    LabSampleHistory,
    LabResult,
    LabResultVerification,
)


@admin.register(LabCategory)
class LabCategoryAdmin(admin.ModelAdmin):
    list_display = ("name", "is_active", "created_at")
    search_fields = ("name",)
    list_filter = ("is_active",)


@admin.register(LabTest)
class LabTestAdmin(admin.ModelAdmin):
    list_display = (
        "name",
        "code",
        "category",
        "price",
        "sample_type",
        "is_active",
    )
    search_fields = ("name", "code")
    list_filter = ("category", "sample_type", "is_active")


class LabOrderItemInline(admin.TabularInline):
    model = LabOrderItem
    extra = 0


@admin.register(LabOrder)
class LabOrderAdmin(admin.ModelAdmin):
    list_display = (
        "order_number",
        "patient",
        "doctor",
        "status",
        "ordered_at",
    )
    search_fields = (
        "order_number",
        "patient__first_name",
        "patient__last_name",
    )
    list_filter = ("status", "ordered_at")
    inlines = [LabOrderItemInline]


@admin.register(LabOrderItem)
class LabOrderItemAdmin(admin.ModelAdmin):
    list_display = (
        "lab_order",
        "lab_test",
        "price_at_order",
        "status",
    )
    list_filter = ("status",)


@admin.register(LabSample)
class LabSampleAdmin(admin.ModelAdmin):
    list_display = (
        "sample_id",
        "order_item",
        "sample_type",
        "status",
        "collected_at",
    )
    search_fields = ("sample_id",)
    list_filter = ("status", "sample_type")


@admin.register(LabSampleHistory)
class LabSampleHistoryAdmin(admin.ModelAdmin):
    list_display = (
        "sample",
        "previous_status",
        "new_status",
        "changed_by",
        "changed_at",
    )
    list_filter = ("new_status",)


@admin.register(LabResult)
class LabResultAdmin(admin.ModelAdmin):
    list_display = (
        "sample",
        "result_value",
        "unit",
        "flag",
        "entered_by",
        "entered_at",
    )
    list_filter = ("flag",)


@admin.register(LabResultVerification)
class LabResultVerificationAdmin(admin.ModelAdmin):
    list_display = (
        "result",
        "status",
        "reviewed_by",
        "reviewed_at",
    )
    list_filter = ("status",)
