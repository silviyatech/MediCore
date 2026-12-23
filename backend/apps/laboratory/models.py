
import uuid

from django.db import models


# =========================================================
# ID GENERATION FUNCTIONS
# =========================================================

def generate_lab_order_number():
    return f"LAB-{uuid.uuid4().hex[:10].upper()}"


def generate_sample_id():
    return f"SMP-{uuid.uuid4().hex[:10].upper()}"


# =========================================================
# 1. LAB CATEGORY
# =========================================================

class LabCategory(models.Model):
    name = models.CharField(max_length=150, unique=True)
    description = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name_plural = "Lab Categories"
        ordering = ["name"]

    def __str__(self):
        return self.name


# =========================================================
# 2. LAB TEST
# =========================================================

class LabTest(models.Model):

    class SampleType(models.TextChoices):
        BLOOD = "BLOOD", "Blood"
        URINE = "URINE", "Urine"
        STOOL = "STOOL", "Stool"
        SWAB = "SWAB", "Swab"
        TISSUE = "TISSUE", "Tissue"
        OTHER = "OTHER", "Other"

    category = models.ForeignKey(
        LabCategory,
        on_delete=models.PROTECT,
        related_name="tests",
    )

    name = models.CharField(max_length=200)
    code = models.CharField(max_length=30, unique=True)
    description = models.TextField(blank=True)

    price = models.DecimalField(
        max_digits=10,
        decimal_places=2,
    )

    sample_type = models.CharField(
        max_length=20,
        choices=SampleType.choices,
        default=SampleType.BLOOD,
    )

    reference_range = models.CharField(
        max_length=150,
        blank=True,
    )

    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["name"]

        indexes = [
            models.Index(fields=["category", "is_active"]),
        ]

        constraints = [
            models.CheckConstraint(
                condition=models.Q(price__gte=0),
                name="lab_test_price_nonnegative",
            ),
        ]

    def __str__(self):
        return f"{self.name} ({self.code})"


# =========================================================
# 3. LAB ORDER
# =========================================================

class LabOrder(models.Model):

    class Status(models.TextChoices):
        ORDERED = "ORDERED", "Ordered"
        SAMPLE_COLLECTION = "SAMPLE_COLLECTION", "Sample Collection"
        PROCESSING = "PROCESSING", "Processing"
        COMPLETED = "COMPLETED", "Completed"
        CANCELLED = "CANCELLED", "Cancelled"

    order_number = models.CharField(
        max_length=20,
        unique=True,
        default=generate_lab_order_number,
        editable=False,
    )

    patient = models.ForeignKey(
        "patients.Patient",
        on_delete=models.PROTECT,
        related_name="lab_orders",
    )

    doctor = models.ForeignKey(
        "staff.DoctorProfile",
        on_delete=models.PROTECT,
        related_name="lab_orders",
    )

    medical_record = models.ForeignKey(
        "medical_records.MedicalRecord",
        on_delete=models.PROTECT,
        related_name="lab_orders",
        null=True,
        blank=True,
    )

    ordered_by = models.ForeignKey(
        "accounts.User",
        on_delete=models.PROTECT,
        related_name="created_lab_orders",
    )

    status = models.CharField(
        max_length=25,
        choices=Status.choices,
        default=Status.ORDERED,
    )

    clinical_notes = models.TextField(blank=True)
    ordered_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-ordered_at"]

        indexes = [
            models.Index(fields=["patient", "status"]),
            models.Index(fields=["doctor", "ordered_at"]),
        ]

    def __str__(self):
        return self.order_number


# =========================================================
# 4. LAB ORDER ITEM
# =========================================================

class LabOrderItem(models.Model):

    class Status(models.TextChoices):
        PENDING = "PENDING", "Pending"
        SAMPLE_COLLECTED = "SAMPLE_COLLECTED", "Sample Collected"
        PROCESSING = "PROCESSING", "Processing"
        COMPLETED = "COMPLETED", "Completed"
        CANCELLED = "CANCELLED", "Cancelled"

    lab_order = models.ForeignKey(
        LabOrder,
        on_delete=models.CASCADE,
        related_name="items",
    )

    lab_test = models.ForeignKey(
        LabTest,
        on_delete=models.PROTECT,
        related_name="order_items",
    )

    price_at_order = models.DecimalField(
        max_digits=10,
        decimal_places=2,
    )

    status = models.CharField(
        max_length=25,
        choices=Status.choices,
        default=Status.PENDING,
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["id"]

        constraints = [
            models.UniqueConstraint(
                fields=["lab_order", "lab_test"],
                name="unique_test_per_lab_order",
            ),
            models.CheckConstraint(
                condition=models.Q(price_at_order__gte=0),
                name="lab_order_item_price_nonnegative",
            ),
        ]

    def __str__(self):
        return f"{self.lab_order.order_number} - {self.lab_test.name}"


# =========================================================
# 5. LAB SAMPLE
# =========================================================

class LabSample(models.Model):

    class Status(models.TextChoices):
        PENDING = "PENDING", "Pending Collection"
        COLLECTED = "COLLECTED", "Collected"
        RECEIVED = "RECEIVED", "Received"
        PROCESSING = "PROCESSING", "Processing"
        REJECTED = "REJECTED", "Rejected"
        COMPLETED = "COMPLETED", "Completed"

    sample_id = models.CharField(
        max_length=30,
        unique=True,
        default=generate_sample_id,
        editable=False,
    )

    order_item = models.OneToOneField(
        LabOrderItem,
        on_delete=models.PROTECT,
        related_name="sample",
    )

    sample_type = models.CharField(
        max_length=20,
        choices=LabTest.SampleType.choices,
        blank=True,
    )

    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING,
    )

    collected_by = models.ForeignKey(
        "accounts.User",
        on_delete=models.PROTECT,
        related_name="collected_lab_samples",
        null=True,
        blank=True,
    )

    collected_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    received_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    rejection_reason = models.TextField(blank=True)
    notes = models.TextField(blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

        indexes = [
            models.Index(fields=["status", "created_at"]),
        ]

    def save(self, *args, **kwargs):
        if not self.sample_type and self.order_item_id:
            self.sample_type = self.order_item.lab_test.sample_type

        super().save(*args, **kwargs)

    def __str__(self):
        return self.sample_id


# =========================================================
# 6. LAB SAMPLE HISTORY
# =========================================================

class LabSampleHistory(models.Model):

    sample = models.ForeignKey(
        LabSample,
        on_delete=models.CASCADE,
        related_name="history",
    )

    previous_status = models.CharField(
        max_length=20,
        choices=LabSample.Status.choices,
        blank=True,
    )

    new_status = models.CharField(
        max_length=20,
        choices=LabSample.Status.choices,
    )

    changed_by = models.ForeignKey(
        "accounts.User",
        on_delete=models.PROTECT,
    )

    notes = models.TextField(blank=True)
    changed_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-changed_at"]

    def __str__(self):
        return f"{self.sample.sample_id}: {self.new_status}"



# =========================================================
# 7. LAB RESULT
# =========================================================

class LabResult(models.Model):

    class Flag(models.TextChoices):
        NORMAL = "NORMAL", "Normal"
        LOW = "LOW", "Low"
        HIGH = "HIGH", "High"
        CRITICAL = "CRITICAL", "Critical"
        ABNORMAL = "ABNORMAL", "Abnormal"

    sample = models.OneToOneField(
        LabSample,
        on_delete=models.PROTECT,
        related_name="result",
    )

    result_value = models.TextField()
    unit = models.CharField(max_length=50, blank=True)

    reference_range = models.CharField(
        max_length=150,
        blank=True,
    )

    flag = models.CharField(
        max_length=20,
        choices=Flag.choices,
        default=Flag.NORMAL,
    )

    technician_comments = models.TextField(blank=True)

    entered_by = models.ForeignKey(
        "accounts.User",
        on_delete=models.PROTECT,
        related_name="entered_lab_results",
    )

    entered_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-entered_at"]

    def __str__(self):
        return f"Result: {self.sample.sample_id}"


# =========================================================
# 8. LAB RESULT VERIFICATION
# =========================================================

class LabResultVerification(models.Model):

    class Status(models.TextChoices):
        PENDING = "PENDING", "Pending Review"
        VERIFIED = "VERIFIED", "Verified"
        REJECTED = "REJECTED", "Rejected"

    result = models.ForeignKey(
        LabResult,
        on_delete=models.PROTECT,
        related_name="verifications",
    )

    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING,
    )

    reviewed_by = models.ForeignKey(
        "accounts.User",
        on_delete=models.PROTECT,
        related_name="lab_result_reviews",
        null=True,
        blank=True,
    )

    review_notes = models.TextField(blank=True)

    reviewed_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.result.sample.sample_id}: {self.status}"



