
from django.contrib import admin

from .models import (
    Appointment,
    AppointmentStatusHistory,
    QueueEntry,
)


class AppointmentStatusHistoryInline(admin.TabularInline):
    model = AppointmentStatusHistory
    extra = 0
    readonly_fields = ("previous_status", "new_status", "remarks", "changed_by", "changed_at")


@admin.register(Appointment)
class AppointmentAdmin(admin.ModelAdmin):
    list_display = (
        "appointment_number",
        "patient",
        "doctor",
        "appointment_date",
        "start_time",
        "end_time",
        "status",
    )

    list_filter = (
        "status",
        "appointment_type",
        "appointment_date",
    )

    search_fields = (
        "appointment_number",
        "patient__first_name",
        "patient__last_name",
        "doctor__staff__first_name",
        "doctor__staff__last_name",
    )

    readonly_fields = (
        "appointment_number",
        "created_at",
        "updated_at",
    )

    inlines = [AppointmentStatusHistoryInline]


@admin.register(AppointmentStatusHistory)
class AppointmentStatusHistoryAdmin(admin.ModelAdmin):
    list_display = (
        "appointment",
        "previous_status",
        "new_status",
        "changed_by",
        "changed_at",
    )

    list_filter = ("new_status", "changed_at")
    search_fields = ("appointment__appointment_number",)


@admin.register(QueueEntry)
class QueueEntryAdmin(admin.ModelAdmin):
    list_display = (
        "queue_number",
        "appointment",
        "doctor",
        "queue_date",
        "status",
    )

    list_filter = ("status", "queue_date")
    search_fields = ("appointment__appointment_number",)
    readonly_fields = (
        "checked_in_at",
        "called_at",
        "consultation_started_at",
        "consultation_completed_at",
    )
