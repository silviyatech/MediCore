
from datetime import date

from rest_framework import serializers

from .models import (
    MedicalRecord,
    Diagnosis,
    Prescription,
    PrescriptionItem,
    MedicalRecordAttachment,
)


class DiagnosisSerializer(serializers.ModelSerializer):
    class Meta:
        model = Diagnosis
        fields = "__all__"
        read_only_fields = ["id", "medical_record", "created_at"]

    def validate_diagnosis_name(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError(
                "Diagnosis name is required."
            )
        return value

    def validate_diagnosis_code(self, value):
        return value.strip().upper()


class PrescriptionItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = PrescriptionItem
        fields = "__all__"
        read_only_fields = ["id", "prescription", "created_at"]

    def validate_medicine_name(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError(
                "Medicine name is required."
            )
        return value

    def validate_quantity(self, value):
        if value <= 0:
            raise serializers.ValidationError(
                "Quantity must be greater than zero."
            )
        return value

    def validate(self, attrs):
        for field in ["dosage", "frequency", "duration"]:
            value = attrs.get(field)
            if value is not None and not value.strip():
                raise serializers.ValidationError({
                    field: "This field cannot be empty."
                })
        return attrs


class PrescriptionSerializer(serializers.ModelSerializer):
    items = PrescriptionItemSerializer(many=True, read_only=True)
    medical_record_number = serializers.CharField(
        source="medical_record.record_number",
        read_only=True
    )
    doctor_name = serializers.SerializerMethodField()

    class Meta:
        model = Prescription
        fields = [
            "id",
            "prescription_number",
            "medical_record",
            "medical_record_number",
            "prescribed_by",
            "doctor_name",
            "instructions",
            "status",
            "prescribed_at",
            "updated_at",
            "items",
        ]
        read_only_fields = [
            "id",
            "prescription_number",
            "medical_record",
            "prescribed_by",
            "prescribed_at",
            "updated_at",
        ]

    def get_doctor_name(self, obj):
        staff = obj.prescribed_by.staff
        return f"{staff.first_name} {staff.last_name}".strip()


class MedicalRecordAttachmentSerializer(serializers.ModelSerializer):
    uploaded_by_email = serializers.EmailField(
        source="uploaded_by.email",
        read_only=True
    )

    class Meta:
        model = MedicalRecordAttachment
        fields = [
            "id",
            "medical_record",
            "file",
            "attachment_type",
            "description",
            "uploaded_by",
            "uploaded_by_email",
            "uploaded_at",
        ]
        read_only_fields = [
            "id",
            "medical_record",
            "uploaded_by",
            "uploaded_at",
        ]


class MedicalRecordSerializer(serializers.ModelSerializer):
    patient_name = serializers.SerializerMethodField()
    doctor_name = serializers.SerializerMethodField()

    diagnoses = DiagnosisSerializer(many=True, read_only=True)
    prescriptions = PrescriptionSerializer(many=True, read_only=True)
    attachments = MedicalRecordAttachmentSerializer(
        many=True,
        read_only=True
    )

    class Meta:
        model = MedicalRecord
        fields = [
            "id",
            "record_number",
            "patient",
            "patient_name",
            "doctor",
            "doctor_name",
            "appointment",
            "chief_complaint",
            "symptoms",
            "medical_history",
            "clinical_examination",
            "vital_signs",
            "doctor_notes",
            "follow_up_date",
            "created_by",
            "created_at",
            "updated_at",
            "diagnoses",
            "prescriptions",
            "attachments",
        ]
        read_only_fields = [
            "id",
            "record_number",
            "created_by",
            "created_at",
            "updated_at",
        ]

    def get_patient_name(self, obj):
        return f"{obj.patient.first_name} {obj.patient.last_name}".strip()

    def get_doctor_name(self, obj):
        staff = obj.doctor.staff
        return f"{staff.first_name} {staff.last_name}".strip()

    def validate_patient(self, value):
        if not value.is_active:
            raise serializers.ValidationError(
                "Medical records cannot be created for inactive patients."
            )
        return value

    def validate_follow_up_date(self, value):
        if value and value < date.today():
            raise serializers.ValidationError(
                "Follow-up date cannot be in the past."
            )
        return value

    def validate_vital_signs(self, value):
        if not isinstance(value, dict):
            raise serializers.ValidationError(
                "Vital signs must be provided as a JSON object."
            )

        allowed_fields = {
            "temperature",
            "blood_pressure",
            "heart_rate",
            "respiratory_rate",
            "oxygen_saturation",
            "weight",
            "height",
            "bmi",
        }

        unknown_fields = set(value.keys()) - allowed_fields

        if unknown_fields:
            raise serializers.ValidationError(
                f"Unsupported vital sign fields: {', '.join(sorted(unknown_fields))}"
            )

        for key, measurement in value.items():
            if not isinstance(measurement, (int, float, str)):
                raise serializers.ValidationError({
                    key: "Vital sign values must be numbers or strings."
                })

            if isinstance(measurement, (int, float)) and measurement < 0:
                raise serializers.ValidationError({
                    key: "Vital sign values cannot be negative."
                })

        return value

    def validate(self, attrs):
        patient = attrs.get(
            "patient",
            self.instance.patient if self.instance else None
        )

        doctor = attrs.get(
            "doctor",
            self.instance.doctor if self.instance else None
        )

        appointment = attrs.get(
            "appointment",
            self.instance.appointment if self.instance else None
        )

        if appointment:
            if patient and appointment.patient_id != patient.id:
                raise serializers.ValidationError({
                    "appointment": "The appointment belongs to a different patient."
                })

            if doctor and appointment.doctor_id != doctor.id:
                raise serializers.ValidationError({
                    "appointment": "The appointment belongs to a different doctor."
                })

        return attrs
