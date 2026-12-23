
from datetime import date

from rest_framework import serializers

from .models import Patient, PatientAddress, EmergencyContact


class PatientAddressSerializer(serializers.ModelSerializer):

    class Meta:
        model = PatientAddress
        fields = "__all__"

        read_only_fields = [
            "id",
            "patient",
            "created_at",
        ]

    def validate_postal_code(self, value):
        value = value.strip()

        if not value:
            raise serializers.ValidationError(
                "Postal code is required."
            )

        return value


class EmergencyContactSerializer(serializers.ModelSerializer):

    class Meta:
        model = EmergencyContact
        fields = "__all__"

        read_only_fields = [
            "id",
            "patient",
            "created_at",
        ]

    def validate_phone(self, value):
        value = value.strip()

        if len(value) < 7:
            raise serializers.ValidationError(
                "Enter a valid emergency contact number."
            )

        return value


class PatientSerializer(serializers.ModelSerializer):

    addresses = PatientAddressSerializer(
        many=True,
        read_only=True
    )

    emergency_contacts = EmergencyContactSerializer(
        many=True,
        read_only=True
    )

    full_name = serializers.SerializerMethodField()

    class Meta:
        model = Patient

        fields = [
            "id",
            "patient_number",
            "user",
            "first_name",
            "last_name",
            "full_name",
            "date_of_birth",
            "gender",
            "blood_group",
            "phone",
            "email",
            "marital_status",
            "occupation",
            "is_active",
            "addresses",
            "emergency_contacts",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "patient_number",
            "user",
            "created_at",
            "updated_at",
        ]

    def get_full_name(self, obj):
        return f"{obj.first_name} {obj.last_name}".strip()

    def validate_date_of_birth(self, value):
        if value and value > date.today():
            raise serializers.ValidationError(
                "Date of birth cannot be in the future."
            )

        return value

    def validate_phone(self, value):
        value = value.strip()

        if len(value) < 7:
            raise serializers.ValidationError(
                "Enter a valid patient phone number."
            )

        return value
