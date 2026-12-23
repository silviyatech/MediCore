
from datetime import date, timedelta
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group

from rest_framework import status
from rest_framework.test import APITestCase

from apps.patients.models import Patient

from .models import (
    ServicePrice,
    Invoice,
    InvoiceItem,
    Payment,
    PaymentTransaction,
)

User = get_user_model()

class BillingAPITests(APITestCase):

    def setUp(self):
        # Create accountant
        self.accountant = User.objects.create_user(
            username="accountant01",
            email="accountant@example.com",
            password="TestPass123!"
        )

        accountant_group, _ = Group.objects.get_or_create(
            name="Accountant"
        )
        self.accountant.groups.add(accountant_group)

        # Create patient user
        self.patient_user = User.objects.create_user(
            username="patient01",
            email="patient@example.com",
            password="TestPass123!"
        )

        patient_group, _ = Group.objects.get_or_create(
            name="Patient"
        )
        self.patient_user.groups.add(patient_group)

        # Create patient profile
        self.patient = Patient.objects.create(
            user=self.patient_user,
            first_name="Test",
            last_name="Patient",
            gender=Patient.Gender.MALE,
            phone="9876543210",
        )

        # Create service price
        self.service_price = ServicePrice.objects.create(
            charge_type="CONSULTATION",
            name="General Consultation",
            code="CONSULT-TEST",
            unit_price=Decimal("500.00"),
            tax_rate=Decimal("5.00"),
            is_active=True,
        )

        # Create draft invoice
        self.invoice = Invoice.objects.create(
            patient=self.patient,
            issued_by=self.accountant,
            invoice_date=date.today(),
            due_date=date.today() + timedelta(days=7),
            status=Invoice.Status.DRAFT,
        )

        # Create invoice item
        self.invoice_item = InvoiceItem.objects.create(
            invoice=self.invoice,
            service_price=self.service_price,
            charge_type="CONSULTATION",
            description="General Consultation",
            quantity=1,
            unit_price=Decimal("500.00"),
            discount_amount=Decimal("0.00"),
            tax_rate=Decimal("5.00"),
        )

        self.invoice.refresh_from_db()

        self.client.force_authenticate(
            user=self.accountant
        )

    # =====================================================
    # HELPER METHOD
    # =====================================================

    def issue_invoice(self):
        url = f"/api/billing/invoices/{self.invoice.pk}/issue/"

        response = self.client.post(
            url,
            {},
            format="json"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK
        )

        self.invoice.refresh_from_db()

    # =====================================================
    # 1. SERVICE PRICE TEST
    # =====================================================

    def test_service_price_list(self):

        response = self.client.get(
            "/api/billing/service-prices/"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK
        )

    # =====================================================
    # 2. INVOICE ITEM CALCULATION TEST
    # =====================================================

    def test_invoice_item_calculates_line_total(self):

        self.assertEqual(
            self.invoice_item.line_total,
            Decimal("525.00")
        )

    # =====================================================
    # 3. INVOICE TOTAL RECALCULATION TEST
    # =====================================================

    def test_invoice_totals_are_recalculated(self):

        self.issue_invoice()

        self.invoice.refresh_from_db()

        self.assertEqual(
            self.invoice.total_amount,
            Decimal("525.00")
        )

        self.assertEqual(
            self.invoice.balance_due,
            Decimal("525.00")
        )

    # =====================================================
    # 4. INVOICE ISSUE TEST
    # =====================================================

    def test_invoice_can_be_issued(self):

        self.issue_invoice()

        self.assertEqual(
            self.invoice.status,
            Invoice.Status.ISSUED
        )

    # =====================================================
    # 5. EMPTY INVOICE REJECTION TEST
    # =====================================================

    def test_invoice_without_items_cannot_be_issued(self):

        empty_invoice = Invoice.objects.create(
            patient=self.patient,
            issued_by=self.accountant,
            invoice_date=date.today(),
            due_date=date.today() + timedelta(days=7),
            status=Invoice.Status.DRAFT,
        )

        response = self.client.post(
            f"/api/billing/invoices/{empty_invoice.pk}/issue/",
            {},
            format="json"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST
        )

    # =====================================================
    # 6. PARTIAL PAYMENT TEST
    # =====================================================

    def test_partial_payment_updates_invoice(self):

        self.issue_invoice()

        response = self.client.post(
            "/api/billing/payments/",
            {
                "invoice": self.invoice.pk,
                "amount": "200.00",
                "payment_method": "CASH",
            },
            format="json"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED
        )

        self.invoice.refresh_from_db()

        self.assertEqual(
            self.invoice.paid_amount,
            Decimal("200.00")
        )

        self.assertEqual(
            self.invoice.balance_due,
            Decimal("325.00")
        )

        self.assertEqual(
            self.invoice.status,
            Invoice.Status.PARTIALLY_PAID
        )

    # =====================================================
    # 7. FULL PAYMENT TEST
    # =====================================================

    def test_full_payment_updates_invoice(self):

        self.issue_invoice()

        response = self.client.post(
            "/api/billing/payments/",
            {
                "invoice": self.invoice.pk,
                "amount": "525.00",
                "payment_method": "CASH",
            },
            format="json"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED
        )

        self.invoice.refresh_from_db()

        self.assertEqual(
            self.invoice.balance_due,
            Decimal("0.00")
        )

        self.assertEqual(
            self.invoice.status,
            Invoice.Status.PAID
        )

    # =====================================================
    # 8. OVERPAYMENT REJECTION TEST
    # =====================================================

    def test_overpayment_is_rejected(self):

        self.issue_invoice()

        response = self.client.post(
            "/api/billing/payments/",
            {
                "invoice": self.invoice.pk,
                "amount": "600.00",
                "payment_method": "CASH",
            },
            format="json"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST
        )

    # =====================================================
    # 9. PAYMENT TRANSACTION TEST
    # =====================================================

    def test_payment_transaction_is_created(self):

        self.issue_invoice()

        response = self.client.post(
            "/api/billing/payments/",
            {
                "invoice": self.invoice.pk,
                "amount": "200.00",
                "payment_method": "CASH",
            },
            format="json"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED
        )

        self.assertEqual(
            PaymentTransaction.objects.filter(
                transaction_type="CAPTURED"
            ).count(),
            1
        )

    # =====================================================
    # 10. PATIENT PAYMENT RESTRICTION TEST
    # =====================================================

    def test_patient_cannot_create_payment(self):

        # Issue invoice as accountant
        self.client.force_authenticate(
            user=self.accountant
        )

        self.issue_invoice()

        # Authenticate as patient
        self.client.force_authenticate(
            user=self.patient_user
        )

        response = self.client.post(
            "/api/billing/payments/",
            {
                "invoice": self.invoice.pk,
                "amount": "100.00",
                "payment_method": "CASH",
            },
            format="json"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN
        )

    # =====================================================
    # 11. BILLING DASHBOARD ACCESS TEST
    # =====================================================

    def test_billing_dashboard_access(self):

        response = self.client.get(
            "/api/billing/dashboard/"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK
        )