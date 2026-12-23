
from .models import Refund
from .serializers import RefundSerializer
from .permissions import CanManageRefunds
from django.utils import timezone

from rest_framework.views import APIView
from decimal import Decimal

from django.db import transaction
from django.db.models import Sum, Count, Q
from django.shortcuts import get_object_or_404

from rest_framework import generics, status
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import (
    ServicePrice,
    Invoice,
    InvoiceItem,
    Payment,
    PaymentTransaction,
)

from .serializers import (
    ServicePriceSerializer,
    InvoiceSerializer,
    InvoiceItemSerializer,
    PaymentSerializer,
    PaymentTransactionSerializer,
)

from .permissions import (
    CanViewBilling,
    CanManageInvoices,
    CanManageServicePrices,
    CanManagePayments,
    CanViewPaymentTransactions,
    is_admin,
    is_accountant,
    is_receptionist,
    is_doctor,
    is_patient,
)


# =========================================================
# HELPER: CHECK BILLING STAFF
# =========================================================

def is_billing_staff(user):
    return (
        is_admin(user)
        or is_accountant(user)
        or is_receptionist(user)
    )


# =========================================================
# HELPER: RECALCULATE INVOICE TOTALS
# =========================================================

def recalculate_invoice_totals(invoice):

    items = invoice.items.all()

    subtotal = Decimal("0.00")
    discount_amount = Decimal("0.00")
    tax_amount = Decimal("0.00")

    for item in items:

        gross_amount = item.quantity * item.unit_price

        taxable_amount = gross_amount - item.discount_amount

        item_tax = (
            taxable_amount
            * item.tax_rate
            / Decimal("100")
        )

        subtotal += gross_amount
        discount_amount += item.discount_amount
        tax_amount += item_tax

    total_amount = subtotal - discount_amount + tax_amount

    balance_due = total_amount - invoice.paid_amount

    invoice.subtotal = subtotal.quantize(Decimal("0.01"))
    invoice.discount_amount = discount_amount.quantize(
        Decimal("0.01")
    )
    invoice.tax_amount = tax_amount.quantize(Decimal("0.01"))
    invoice.total_amount = total_amount.quantize(Decimal("0.01"))
    invoice.balance_due = balance_due.quantize(Decimal("0.01"))

    invoice.save(
        update_fields=[
            "subtotal",
            "discount_amount",
            "tax_amount",
            "total_amount",
            "balance_due",
            "updated_at",
        ]
    )


# =========================================================
# 1. SERVICE PRICE LIST AND CREATE
# =========================================================

class ServicePriceListCreateView(generics.ListCreateAPIView):

    serializer_class = ServicePriceSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):

        queryset = ServicePrice.objects.all()

        if not is_billing_staff(self.request.user):
            queryset = queryset.filter(is_active=True)

        charge_type = self.request.query_params.get("charge_type")

        if charge_type:
            queryset = queryset.filter(charge_type=charge_type)

        return queryset

    def get_permissions(self):

        if self.request.method == "POST":
            return [IsAuthenticated(), CanManageServicePrices()]

        return [IsAuthenticated(), CanViewBilling()]


# =========================================================
# 2. SERVICE PRICE DETAIL
# =========================================================

class ServicePriceDetailView(generics.RetrieveUpdateAPIView):

    serializer_class = ServicePriceSerializer
    queryset = ServicePrice.objects.all()
    permission_classes = [
        IsAuthenticated,
        CanManageServicePrices,
    ]

    def get_object(self):

        return get_object_or_404(
            ServicePrice,
            pk=self.kwargs["pk"]
        )


# =========================================================
# 3. INVOICE LIST AND CREATE
# =========================================================

class InvoiceListCreateView(generics.ListCreateAPIView):

    serializer_class = InvoiceSerializer
    permission_classes = [IsAuthenticated, CanViewBilling]

    def get_queryset(self):

        user = self.request.user

        queryset = Invoice.objects.select_related(
            "patient",
            "appointment",
            "issued_by",
        ).prefetch_related(
            "items",
            "payments",
        )

        if is_patient(user):

            queryset = queryset.filter(
                patient__user=user
            )

        elif is_doctor(user):

            # Doctors can view invoices for their own appointments.
            queryset = queryset.filter(
                appointment__doctor__staff__user=user
            )

        elif not is_billing_staff(user):

            return Invoice.objects.none()

        patient_id = self.request.query_params.get("patient")

        if patient_id and is_billing_staff(user):
            queryset = queryset.filter(patient_id=patient_id)

        invoice_status = self.request.query_params.get("status")

        if invoice_status:
            queryset = queryset.filter(status=invoice_status)

        return queryset

    def get_permissions(self):

        if self.request.method == "POST":
            return [
                IsAuthenticated(),
                CanManageInvoices(),
            ]

        return [
            IsAuthenticated(),
            CanViewBilling(),
        ]

    @transaction.atomic
    def perform_create(self, serializer):

        serializer.save(
            issued_by=self.request.user,
            status=Invoice.Status.DRAFT,
        )


# =========================================================
# 4. INVOICE DETAIL
# =========================================================

class InvoiceDetailView(generics.RetrieveUpdateAPIView):

    serializer_class = InvoiceSerializer
    permission_classes = [IsAuthenticated, CanViewBilling]

    def get_queryset(self):

        user = self.request.user

        queryset = Invoice.objects.select_related(
            "patient",
            "appointment",
            "issued_by",
        ).prefetch_related(
            "items",
            "payments",
        )

        if is_patient(user):

            return queryset.filter(patient__user=user)

        if is_doctor(user):

            return queryset.filter(
                appointment__doctor__staff__user=user
            )

        if is_billing_staff(user):
            return queryset

        return Invoice.objects.none()

    def get_permissions(self):

        if self.request.method in ("PUT", "PATCH"):
            return [
                IsAuthenticated(),
                CanManageInvoices(),
            ]

        return [
            IsAuthenticated(),
            CanViewBilling(),
        ]

    def update(self, request, *args, **kwargs):

        invoice = self.get_object()

        if invoice.status != Invoice.Status.DRAFT:
            raise ValidationError(
                "Only draft invoices can be edited."
            )

        return super().update(request, *args, **kwargs)


# =========================================================
# 5. INVOICE ITEM LIST AND CREATE
# =========================================================

class InvoiceItemListCreateView(generics.ListCreateAPIView):

    serializer_class = InvoiceItemSerializer
    permission_classes = [
        IsAuthenticated,
        CanManageInvoices,
    ]

    def get_invoice(self):

        return get_object_or_404(
            Invoice.objects.select_for_update(),
            pk=self.kwargs["invoice_id"]
        )

    def get_queryset(self):

        invoice = get_object_or_404(
            Invoice,
            pk=self.kwargs["invoice_id"]
        )

        return InvoiceItem.objects.filter(
            invoice=invoice
        ).select_related(
            "invoice",
            "service_price",
        )

    @transaction.atomic
    def perform_create(self, serializer):

        invoice = self.get_invoice()

        if invoice.status != Invoice.Status.DRAFT:
            raise ValidationError(
                "Items can only be added to draft invoices."
            )

        serializer.save(invoice=invoice)

        recalculate_invoice_totals(invoice)


# =========================================================
# 6. INVOICE ITEM DETAIL, UPDATE AND DELETE
# =========================================================

class InvoiceItemDetailView(generics.RetrieveUpdateDestroyAPIView):

    serializer_class = InvoiceItemSerializer
    permission_classes = [
        IsAuthenticated,
        CanManageInvoices,
    ]

    def get_queryset(self):

        return InvoiceItem.objects.filter(
            invoice_id=self.kwargs["invoice_id"]
        ).select_related("invoice")

    @transaction.atomic
    def perform_update(self, serializer):

        item = self.get_object()

        invoice = Invoice.objects.select_for_update().get(
            pk=item.invoice_id
        )

        if invoice.status != Invoice.Status.DRAFT:
            raise ValidationError(
                "Only draft invoice items can be edited."
            )

        serializer.save()

        recalculate_invoice_totals(invoice)

    @transaction.atomic
    def perform_destroy(self, instance):

        invoice = Invoice.objects.select_for_update().get(
            pk=instance.invoice_id
        )

        if invoice.status != Invoice.Status.DRAFT:
            raise ValidationError(
                "Items can only be deleted from draft invoices."
            )

        instance.delete()

        recalculate_invoice_totals(invoice)

# =========================================================
# 10. REFUND LIST AND CREATE
# =========================================================

class RefundListCreateView(generics.ListCreateAPIView):

    serializer_class = RefundSerializer
    permission_classes = [
        IsAuthenticated,
        CanManageRefunds,
    ]

    def get_queryset(self):

        queryset = Refund.objects.select_related(
            "payment",
            "payment__invoice",
            "requested_by",
            "processed_by",
        )

        payment_id = self.request.query_params.get("payment")

        if payment_id:
            queryset = queryset.filter(payment_id=payment_id)

        refund_status = self.request.query_params.get("status")

        if refund_status:
            queryset = queryset.filter(status=refund_status)

        return queryset

    @transaction.atomic
    def create(self, request, *args, **kwargs):

        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        payment_id = serializer.validated_data["payment"].pk

        # Lock invoice first, then payment.
        payment_reference = Payment.objects.only(
            "invoice_id"
        ).get(pk=payment_id)

        invoice = Invoice.objects.select_for_update().get(
            pk=payment_reference.invoice_id
        )

        payment = Payment.objects.select_for_update().get(
            pk=payment_id
        )

        if payment.status not in (
            Payment.Status.SUCCESS,
            Payment.Status.PARTIALLY_REFUNDED,
        ):
            raise ValidationError({
                "payment": "This payment is no longer refundable."
            })

        reserved_refunds = sum(
            (
                refund.amount
                for refund in Refund.objects.filter(
                    payment=payment,
                    status__in=[
                        Refund.Status.PENDING,
                        Refund.Status.APPROVED,
                        Refund.Status.PROCESSED,
                    ]
                )
            ),
            Decimal("0.00")
        )

        refund_amount = serializer.validated_data["amount"]

        if reserved_refunds + refund_amount > payment.amount:
            raise ValidationError({
                "amount":
                "Refund amount exceeds the remaining refundable amount."
            })

        refund = serializer.save(
            requested_by=request.user,
            status=Refund.Status.PENDING,
        )

        return Response(
            self.get_serializer(refund).data,
            status=status.HTTP_201_CREATED
        )


# =========================================================
# 11. REFUND DETAIL
# =========================================================

class RefundDetailView(generics.RetrieveAPIView):

    serializer_class = RefundSerializer
    permission_classes = [
        IsAuthenticated,
        CanManageRefunds,
    ]

    queryset = Refund.objects.select_related(
        "payment",
        "payment__invoice",
        "requested_by",
        "processed_by",
    )


# =========================================================
# 12. PROCESS REFUND
# =========================================================

class RefundProcessView(APIView):

    permission_classes = [
        IsAuthenticated,
        CanManageRefunds,
    ]

    @transaction.atomic
    def post(self, request, pk):

        refund_reference = get_object_or_404(
            Refund.objects.only("payment_id"),
            pk=pk
        )

        payment_reference = Payment.objects.only(
            "invoice_id"
        ).get(pk=refund_reference.payment_id)

        invoice = Invoice.objects.select_for_update().get(
            pk=payment_reference.invoice_id
        )

        payment = Payment.objects.select_for_update().get(
            pk=refund_reference.payment_id
        )

        refund = get_object_or_404(
            Refund.objects.select_for_update(),
            pk=pk
        )

        if refund.status != Refund.Status.PENDING:
            raise ValidationError(
                "Only pending refunds can be processed."
            )

        if payment.status not in (
            Payment.Status.SUCCESS,
            Payment.Status.PARTIALLY_REFUNDED,
        ):
            raise ValidationError(
                "This payment cannot be refunded."
            )

        already_refunded = sum(
            (
                item.amount
                for item in Refund.objects.filter(
                    payment=payment,
                    status=Refund.Status.PROCESSED,
                )
            ),
            Decimal("0.00")
        )

        if already_refunded + refund.amount > payment.amount:
            raise ValidationError(
                "The refundable balance is insufficient."
            )

        # Process refund.
        refund.status = Refund.Status.PROCESSED
        refund.processed_by = request.user
        refund.processed_at = timezone.now()
        refund.refund_reference = (
            f"MANUAL-{refund.refund_number}"
        )

        refund.save(
            update_fields=[
                "status",
                "processed_by",
                "processed_at",
                "refund_reference",
            ]
        )

        # Update payment refund status.
        total_refunded = already_refunded + refund.amount

        if total_refunded == payment.amount:
            payment.status = Payment.Status.REFUNDED
        else:
            payment.status = Payment.Status.PARTIALLY_REFUNDED

        payment.save(update_fields=["status"])

        # Reduce the net amount paid against the invoice.
        invoice.paid_amount -= refund.amount

        invoice.balance_due = (
            invoice.total_amount - invoice.paid_amount
        )

        if invoice.paid_amount == Decimal("0.00"):
            invoice.status = Invoice.Status.REFUNDED

        elif invoice.balance_due == Decimal("0.00"):
            invoice.status = Invoice.Status.PAID

        else:
            invoice.status = Invoice.Status.PARTIALLY_PAID

        invoice.save(
            update_fields=[
                "paid_amount",
                "balance_due",
                "status",
                "updated_at",
            ]
        )

        # Record refund transaction.
        PaymentTransaction.objects.create(
            payment=payment,
            transaction_type=(
                PaymentTransaction.TransactionType.REFUNDED
            ),
            amount=refund.amount,
            provider=payment.payment_method,
            provider_reference=refund.refund_reference,
            response_code="REFUND_PROCESSED",
            response_message="Refund successfully processed.",
        )

        return Response({
            "message": "Refund processed successfully.",
            "refund_number": refund.refund_number,
            "refund_amount": str(refund.amount),
            "payment_status": payment.status,
            "invoice_status": invoice.status,
            "invoice_paid_amount": str(invoice.paid_amount),
            "invoice_balance_due": str(invoice.balance_due),
        })

    
    
# =========================================================
# 13. ISSUE INVOICE
# =========================================================

class InvoiceIssueView(APIView):

    permission_classes = [
        IsAuthenticated,
        CanManageInvoices,
    ]

    @transaction.atomic
    def post(self, request, pk):

        invoice = get_object_or_404(
            Invoice.objects.select_for_update(),
            pk=pk
        )

        if invoice.status != Invoice.Status.DRAFT:
            return Response(
                {"error": "Only draft invoices can be issued."},
                status=status.HTTP_400_BAD_REQUEST
            )

        recalculate_invoice_totals(invoice)

        if not invoice.items.exists():
            return Response(
                {"error": "Cannot issue an invoice without items."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if invoice.total_amount <= 0:
            return Response(
                {"error": "Invoice total must be greater than zero."},
                status=status.HTTP_400_BAD_REQUEST
            )

        invoice.status = Invoice.Status.ISSUED
        invoice.save(update_fields=["status", "updated_at"])

        return Response(
            {
                "message": "Invoice issued successfully.",
                "invoice": InvoiceSerializer(invoice).data
            },
            status=status.HTTP_200_OK
        )

    
# =========================================================
# 14. PAYMENT LIST AND CREATE
# =========================================================

class PaymentListCreateView(generics.ListCreateAPIView):

    serializer_class = PaymentSerializer
    permission_classes = [IsAuthenticated, CanViewBilling]

    def get_queryset(self):

        user = self.request.user

        queryset = Payment.objects.select_related(
            "invoice",
            "invoice__patient",
            "received_by",
        )

        if is_patient(user):
            return queryset.filter(invoice__patient__user=user)

        if is_doctor(user):
            return queryset.filter(
                invoice__appointment__doctor__staff__user=user
            )

        if is_billing_staff(user):
            return queryset

        return Payment.objects.none()

    def get_permissions(self):

        if self.request.method == "POST":
            return [
                IsAuthenticated(),
                CanManagePayments(),
            ]

        return [
            IsAuthenticated(),
            CanViewBilling(),
        ]

    @transaction.atomic
    def create(self, request, *args, **kwargs):

        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        invoice_id = serializer.validated_data["invoice"].pk
        amount = serializer.validated_data["amount"]
        idempotency_key = serializer.validated_data.get(
            "idempotency_key"
        )

        if idempotency_key:
            existing = Payment.objects.filter(
                idempotency_key=idempotency_key
            ).first()

            if existing:
                if (
                    existing.invoice_id == invoice_id
                    and existing.amount == amount
                    and existing.payment_method
                    == serializer.validated_data["payment_method"]
                ):
                    return Response(
                        PaymentSerializer(existing).data,
                        status=status.HTTP_200_OK
                    )

                return Response(
                    {"error": "Idempotency key already used."},
                    status=status.HTTP_409_CONFLICT
                )

        invoice = Invoice.objects.select_for_update().get(
            pk=invoice_id
        )

        if invoice.status not in (
            Invoice.Status.ISSUED,
            Invoice.Status.PARTIALLY_PAID,
        ):
            raise ValidationError(
                "Payments can only be recorded against issued invoices."
            )

        if amount > invoice.balance_due:
            raise ValidationError({
                "amount": "Payment exceeds the outstanding balance."
            })

        payment = serializer.save(
            status=Payment.Status.SUCCESS,
            received_by=request.user,
            paid_at=timezone.now(),
        )

        invoice.paid_amount += payment.amount
        invoice.balance_due -= payment.amount

        if invoice.balance_due == Decimal("0.00"):
            invoice.status = Invoice.Status.PAID
        else:
            invoice.status = Invoice.Status.PARTIALLY_PAID

        invoice.save(
            update_fields=[
                "paid_amount",
                "balance_due",
                "status",
                "updated_at",
            ]
        )

        PaymentTransaction.objects.create(
            payment=payment,
            transaction_type=PaymentTransaction.TransactionType.CAPTURED,
            amount=payment.amount,
            provider=payment.payment_method,
            provider_reference=payment.transaction_reference,
            response_code="PAYMENT_SUCCESS",
            response_message="Payment recorded successfully.",
        )

        return Response(
            PaymentSerializer(payment).data,
            status=status.HTTP_201_CREATED
        )


# =========================================================
# 15. PAYMENT DETAIL
# =========================================================

class PaymentDetailView(generics.RetrieveAPIView):

    serializer_class = PaymentSerializer
    permission_classes = [
        IsAuthenticated,
        CanViewBilling,
    ]

    def get_queryset(self):

        user = self.request.user

        queryset = Payment.objects.select_related(
            "invoice",
            "invoice__patient",
            "received_by",
        )

        if is_patient(user):
            return queryset.filter(invoice__patient__user=user)

        if is_doctor(user):
            return queryset.filter(
                invoice__appointment__doctor__staff__user=user
            )

        if is_billing_staff(user):
            return queryset

        return Payment.objects.none()


# =========================================================
# 16. PAYMENT TRANSACTION LIST
# =========================================================

class PaymentTransactionListView(generics.ListAPIView):

    serializer_class = PaymentTransactionSerializer
    permission_classes = [
        IsAuthenticated,
        CanViewPaymentTransactions,
    ]

    def get_queryset(self):

        queryset = PaymentTransaction.objects.select_related(
            "payment",
            "payment__invoice",
        )

        payment_id = self.request.query_params.get("payment")

        if payment_id:
            queryset = queryset.filter(payment_id=payment_id)

        return queryset


# =========================================================
# 17. BILLING DASHBOARD
# =========================================================

class BillingDashboardView(APIView):

    permission_classes = [
        IsAuthenticated,
        CanManageInvoices,
    ]

    def get(self, request):

        invoices = Invoice.objects.all()

        invoice_summary = invoices.aggregate(
            total_invoices=Count("id"),
            draft=Count(
                "id",
                filter=Q(status=Invoice.Status.DRAFT)
            ),
            issued=Count(
                "id",
                filter=Q(status=Invoice.Status.ISSUED)
            ),
            partially_paid=Count(
                "id",
                filter=Q(status=Invoice.Status.PARTIALLY_PAID)
            ),
            paid=Count(
                "id",
                filter=Q(status=Invoice.Status.PAID)
            ),
            cancelled=Count(
                "id",
                filter=Q(status=Invoice.Status.CANCELLED)
            ),
            total_billed=Sum(
                "total_amount",
                filter=~Q(status=Invoice.Status.CANCELLED)
            ),
            outstanding=Sum(
                "balance_due",
                filter=~Q(
                    status__in=[
                        Invoice.Status.CANCELLED,
                        Invoice.Status.REFUNDED,
                    ]
                )
            ),
        )

        successful_payments = Payment.objects.filter(
            status__in=[
                Payment.Status.SUCCESS,
                Payment.Status.PARTIALLY_REFUNDED,
                Payment.Status.REFUNDED,
            ]
        )

        payment_summary = successful_payments.aggregate(
            payment_count=Count("id"),
            gross_collections=Sum("amount"),
        )

        processed_refunds = Refund.objects.filter(
            status=Refund.Status.PROCESSED
        )

        refund_summary = processed_refunds.aggregate(
            refund_count=Count("id"),
            total_refunded=Sum("amount"),
        )

        gross_collections = (
            payment_summary["gross_collections"] or Decimal("0.00")
        )

        total_refunded = (
            refund_summary["total_refunded"] or Decimal("0.00")
        )

        recent_payments = Payment.objects.select_related(
            "invoice",
            "invoice__patient",
        ).order_by("-created_at")[:10]

        recent_invoices = Invoice.objects.select_related(
            "patient"
        ).order_by("-created_at")[:10]

        return Response({
            "invoice_summary": invoice_summary,
            "payment_summary": payment_summary,
            "refund_summary": refund_summary,
            "net_collections": str(
                gross_collections - total_refunded
            ),
            "recent_payments": PaymentSerializer(
                recent_payments,
                many=True
            ).data,
            "recent_invoices": InvoiceSerializer(
                recent_invoices,
                many=True
            ).data,
        })
