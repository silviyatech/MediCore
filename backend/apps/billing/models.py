
import uuid
from decimal import Decimal

from django.conf import settings
from django.core.validators import MinValueValidator, MaxValueValidator
from django.db import models
from django.db.models import Q


# =========================================================
# ID GENERATION FUNCTIONS
# =========================================================

def generate_invoice_number():
    return f"INV-{uuid.uuid4().hex[:10].upper()}"


def generate_payment_number():
    return f"PAY-{uuid.uuid4().hex[:10].upper()}"


def generate_refund_number():
    return f"REF-{uuid.uuid4().hex[:10].upper()}"


# =========================================================
# 1. SERVICE PRICE
# =========================================================

class ServicePrice(models.Model):

    class ChargeType(models.TextChoices):
        CONSULTATION = "CONSULTATION", "Consultation"
        LABORATORY = "LABORATORY", "Laboratory"
        PHARMACY = "PHARMACY", "Pharmacy"
        PROCEDURE = "PROCEDURE", "Procedure"
        BED = "BED", "Bed Charges"
        OTHER = "OTHER", "Other"

    name = models.CharField(max_length=200)
    code = models.CharField(max_length=50, unique=True)
    charge_type = models.CharField(
        max_length=20,
        choices=ChargeType.choices
    )
    description = models.TextField(blank=True)

    unit_price = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        validators=[MinValueValidator(Decimal("0.00"))]
    )

    tax_rate = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        default=Decimal("0.00"),
        validators=[
            MinValueValidator(Decimal("0.00")),
            MaxValueValidator(Decimal("100.00"))
        ]
    )

    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["charge_type", "name"]
        indexes = [
            models.Index(fields=["charge_type", "is_active"]),
        ]

    def __str__(self):
        return f"{self.name} - {self.unit_price}"


# =========================================================
# 2. INVOICE
# =========================================================

class Invoice(models.Model):

    class Status(models.TextChoices):
        DRAFT = "DRAFT", "Draft"
        ISSUED = "ISSUED", "Issued"
        PARTIALLY_PAID = "PARTIALLY_PAID", "Partially Paid"
        PAID = "PAID", "Paid"
        CANCELLED = "CANCELLED", "Cancelled"
        REFUNDED = "REFUNDED", "Refunded"

    invoice_number = models.CharField(
        max_length=30,
        unique=True,
        default=generate_invoice_number,
        editable=False
    )

    patient = models.ForeignKey(
        "patients.Patient",
        on_delete=models.PROTECT,
        related_name="invoices"
    )

    appointment = models.ForeignKey(
        "appointments.Appointment",
        on_delete=models.PROTECT,
        related_name="invoices",
        null=True,
        blank=True
    )

    issued_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="issued_invoices"
    )

    invoice_date = models.DateField()
    due_date = models.DateField()

    subtotal = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=Decimal("0.00")
    )

    discount_amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=Decimal("0.00")
    )

    tax_amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=Decimal("0.00")
    )

    total_amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=Decimal("0.00")
    )

    paid_amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=Decimal("0.00")
    )

    balance_due = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=Decimal("0.00")
    )

    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.DRAFT
    )

    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.CheckConstraint(
                condition=Q(due_date__gte=models.F("invoice_date")),
                name="billing_due_date_valid"
            ),
            models.CheckConstraint(
                condition=Q(subtotal__gte=0),
                name="billing_invoice_subtotal_nonnegative"
            ),
            models.CheckConstraint(
                condition=Q(discount_amount__gte=0),
                name="billing_invoice_discount_nonnegative"
            ),
            models.CheckConstraint(
                condition=Q(tax_amount__gte=0),
                name="billing_invoice_tax_nonnegative"
            ),
            models.CheckConstraint(
                condition=Q(total_amount__gte=0),
                name="billing_invoice_total_nonnegative"
            ),
            models.CheckConstraint(
                condition=Q(paid_amount__gte=0),
                name="billing_invoice_paid_nonnegative"
            ),
            models.CheckConstraint(
                condition=Q(balance_due__gte=0),
                name="billing_invoice_balance_nonnegative"
            ),
        ]
        indexes = [
            models.Index(fields=["patient", "status"]),
            models.Index(fields=["invoice_date", "status"]),
        ]

    def __str__(self):
        return self.invoice_number


# =========================================================
# 3. INVOICE ITEM
# =========================================================

class InvoiceItem(models.Model):

    class ChargeType(models.TextChoices):
        CONSULTATION = "CONSULTATION", "Consultation"
        LABORATORY = "LABORATORY", "Laboratory"
        PHARMACY = "PHARMACY", "Pharmacy"
        PROCEDURE = "PROCEDURE", "Procedure"
        BED = "BED", "Bed Charges"
        OTHER = "OTHER", "Other"

    invoice = models.ForeignKey(
        Invoice,
        on_delete=models.CASCADE,
        related_name="items"
    )

    service_price = models.ForeignKey(
        ServicePrice,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="invoice_items"
    )

    charge_type = models.CharField(
        max_length=20,
        choices=ChargeType.choices
    )

    description = models.CharField(max_length=255)

    quantity = models.PositiveIntegerField(
        default=1,
        validators=[MinValueValidator(1)]
    )

    unit_price = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        validators=[MinValueValidator(Decimal("0.00"))]
    )

    discount_amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=Decimal("0.00"),
        validators=[MinValueValidator(Decimal("0.00"))]
    )

    tax_rate = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        default=Decimal("0.00"),
        validators=[
            MinValueValidator(Decimal("0.00")),
            MaxValueValidator(Decimal("100.00"))
        ]
    )

    line_total = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=Decimal("0.00")
    )

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["id"]
        constraints = [
            models.CheckConstraint(
                condition=Q(quantity__gte=1),
                name="billing_item_quantity_positive"
            ),
            models.CheckConstraint(
                condition=Q(unit_price__gte=0),
                name="billing_item_price_nonnegative"
            ),
            models.CheckConstraint(
                condition=Q(discount_amount__gte=0),
                name="billing_item_discount_nonnegative"
            ),
        ]

    def calculate_line_total(self):
        gross = self.quantity * self.unit_price

        if self.discount_amount > gross:
            raise ValueError("Discount cannot exceed the gross amount.")

        taxable_amount = gross - self.discount_amount
        tax = taxable_amount * self.tax_rate / Decimal("100")

        return (taxable_amount + tax).quantize(Decimal("0.01"))

    def save(self, *args, **kwargs):
        self.line_total = self.calculate_line_total()
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.description} - {self.invoice.invoice_number}"


# =========================================================
# 4. PAYMENT
# =========================================================

class Payment(models.Model):

    class PaymentMethod(models.TextChoices):
        CASH = "CASH", "Cash"
        CARD = "CARD", "Card"
        UPI = "UPI", "UPI"
        ONLINE = "ONLINE", "Online"
        INSURANCE = "INSURANCE", "Insurance"
        OTHER = "OTHER", "Other"

    class Status(models.TextChoices):
        PENDING = "PENDING", "Pending"
        SUCCESS = "SUCCESS", "Successful"
        FAILED = "FAILED", "Failed"
        PARTIALLY_REFUNDED = "PARTIALLY_REFUNDED", "Partially Refunded"
        REFUNDED = "REFUNDED", "Refunded"

    payment_number = models.CharField(
        max_length=30,
        unique=True,
        default=generate_payment_number,
        editable=False
    )

    invoice = models.ForeignKey(
        Invoice,
        on_delete=models.PROTECT,
        related_name="payments"
    )

    amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        validators=[MinValueValidator(Decimal("0.01"))]
    )

    payment_method = models.CharField(
        max_length=20,
        choices=PaymentMethod.choices
    )

    status = models.CharField(
        max_length=25,
        choices=Status.choices,
        default=Status.PENDING
    )

    transaction_reference = models.CharField(
        max_length=150,
        blank=True
    )

    idempotency_key = models.CharField(
        max_length=100,
        unique=True,
        null=True,
        blank=True
    )

    received_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="received_payments"
    )

    paid_at = models.DateTimeField(null=True, blank=True)
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.CheckConstraint(
                condition=Q(amount__gt=0),
                name="billing_payment_amount_positive"
            ),
        ]
        indexes = [
            models.Index(fields=["invoice", "status"]),
            models.Index(fields=["payment_method", "created_at"]),
        ]

    def __str__(self):
        return self.payment_number


# =========================================================
# 5. REFUND
# =========================================================

class Refund(models.Model):

    class Status(models.TextChoices):
        PENDING = "PENDING", "Pending"
        APPROVED = "APPROVED", "Approved"
        REJECTED = "REJECTED", "Rejected"
        PROCESSED = "PROCESSED", "Processed"

    refund_number = models.CharField(
        max_length=30,
        unique=True,
        default=generate_refund_number,
        editable=False
    )

    payment = models.ForeignKey(
        Payment,
        on_delete=models.PROTECT,
        related_name="refunds"
    )

    amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        validators=[MinValueValidator(Decimal("0.01"))]
    )

    reason = models.TextField()

    status = models.CharField(
        max_length=15,
        choices=Status.choices,
        default=Status.PENDING
    )

    requested_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="requested_refunds"
    )

    processed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="processed_refunds",
        null=True,
        blank=True
    )

    refund_reference = models.CharField(
        max_length=150,
        blank=True
    )

    processed_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.CheckConstraint(
                condition=Q(amount__gt=0),
                name="billing_refund_amount_positive"
            ),
        ]

    def __str__(self):
        return self.refund_number


# =========================================================
# 6. PAYMENT TRANSACTION
# =========================================================

class PaymentTransaction(models.Model):

    class TransactionType(models.TextChoices):
        INITIATED = "INITIATED", "Initiated"
        AUTHORIZED = "AUTHORIZED", "Authorized"
        CAPTURED = "CAPTURED", "Captured"
        FAILED = "FAILED", "Failed"
        REFUNDED = "REFUNDED", "Refunded"

    payment = models.ForeignKey(
        Payment,
        on_delete=models.CASCADE,
        related_name="transactions"
    )

    transaction_type = models.CharField(
        max_length=20,
        choices=TransactionType.choices
    )

    provider = models.CharField(
        max_length=100,
        blank=True
    )

    provider_reference = models.CharField(
        max_length=150,
        blank=True
    )

    amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        validators=[MinValueValidator(Decimal("0.00"))]
    )

    response_code = models.CharField(
        max_length=50,
        blank=True
    )

    response_message = models.TextField(blank=True)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["payment", "transaction_type"]),
        ]

    def __str__(self):
        return f"{self.payment.payment_number} - {self.transaction_type}"
