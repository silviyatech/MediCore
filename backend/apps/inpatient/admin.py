from django.contrib import admin

from .models import (
    Ward,
    Room,
    Bed,
    InpatientAdmission,
    BedAllocation,
    BedTransfer,
    DischargeSummary,
    InpatientStatusHistory,
)


@admin.register(Ward)
class WardAdmin(admin.ModelAdmin):
    list_display = ("name", "code", "ward_type", "floor_number", "is_active")
    list_filter = ("ward_type", "is_active")
    search_fields = ("name", "code")


@admin.register(Room)
class RoomAdmin(admin.ModelAdmin):
    list_display = ("room_number", "ward", "room_type", "capacity", "is_active")
    list_filter = ("ward", "is_active")
    search_fields = ("room_number",)


@admin.register(Bed)
class BedAdmin(admin.ModelAdmin):
    list_display = (
        "bed_number", "room", "bed_type", "status",
        "daily_charge", "is_active"
    )
    list_filter = ("status", "is_active", "room__ward")
    search_fields = ("bed_number", "room__room_number")


class BedAllocationInline(admin.TabularInline):
    model = BedAllocation
    extra = 0
    readonly_fields = ("allocated_at",)


@admin.register(InpatientAdmission)
class InpatientAdmissionAdmin(admin.ModelAdmin):
    list_display = (
        "admission_number",
        "patient",
        "attending_doctor",
        "admission_type",
        "admission_status",
        "admission_date",
    )
    list_filter = ("admission_status", "admission_type", "admission_date")
    search_fields = (
        "admission_number",
        "patient__patient_number",
        "patient__first_name",
        "patient__last_name",
    )
    inlines = [BedAllocationInline]
    readonly_fields = ("admission_number", "created_at", "updated_at")


@admin.register(BedAllocation)
class BedAllocationAdmin(admin.ModelAdmin):
    list_display = (
        "admission", "bed", "allocation_status",
        "allocated_at", "released_at"
    )
    list_filter = ("allocation_status",)
    search_fields = ("admission__admission_number", "bed__bed_number")
    readonly_fields = ("allocated_at",)


@admin.register(BedTransfer)
class BedTransferAdmin(admin.ModelAdmin):
    list_display = (
        "transfer_number",
        "admission",
        "from_bed",
        "to_bed",
        "transfer_status",
        "requested_at",
    )
    list_filter = ("transfer_status",)
    search_fields = ("transfer_number", "admission__admission_number")
    readonly_fields = ("transfer_number", "requested_at")


@admin.register(DischargeSummary)
class DischargeSummaryAdmin(admin.ModelAdmin):
    list_display = ("admission", "discharge_type", "discharged_by", "created_at")
    list_filter = ("discharge_type",)
    search_fields = ("admission__admission_number",)
    readonly_fields = ("created_at", "updated_at")


@admin.register(InpatientStatusHistory)
class InpatientStatusHistoryAdmin(admin.ModelAdmin):
    list_display = (
        "admission", "previous_status", "new_status",
        "changed_by", "changed_at"
    )
    list_filter = ("new_status", "changed_at")
    search_fields = ("admission__admission_number",)
    readonly_fields = ("changed_at",)