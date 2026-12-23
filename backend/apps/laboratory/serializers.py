
from django.utils import timezone
from rest_framework import serializers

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


# =========================================================
# 1. LAB CATEGORY SERIALIZER
# =========================================================

class LabCategorySerializer(serializers.ModelSerializer):

    class Meta:
        model = LabCategory
        fields = "__all__"
        read_only_fields = ("id", "created_at", "updated_at")

    def validate_name(self, value):
        value = value.strip()

        if not value:
            raise serializers.ValidationError(
                "Category name cannot be empty."
            )

        return value


# =========================================================
# 2. LAB TEST SERIALIZER
# =========================================================

class LabTestSerializer(serializers.ModelSerializer):

    category_name = serializers.CharField(
        source="category.name",
        read_only=True
    )

    class Meta:
        model = LabTest
        fields = "__all__"
        read_only_fields = ("id", "created_at", "updated_at")

    def validate(self, attrs):
        category = attrs.get(
            "category",
            getattr(self.instance, "category", None)
        )

        if category and not category.is_active:
            raise serializers.ValidationError({
                "category": "Cannot assign a test to an inactive category."
            })

        price = attrs.get(
            "price",
            getattr(self.instance, "price", None)
        )

        if price is not None and price < 0:
            raise serializers.ValidationError({
                "price": "Test price cannot be negative."
            })

        return attrs

    def validate_name(self, value):
        value = value.strip()

        if not value:
            raise serializers.ValidationError(
                "Test name cannot be empty."
            )

        return value

    def validate_code(self, value):
        value = value.strip().upper()

        if not value:
            raise serializers.ValidationError(
                "Test code cannot be empty."
            )

        return value


# =========================================================
# 3. LAB ORDER ITEM SERIALIZER
# =========================================================

class LabOrderItemSerializer(serializers.ModelSerializer):

    test_name = serializers.CharField(
        source="lab_test.name",
        read_only=True
    )

    test_code = serializers.CharField(
        source="lab_test.code",
        read_only=True
    )

    class Meta:
        model = LabOrderItem
        fields = "__all__"
        read_only_fields = (
            "id",
            "lab_order",
            "price_at_order",
            "created_at",
            "updated_at",
        )

    def validate_lab_test(self, value):
        if not value.is_active:
            raise serializers.ValidationError(
                "This laboratory test is inactive."
            )

        if not value.category.is_active:
            raise serializers.ValidationError(
                "The test category is inactive."
            )

        return value


# =========================================================
# 4. LAB ORDER SERIALIZER
# =========================================================

class LabOrderSerializer(serializers.ModelSerializer):

    patient_name = serializers.CharField(
        source="patient.__str__",
        read_only=True
    )

    doctor_name = serializers.CharField(
        source="doctor.__str__",
        read_only=True
    )

    items = LabOrderItemSerializer(
        many=True,
        read_only=True
    )

    class Meta:
        model = LabOrder
        fields = "__all__"
        read_only_fields = (
            "id",
            "order_number",
            "ordered_by",
            "status",
            "created_at",
            "updated_at",
        )

    def validate(self, attrs):
        patient = attrs.get(
            "patient",
            getattr(self.instance, "patient", None)
        )

        doctor = attrs.get(
            "doctor",
            getattr(self.instance, "doctor", None)
        )

        medical_record = attrs.get(
            "medical_record",
            getattr(self.instance, "medical_record", None)
        )

        if patient and not patient.is_active:
            raise serializers.ValidationError({
                "patient": "Cannot create an order for an inactive patient."
            })

        if doctor and doctor.staff.employment_status != "ACTIVE":
            raise serializers.ValidationError({
        "doctor": "Valid active doctor is required."
    })

        if medical_record and patient:
            if medical_record.patient_id != patient.id:
                raise serializers.ValidationError({
                    "medical_record": (
                        "Medical record must belong to the selected patient."
                    )
                })

        return attrs


# =========================================================
# 5. LAB SAMPLE SERIALIZER
# =========================================================

class LabSampleSerializer(serializers.ModelSerializer):

    order_number = serializers.CharField(
        source="order_item.lab_order.order_number",
        read_only=True
    )

    patient_name = serializers.CharField(
        source="order_item.lab_order.patient.__str__",
        read_only=True
    )

    test_name = serializers.CharField(
        source="order_item.lab_test.name",
        read_only=True
    )

    collected_by_name = serializers.CharField(
        source="collected_by.get_full_name",
        read_only=True
    )

    class Meta:
        model = LabSample
        fields = "__all__"
        read_only_fields = (
            "id",
            "sample_id",
            "collected_by",
            "collected_at",
            "received_at",
            "created_at",
            "updated_at",
        )

    def validate(self, attrs):
        order_item = attrs.get(
            "order_item",
            getattr(self.instance, "order_item", None)
        )

        if order_item:
            if order_item.status in (
                LabOrderItem.Status.COMPLETED,
                LabOrderItem.Status.CANCELLED,
            ):
                raise serializers.ValidationError({
                    "order_item": (
                        "Cannot collect a sample for a completed or "
                        "cancelled test."
                    )
                })

        return attrs

    def validate_rejection_reason(self, value):
        status = self.initial_data.get(
            "status",
            getattr(self.instance, "status", None)
        )

        if status == LabSample.Status.REJECTED and not value.strip():
            raise serializers.ValidationError(
                "A rejection reason is required."
            )

        return value


# =========================================================
# 6. LAB SAMPLE HISTORY SERIALIZER
# =========================================================

class LabSampleHistorySerializer(serializers.ModelSerializer):

    changed_by_name = serializers.CharField(
        source="changed_by.get_full_name",
        read_only=True
    )

    class Meta:
        model = LabSampleHistory
        fields = "__all__"
        read_only_fields = (
            "id",
            "sample",
            "previous_status",
            "new_status",
            "changed_by",
            "changed_at",
        )


# =========================================================
# 7. LAB RESULT SERIALIZER
# =========================================================

class LabResultSerializer(serializers.ModelSerializer):

    sample_id = serializers.CharField(
        source="sample.sample_id",
        read_only=True
    )

    test_name = serializers.CharField(
        source="sample.order_item.lab_test.name",
        read_only=True
    )

    patient_name = serializers.CharField(
        source="sample.order_item.lab_order.patient.__str__",
        read_only=True
    )

    entered_by_name = serializers.CharField(
        source="entered_by.get_full_name",
        read_only=True
    )

    class Meta:
        model = LabResult
        fields = "__all__"
        read_only_fields = (
            "id",
            "entered_by",
            "entered_at",
            "updated_at",
        )

    def validate(self, attrs):
        sample = attrs.get(
            "sample",
            getattr(self.instance, "sample", None)
        )

        if sample and sample.status in (
            LabSample.Status.PENDING,
            LabSample.Status.COLLECTED,
            LabSample.Status.REJECTED,
        ):
            raise serializers.ValidationError({
                "sample": (
                    "A result cannot be entered until the sample "
                    "has been received or processed."
                )
            })

        if self.instance:
            if self.instance.verifications.filter(
                status=LabResultVerification.Status.VERIFIED
            ).exists():
                raise serializers.ValidationError(
                    "A verified result cannot be modified."
                )

        return attrs


# =========================================================
# 8. LAB RESULT VERIFICATION SERIALIZER
# =========================================================

class LabResultVerificationSerializer(serializers.ModelSerializer):

    reviewed_by_name = serializers.CharField(
        source="reviewed_by.get_full_name",
        read_only=True
    )

    class Meta:
        model = LabResultVerification
        fields = "__all__"
        read_only_fields = (
            "id",
            "reviewed_by",
            "reviewed_at",
            "created_at",
        )

    def validate(self, attrs):
        status = attrs.get(
            "status",
            LabResultVerification.Status.PENDING
        )

        review_notes = attrs.get(
            "review_notes",
            getattr(self.instance, "review_notes", "")
        )

        if status == LabResultVerification.Status.REJECTED:
            if not review_notes.strip():
                raise serializers.ValidationError({
                    "review_notes": (
                        "Review notes are required when rejecting a result."
                    )
                })

        return attrs
