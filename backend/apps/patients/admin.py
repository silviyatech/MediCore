
from django.contrib import admin
from .models import Patient, PatientAddress, EmergencyContact


class PatientAddressInline(admin.TabularInline):
    model = PatientAddress
    extra = 0


class EmergencyContactInline(admin.TabularInline):
    model = EmergencyContact
    extra = 0


@admin.register(Patient)
class PatientAdmin(admin.ModelAdmin):
    list_display = (
        "patient_number",
        "first_name",
        "last_name",
        "gender",
        "blood_group",
        "phone",
        "is_active",
        "created_at",
    )

    list_filter = (
        "gender",
        "blood_group",
        "marital_status",
        "is_active",
    )

    search_fields = (
        "patient_number",
        "first_name",
        "last_name",
        "phone",
        "email",
    )

    readonly_fields = (
        "patient_number",
        "created_at",
        "updated_at",
    )

    inlines = [PatientAddressInline, EmergencyContactInline]


@admin.register(PatientAddress)
class PatientAddressAdmin(admin.ModelAdmin):
    list_display = (
        "patient",
        "address_type",
        "city",
        "state",
        "postal_code",
        "is_primary",
    )

    list_filter = ("address_type", "state", "country")
    search_fields = ("patient__patient_number", "city", "postal_code")


@admin.register(EmergencyContact)
class EmergencyContactAdmin(admin.ModelAdmin):
    list_display = (
        "patient",
        "name",
        "relationship",
        "phone",
        "is_primary",
    )

    search_fields = (
        "patient__patient_number",
        "name",
        "phone",
    )
