
from django.utils import timezone
from rest_framework import serializers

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


# =========================================================
# 1. MEDICINE CATEGORY
# =========================================================

class MedicineCategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = MedicineCategory
        fields = "__all__"
        read_only_fields = ("id", "created_at", "updated_at")

    def validate_name(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError("Category name is required.")
        return value


# =========================================================
# 2. MEDICINE
# =========================================================

class MedicineSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(
        source="category.name", read_only=True
    )

    class Meta:
        model = Medicine
        fields = "__all__"
        read_only_fields = ("id", "created_at", "updated_at")

    def validate_medicine_code(self, value):
        return value.strip().upper()

    def validate_name(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError("Medicine name is required.")
        return value

    def validate(self, attrs):
        category = attrs.get(
            "category",
            getattr(self.instance, "category", None)
        )

        if category and not category.is_active:
            raise serializers.ValidationError({
                "category": "Cannot use an inactive category."
            })

        return attrs


# =========================================================
# 3. SUPPLIER
# =========================================================

class SupplierSerializer(serializers.ModelSerializer):
    class Meta:
        model = Supplier
        fields = "__all__"
        read_only_fields = ("id", "created_at", "updated_at")

    def validate_name(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError("Supplier name is required.")
        return value

    def validate_phone(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError("Supplier phone is required.")
        return value


# =========================================================
# 4. PURCHASE ORDER ITEM
# =========================================================

class PurchaseOrderItemSerializer(serializers.ModelSerializer):
    medicine_name = serializers.CharField(
        source="medicine.name", read_only=True
    )

    class Meta:
        model = PurchaseOrderItem
        fields = "__all__"
        read_only_fields = ("id", "purchase_order")

    def validate(self, attrs):
        quantity_ordered = attrs.get(
            "quantity_ordered",
            getattr(self.instance, "quantity_ordered", 0)
        )
        quantity_received = attrs.get(
            "quantity_received",
            getattr(self.instance, "quantity_received", 0)
        )

        if quantity_ordered < 1:
            raise serializers.ValidationError({
                "quantity_ordered": "Quantity must be at least 1."
            })

        if quantity_received > quantity_ordered:
            raise serializers.ValidationError({
                "quantity_received": "Received quantity cannot exceed ordered quantity."
            })

        medicine = attrs.get(
            "medicine",
            getattr(self.instance, "medicine", None)
        )

        if medicine and not medicine.is_active:
            raise serializers.ValidationError({
                "medicine": "Cannot purchase an inactive medicine."
            })

        return attrs


# =========================================================
# 5. PURCHASE ORDER
# =========================================================

class PurchaseOrderSerializer(serializers.ModelSerializer):
    supplier_name = serializers.CharField(
        source="supplier.name", read_only=True
    )
    items = PurchaseOrderItemSerializer(many=True, read_only=True)

    class Meta:
        model = PurchaseOrder
        fields = "__all__"
        read_only_fields = (
            "id", "purchase_number", "created_by",
            "created_at", "updated_at"
        )

    def validate(self, attrs):
        order_date = attrs.get(
            "order_date",
            getattr(self.instance, "order_date", None)
        )
        expected_date = attrs.get(
            "expected_delivery_date",
            getattr(self.instance, "expected_delivery_date", None)
        )

        if expected_date and order_date and expected_date < order_date:
            raise serializers.ValidationError({
                "expected_delivery_date":
                    "Expected delivery date cannot be before order date."
            })

        supplier = attrs.get(
            "supplier",
            getattr(self.instance, "supplier", None)
        )

        if supplier and not supplier.is_active:
            raise serializers.ValidationError({
                "supplier": "Cannot create an order for an inactive supplier."
            })

        return attrs


# =========================================================
# 6. MEDICINE BATCH
# =========================================================

class MedicineBatchSerializer(serializers.ModelSerializer):
    medicine_name = serializers.CharField(
        source="medicine.name", read_only=True
    )

    class Meta:
        model = MedicineBatch
        fields = "__all__"
        read_only_fields = ("id", "batch_number", "received_at")

    def validate(self, attrs):
        expiry_date = attrs.get(
            "expiry_date",
            getattr(self.instance, "expiry_date", None)
        )
        manufacture_date = attrs.get(
            "manufacture_date",
            getattr(self.instance, "manufacture_date", None)
        )
        received = attrs.get(
            "quantity_received",
            getattr(self.instance, "quantity_received", 0)
        )
        available = attrs.get(
            "quantity_available",
            getattr(self.instance, "quantity_available", 0)
        )

        if expiry_date and expiry_date <= timezone.localdate():
            raise serializers.ValidationError({
                "expiry_date": "Batch expiry date must be in the future."
            })

        if manufacture_date and expiry_date and manufacture_date >= expiry_date:
            raise serializers.ValidationError({
                "manufacture_date":
                    "Manufacture date must be before expiry date."
            })

        if available > received:
            raise serializers.ValidationError({
                "quantity_available":
                    "Available quantity cannot exceed received quantity."
            })

        purchase_item = attrs.get(
            "purchase_order_item",
            getattr(self.instance, "purchase_order_item", None)
        )
        medicine = attrs.get(
            "medicine",
            getattr(self.instance, "medicine", None)
        )

        if purchase_item and medicine and purchase_item.medicine_id != medicine.id:
            raise serializers.ValidationError({
                "purchase_order_item":
                    "Purchase item must belong to the selected medicine."
            })

        return attrs


# =========================================================
# 7. STOCK MOVEMENT
# =========================================================

class StockMovementSerializer(serializers.ModelSerializer):
    medicine_name = serializers.CharField(
        source="medicine.name", read_only=True
    )
    batch_number = serializers.CharField(
        source="batch.batch_number", read_only=True
    )
    performed_by_email = serializers.EmailField(
        source="performed_by.email", read_only=True
    )

    class Meta:
        model = StockMovement
        fields = "__all__"
        read_only_fields = (
            "id", "medicine", "batch", "movement_type",
            "quantity", "previous_quantity", "new_quantity",
            "reference", "notes", "performed_by", "created_at"
        )


# =========================================================
# 8. MEDICINE DISPENSE ITEM
# =========================================================

class MedicineDispenseItemSerializer(serializers.ModelSerializer):
    medicine_name = serializers.CharField(
        source="medicine.name", read_only=True
    )
    batch_number = serializers.CharField(
        source="batch.batch_number", read_only=True
    )

    class Meta:
        model = MedicineDispenseItem
        fields = "__all__"
        read_only_fields = ("id", "dispense")

    def validate(self, attrs):
        medicine = attrs.get(
            "medicine",
            getattr(self.instance, "medicine", None)
        )
        batch = attrs.get(
            "batch",
            getattr(self.instance, "batch", None)
        )
        quantity = attrs.get(
            "quantity",
            getattr(self.instance, "quantity", 0)
        )

        if quantity < 1:
            raise serializers.ValidationError({
                "quantity": "Dispense quantity must be at least 1."
            })

        if medicine and batch and medicine.id != batch.medicine_id:
            raise serializers.ValidationError({
                "batch": "Selected batch does not belong to this medicine."
            })

        if batch and batch.status != MedicineBatch.Status.ACTIVE:
            raise serializers.ValidationError({
                "batch": "This batch is not available for dispensing."
            })

        if batch and batch.expiry_date <= timezone.localdate():
            raise serializers.ValidationError({
                "batch": "Expired batches cannot be dispensed."
            })

        if batch and quantity > batch.quantity_available:
            raise serializers.ValidationError({
                "quantity": "Insufficient batch stock."
            })

        return attrs


# =========================================================
# 9. MEDICINE DISPENSE
# =========================================================

class MedicineDispenseSerializer(serializers.ModelSerializer):
    patient_name = serializers.SerializerMethodField()
    items = MedicineDispenseItemSerializer(many=True, read_only=True)

    class Meta:
        model = MedicineDispense
        fields = "__all__"
        read_only_fields = (
            "id", "dispense_number", "dispensed_by",
            "dispensed_at", "created_at"
        )

    def get_patient_name(self, obj):
        return f"{obj.patient.first_name} {obj.patient.last_name}".strip()

    def validate(self, attrs):
        patient = attrs.get(
            "patient",
            getattr(self.instance, "patient", None)
        )

        if patient and not patient.is_active:
            raise serializers.ValidationError({
                "patient": "Cannot dispense medicine to an inactive patient."
            })

        prescription = attrs.get(
            "prescription",
            getattr(self.instance, "prescription", None)
        )

        if prescription and patient and prescription.medical_record.patient_id != patient.id:
            raise serializers.ValidationError({
                "prescription": "Prescription does not belong to this patient."
            })

        return attrs


# =========================================================
# 10. PHARMACY STOCK ALERT
# =========================================================

class PharmacyStockAlertSerializer(serializers.ModelSerializer):
    medicine_name = serializers.CharField(
        source="medicine.name", read_only=True
    )
    batch_number = serializers.CharField(
        source="batch.batch_number", read_only=True
    )

    class Meta:
        model = PharmacyStockAlert
        fields = "__all__"
        read_only_fields = (
            "id", "medicine", "batch", "alert_type",
            "message", "created_at"
        )
