from django.contrib import admin

from .models import (
    Department,
    Staff,
    DoctorProfile,
    StaffSchedule,
    StaffLeave,
)


@admin.register(Department)
class DepartmentAdmin(admin.ModelAdmin):
    list_display = [
        "name",
        "code",
        "is_active",
        "created_at",
    ]
    list_filter = ["is_active"]
    search_fields = ["name", "code"]
    ordering = ["name"]


@admin.register(Staff)
class StaffAdmin(admin.ModelAdmin):
    list_display = [
        "employee_id",
        "first_name",
        "last_name",
        "department",
        "designation",
        "employment_type",
        "employment_status",
    ]

    list_filter = [
        "department",
        "employment_type",
        "employment_status",
    ]

    search_fields = [
        "employee_id",
        "first_name",
        "last_name",
        "email",
        "phone",
    ]

    readonly_fields = [
        "employee_id",
        "created_at",
        "updated_at",
    ]

    ordering = ["first_name"]


@admin.register(DoctorProfile)
class DoctorProfileAdmin(admin.ModelAdmin):
    list_display = [
        "staff",
        "specialization",
        "license_number",
        "experience_years",
        "consultation_fee",
        "is_available_for_appointments",
    ]

    list_filter = [
        "specialization",
        "is_available_for_appointments",
    ]

    search_fields = [
        "staff__first_name",
        "staff__last_name",
        "specialization",
        "license_number",
    ]


@admin.register(StaffSchedule)
class StaffScheduleAdmin(admin.ModelAdmin):
    list_display = [
        "staff",
        "weekday",
        "start_time",
        "end_time",
        "slot_duration_minutes",
        "is_available",
    ]

    list_filter = [
        "weekday",
        "is_available",
    ]

    search_fields = [
        "staff__first_name",
        "staff__last_name",
        "staff__employee_id",
    ]


@admin.register(StaffLeave)
class StaffLeaveAdmin(admin.ModelAdmin):
    list_display = [
        "staff",
        "leave_type",
        "start_date",
        "end_date",
        "status",
        "reviewed_by",
    ]

    list_filter = [
        "leave_type",
        "status",
    ]

    search_fields = [
        "staff__first_name",
        "staff__last_name",
        "staff__employee_id",
    ]

    readonly_fields = [
        "created_at",
        "updated_at",
    ]