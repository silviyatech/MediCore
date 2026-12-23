
from decimal import Decimal

from django.utils import timezone
from rest_framework import serializers

from .models import (
    ServicePrice,
    Invoice,
    InvoiceItem,
    Payment,
    Refund,
    PaymentTransaction,
)


# =========================================================
# 1. SERVICE PRICE SERIALIZER
# =========================================================

class ServicePriceSerializer(serializers.ModelSerializer):

    class Meta:
        model = ServicePrice
        fields = "__all__"
        read_only_fields = (
            "id",
            "created_at",
            "updated_at",
        )

    def validate_code(self, value):
        return value.strip().upper()

    def validate_name(self, value):
        if not value.strip():
            raise serializers.ValidationError(
                "Service name cannot be empty."
            )
        return value.strip()


# =========================================================
# 2. INVOICE ITEM SERIALIZER
# =========================================================

class InvoiceItemSerializer(serializers.ModelSerializer):

    class Meta:
        model = InvoiceItem
        fields = "__all__"
        read_only_fields = (
            "id",
            "invoice",
            "line_total",
            "created_at",
        )

    def validate(self, attrs):

        quantity = attrs.get(
            "quantity",
            getattr(self.instance, "quantity", 1)
        )

        unit_price = attrs.get(
            "unit_price",
            getattr(self.instance, "unit_price", Decimal("0.00"))
        )

        discount = attrs.get(
            "discount_amount",
            getattr(self.instance, "discount_amount", Decimal("0.00"))
        )

        tax_rate = attrs.get(
            "tax_rate",
            getattr(self.instance, "tax_rate", Decimal("0.00"))
        )

        gross_amount = quantity * unit_price

        if discount > gross_amount:
            raise serializers.ValidationError({
                "discount_amount":
                "Discount cannot exceed the gross amount."
            })

        if tax_rate < 0 or tax_rate > 100:
            raise serializers.ValidationError({
                "tax_rate":
                "Tax rate must be between 0 and 100."
            })

        service_price = attrs.get(
            "service_price",
            getattr(self.instance, "service_price", None)
        )

        charge_type = attrs.get(
            "charge_type",
            getattr(self.instance, "charge_type", None)
        )

        if service_price:

            if not service_price.is_active:
                raise serializers.ValidationError({
                    "service_price":
                    "This service price is inactive."
                })

            if service_price.charge_type != charge_type:
                raise serializers.ValidationError({
                    "charge_type":
                    "Charge type must match the selected service price."
                })

        return attrs


# =========================================================
# 3. INVOICE SERIALIZER
# =========================================================

class InvoiceSerializer(serializers.ModelSerializer):

    items = InvoiceItemSerializer(many=True, read_only=True)

    class Meta:
        model = Invoice
        fields = "__all__"
        read_only_fields = (
    "id",
    "invoice_number",
    "issued_by",
    "subtotal",
    "discount_amount",
    "tax_amount",
    "total_amount",
    "paid_amount",
    "balance_due",
    "status",
    "created_at",
    "updated_at",
)

    def validate(self, attrs):

        invoice_date = attrs.get(
            "invoice_date",
            getattr(self.instance, "invoice_date", None)
        )

        due_date = attrs.get(
            "due_date",
            getattr(self.instance, "due_date", None)
        )

        if invoice_date and due_date and due_date < invoice_date:
            raise serializers.ValidationError({
                "due_date":
                "Due date cannot be earlier than invoice date."
            })

        patient = attrs.get(
            "patient",
            getattr(self.instance, "patient", None)
        )

        if patient and not patient.is_active:
            raise serializers.ValidationError({
                "patient":
                "Cannot create an invoice for an inactive patient."
            })

        appointment = attrs.get(
            "appointment",
            getattr(self.instance, "appointment", None)
        )

        if appointment and patient:
            if appointment.patient_id != patient.id:
                raise serializers.ValidationError({
                    "appointment":
                    "Appointment must belong to the selected patient."
                })

        if self.instance:
            if self.instance.status != Invoice.Status.DRAFT:
                raise serializers.ValidationError(
                    "Only draft invoices can be edited."
                )

        return attrs


# =========================================================
# 4. PAYMENT SERIALIZER
# =========================================================


class PaymentSerializer(serializers.ModelSerializer):

    class Meta:
        model = Payment
        fields = "__all__"
        read_only_fields = (
            "id",
            "payment_number",
            "status",
            "paid_at",
            "received_by",
            "created_at",
        )

    def validate_amount(self, value):

        if value <= Decimal("0.00"):
            raise serializers.ValidationError(
                "Payment amount must be greater than zero."
            )

        return value

    def validate(self, attrs):

        invoice = attrs.get(
            "invoice",
            getattr(self.instance, "invoice", None)
        )

        if not invoice:
            return attrs

        if invoice.status in (
            Invoice.Status.DRAFT,
            Invoice.Status.CANCELLED,
            Invoice.Status.REFUNDED,
        ):
            raise serializers.ValidationError({
                "invoice": "Payments cannot be made against this invoice."
            })

        if invoice.balance_due <= Decimal("0.00"):
            raise serializers.ValidationError({
                "invoice": "This invoice has no outstanding balance."
            })

        amount = attrs.get(
            "amount",
            getattr(self.instance, "amount", Decimal("0.00"))
        )

        if amount > invoice.balance_due:
            raise serializers.ValidationError({
                "amount": "Payment cannot exceed the outstanding balance."
            })

        if self.instance:
            raise serializers.ValidationError(
                "Existing payments cannot be edited. Use the refund process."
            )

        return attrs

       

# =========================================================
# 5. REFUND SERIALIZER
# =========================================================



class RefundSerializer(serializers.ModelSerializer):

    class Meta:
        model = Refund
        fields = "__all__"

        read_only_fields = (
            "id",
            "refund_number",
            "status",
            "requested_by",
            "processed_by",
            "refund_reference",
            "processed_at",
            "created_at",
        )

    def validate(self, attrs):

        payment = attrs.get(
            "payment",
            getattr(self.instance, "payment", None)
        )

        amount = attrs.get(
            "amount",
            getattr(self.instance, "amount", None)
        )

        if not payment:
            raise serializers.ValidationError({
                "payment": "A payment must be selected."
            })

        if payment.status not in (
            Payment.Status.SUCCESS,
            Payment.Status.PARTIALLY_REFUNDED,
        ):
            raise serializers.ValidationError({
                "payment": "Only refundable payments can be refunded."
            })

        if amount is None or amount <= 0:
            raise serializers.ValidationError({
                "amount": "Refund amount must be greater than zero."
            })

        # Calculate already reserved refund amounts.
        reserved_refunds = Refund.objects.filter(
            payment=payment,
            status__in=[
                Refund.Status.PENDING,
                Refund.Status.APPROVED,
                Refund.Status.PROCESSED,
            ]
        )

        # Exclude the current instance when updating.
        if self.instance:
            reserved_refunds = reserved_refunds.exclude(
                pk=self.instance.pk
            )

        already_reserved = sum(
            (
                refund.amount
                for refund in reserved_refunds
            ),
            Decimal("0.00")
        )

        if already_reserved + amount > payment.amount:
            raise serializers.ValidationError({
                "amount": (
                    "Refund amount exceeds the remaining "
                    "refundable payment balance."
                )
            })

        return attrs




# =========================================================
# 6. PAYMENT TRANSACTION SERIALIZER
# =========================================================

class PaymentTransactionSerializer(serializers.ModelSerializer):

    class Meta:
        model = PaymentTransaction
        fields = "__all__"
        read_only_fields = "__all__"