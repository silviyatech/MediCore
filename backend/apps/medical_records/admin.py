
from django.contrib import admin

from .models import (
    MedicalRecord,
    Diagnosis,
    Prescription,
    PrescriptionItem,
    MedicalRecordAttachment,
)


class DiagnosisInline(admin.TabularInline):
    model = Diagnosis
    extra = 0


class PrescriptionItemInline(admin.TabularInline):
    model = PrescriptionItem
    extra = 0


class MedicalRecordAttachmentInline(admin.TabularInline):
    model = MedicalRecordAttachment
    extra = 0


@admin.register(MedicalRecord)
class MedicalRecordAdmin(admin.ModelAdmin):
    list_display = (
        "record_number",
        "patient",
        "doctor",
        "appointment",
        "created_at",
    )
    list_filter = ("created_at",)
    search_fields = (
        "record_number",
        "patient__first_name",
        "patient__last_name",
        "doctor__staff__first_name",
        "doctor__staff__last_name",
    )
    readonly_fields = (
        "record_number",
        "created_at",
        "updated_at",
    )
    inlines = [
        DiagnosisInline,
        MedicalRecordAttachmentInline,
    ]


@admin.register(Diagnosis)
class DiagnosisAdmin(admin.ModelAdmin):
    list_display = (
        "diagnosis_name",
        "diagnosis_code",
        "diagnosis_type",
        "medical_record",
        "created_at",
    )
    list_filter = ("diagnosis_type", "created_at")
    search_fields = (
        "diagnosis_name",
        "diagnosis_code",
        "medical_record__record_number",
    )


@admin.register(Prescription)
class PrescriptionAdmin(admin.ModelAdmin):
    list_display = (
        "prescription_number",
        "medical_record",
        "prescribed_by",
        "status",
        "prescribed_at",
    )
    list_filter = ("status", "prescribed_at")
    search_fields = (
        "prescription_number",
        "medical_record__record_number",
    )
    readonly_fields = (
        "prescription_number",
        "prescribed_at",
        "updated_at",
    )
    inlines = [PrescriptionItemInline]


@admin.register(PrescriptionItem)
class PrescriptionItemAdmin(admin.ModelAdmin):
    list_display = (
        "medicine_name",
        "prescription",
        "dosage",
        "frequency",
        "duration",
        "quantity",
    )
    search_fields = (
        "medicine_name",
        "prescription__prescription_number",
    )


@admin.register(MedicalRecordAttachment)
class MedicalRecordAttachmentAdmin(admin.ModelAdmin):
    list_display = (
        "medical_record",
        "attachment_type",
        "uploaded_by",
        "uploaded_at",
    )
    list_filter = ("attachment_type", "uploaded_at")
    search_fields = ("medical_record__record_number",)
    readonly_fields = ("uploaded_at",)
