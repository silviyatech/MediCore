
import uuid

from django.conf import settings
from django.core.validators import MinValueValidator
from django.db import models
from django.db.models import Q


# =========================================================
# ID GENERATORS
# =========================================================

def generate_purchase_number():
    return f"PUR-{uuid.uuid4().hex[:10].upper()}"


def generate_batch_number():
    return f"BAT-{uuid.uuid4().hex[:10].upper()}"


def generate_dispense_number():
    return f"DIS-{uuid.uuid4().hex[:10].upper()}"


# =========================================================
# 1. MEDICINE CATEGORY
# =========================================================

class MedicineCategory(models.Model):
    name = models.CharField(max_length=150, unique=True)
    description = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["name"]
        verbose_name_plural = "Medicine Categories"

    def __str__(self):
        return self.name


# =========================================================
# 2. MEDICINE
# =========================================================

class Medicine(models.Model):

    class DosageForm(models.TextChoices):
        TABLET = "TABLET", "Tablet"
        CAPSULE = "CAPSULE", "Capsule"
        SYRUP = "SYRUP", "Syrup"
        INJECTION = "INJECTION", "Injection"
        CREAM = "CREAM", "Cream"
        DROPS = "DROPS", "Drops"
        INHALER = "INHALER", "Inhaler"
        OTHER = "OTHER", "Other"

    category = models.ForeignKey(
        MedicineCategory,
        on_delete=models.PROTECT,
        related_name="medicines"
    )
    name = models.CharField(max_length=200)
    generic_name = models.CharField(max_length=200, blank=True)
    medicine_code = models.CharField(max_length=50, unique=True)
    manufacturer = models.CharField(max_length=200, blank=True)
    dosage_form = models.CharField(
        max_length=20,
        choices=DosageForm.choices,
        default=DosageForm.TABLET
    )
    strength = models.CharField(max_length=100, blank=True)
    unit = models.CharField(max_length=30, default="unit")
    description = models.TextField(blank=True)
    reorder_level = models.PositiveIntegerField(default=10)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["name"]
        indexes = [
            models.Index(fields=["medicine_code"]),
            models.Index(fields=["category", "is_active"]),
        ]

    def __str__(self):
        return f"{self.name} ({self.medicine_code})"


# =========================================================
# 3. SUPPLIER
# =========================================================

class Supplier(models.Model):
    name = models.CharField(max_length=200)
    contact_person = models.CharField(max_length=150, blank=True)
    email = models.EmailField(blank=True)
    phone = models.CharField(max_length=20)
    address = models.TextField(blank=True)
    tax_registration_number = models.CharField(
        max_length=100, blank=True
    )
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name


# =========================================================
# 4. PURCHASE ORDER
# =========================================================

class PurchaseOrder(models.Model):

    class Status(models.TextChoices):
        DRAFT = "DRAFT", "Draft"
        ORDERED = "ORDERED", "Ordered"
        PARTIALLY_RECEIVED = "PARTIALLY_RECEIVED", "Partially Received"
        RECEIVED = "RECEIVED", "Received"
        CANCELLED = "CANCELLED", "Cancelled"

    purchase_number = models.CharField(
        max_length=30,
        unique=True,
        default=generate_purchase_number
    )
    supplier = models.ForeignKey(
        Supplier,
        on_delete=models.PROTECT,
        related_name="purchase_orders"
    )
    status = models.CharField(
        max_length=25,
        choices=Status.choices,
        default=Status.DRAFT
    )
    order_date = models.DateField()
    expected_delivery_date = models.DateField(null=True, blank=True)
    notes = models.TextField(blank=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="created_purchase_orders"
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["supplier", "status"]),
            models.Index(fields=["order_date"]),
        ]

    def __str__(self):
        return self.purchase_number


# =========================================================
# 5. PURCHASE ORDER ITEM
# =========================================================

class PurchaseOrderItem(models.Model):
    purchase_order = models.ForeignKey(
        PurchaseOrder,
        on_delete=models.CASCADE,
        related_name="items"
    )
    medicine = models.ForeignKey(
        Medicine,
        on_delete=models.PROTECT,
        related_name="purchase_items"
    )
    quantity_ordered = models.PositiveIntegerField(
        validators=[MinValueValidator(1)]
    )
    quantity_received = models.PositiveIntegerField(default=0)
    unit_cost = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        validators=[MinValueValidator(0)]
    )

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["purchase_order", "medicine"],
                name="unique_medicine_per_purchase"
            ),
            models.CheckConstraint(
                condition=Q(quantity_received__lte=models.F("quantity_ordered")),
                name="received_qty_not_more_than_ordered"
            ),
        ]

    def __str__(self):
        return f"{self.medicine.name} - {self.purchase_order.purchase_number}"


# =========================================================
# 6. MEDICINE BATCH
# =========================================================

class MedicineBatch(models.Model):

    class Status(models.TextChoices):
        ACTIVE = "ACTIVE", "Active"
        EXPIRED = "EXPIRED", "Expired"
        QUARANTINED = "QUARANTINED", "Quarantined"
        DEPLETED = "DEPLETED", "Depleted"

    batch_number = models.CharField(
        max_length=30,
        unique=True,
        default=generate_batch_number
    )
    medicine = models.ForeignKey(
        Medicine,
        on_delete=models.PROTECT,
        related_name="batches"
    )
    purchase_order_item = models.ForeignKey(
        PurchaseOrderItem,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name="batches"
    )
    manufacturer_batch_number = models.CharField(max_length=100)
    manufacture_date = models.DateField(null=True, blank=True)
    expiry_date = models.DateField()
    quantity_received = models.PositiveIntegerField(
        validators=[MinValueValidator(1)]
    )
    quantity_available = models.PositiveIntegerField()
    purchase_price = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        validators=[MinValueValidator(0)]
    )
    selling_price = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        validators=[MinValueValidator(0)]
    )
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.ACTIVE
    )
    received_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["expiry_date"]
        indexes = [
            models.Index(fields=["medicine", "expiry_date"]),
            models.Index(fields=["status", "expiry_date"]),
        ]
        constraints = [
            models.CheckConstraint(
                condition=Q(
                    quantity_available__lte=models.F("quantity_received")
                ),
                name="batch_available_not_more_than_received"
            ),
            models.CheckConstraint(
                condition=Q(selling_price__gte=models.F("purchase_price")),
                name="batch_selling_price_not_below_purchase"
            ),
        ]

    def __str__(self):
        return f"{self.medicine.name} - {self.manufacturer_batch_number}"


# =========================================================
# 7. STOCK MOVEMENT
# =========================================================

class StockMovement(models.Model):

    class MovementType(models.TextChoices):
        PURCHASE = "PURCHASE", "Purchase"
        DISPENSE = "DISPENSE", "Dispense"
        RETURN = "RETURN", "Return"
        ADJUSTMENT = "ADJUSTMENT", "Adjustment"
        EXPIRED = "EXPIRED", "Expired"
        DAMAGED = "DAMAGED", "Damaged"

    medicine = models.ForeignKey(
        Medicine,
        on_delete=models.PROTECT,
        related_name="stock_movements"
    )
    batch = models.ForeignKey(
        MedicineBatch,
        on_delete=models.PROTECT,
        related_name="stock_movements"
    )
    movement_type = models.CharField(
        max_length=20,
        choices=MovementType.choices
    )
    quantity = models.IntegerField()
    previous_quantity = models.PositiveIntegerField()
    new_quantity = models.PositiveIntegerField()
    reference = models.CharField(max_length=100, blank=True)
    notes = models.TextField(blank=True)
    performed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="pharmacy_stock_movements"
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["medicine", "created_at"]),
            models.Index(fields=["movement_type", "created_at"]),
        ]
        constraints = [
            models.CheckConstraint(
                condition=~Q(quantity=0),
                name="stock_movement_quantity_nonzero"
            )
        ]

    def __str__(self):
        return f"{self.medicine.name} - {self.movement_type}"


# =========================================================
# 8. MEDICINE DISPENSE
# =========================================================

class MedicineDispense(models.Model):

    class Status(models.TextChoices):
        PENDING = "PENDING", "Pending"
        DISPENSED = "DISPENSED", "Dispensed"
        CANCELLED = "CANCELLED", "Cancelled"

    dispense_number = models.CharField(
        max_length=30,
        unique=True,
        default=generate_dispense_number
    )
    patient = models.ForeignKey(
        "patients.Patient",
        on_delete=models.PROTECT,
        related_name="medicine_dispenses"
    )
    prescription = models.ForeignKey(
        "medical_records.Prescription",
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name="dispenses"
    )
    dispensed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="medicine_dispenses"
    )
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING
    )
    notes = models.TextField(blank=True)
    dispensed_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return self.dispense_number


# =========================================================
# 9. MEDICINE DISPENSE ITEM
# =========================================================

class MedicineDispenseItem(models.Model):
    dispense = models.ForeignKey(
        MedicineDispense,
        on_delete=models.CASCADE,
        related_name="items"
    )
    medicine = models.ForeignKey(
        Medicine,
        on_delete=models.PROTECT,
        related_name="dispense_items"
    )
    batch = models.ForeignKey(
        MedicineBatch,
        on_delete=models.PROTECT,
        related_name="dispense_items"
    )
    quantity = models.PositiveIntegerField(
        validators=[MinValueValidator(1)]
    )
    unit_price = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        validators=[MinValueValidator(0)]
    )

    def __str__(self):
        return f"{self.medicine.name} x {self.quantity}"


# =========================================================
# 10. PHARMACY STOCK ALERT
# =========================================================

class PharmacyStockAlert(models.Model):

    class AlertType(models.TextChoices):
        LOW_STOCK = "LOW_STOCK", "Low Stock"
        OUT_OF_STOCK = "OUT_OF_STOCK", "Out of Stock"
        EXPIRING_SOON = "EXPIRING_SOON", "Expiring Soon"
        EXPIRED = "EXPIRED", "Expired"

    medicine = models.ForeignKey(
        Medicine,
        on_delete=models.CASCADE,
        related_name="stock_alerts"
    )
    batch = models.ForeignKey(
        MedicineBatch,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="stock_alerts"
    )
    alert_type = models.CharField(
        max_length=20,
        choices=AlertType.choices
    )
    message = models.CharField(max_length=255)
    is_resolved = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    resolved_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.medicine.name} - {self.alert_type}"
