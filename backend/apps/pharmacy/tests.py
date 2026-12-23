
from decimal import Decimal

from django.contrib.auth.models import Group
from rest_framework.test import APITestCase

from apps.accounts.models import User
from apps.pharmacy.models import MedicineCategory, Medicine
from apps.pharmacy.models import (
    MedicineBatch,
    StockMovement,
    MedicineDispense,
)
from apps.patients.models import Patient


class PharmacyAPITestCase(APITestCase):

    def setUp(self):
        self.pharmacist_group, _ = Group.objects.get_or_create(
            name="Pharmacist"
        )

        self.pharmacist = User.objects.create_user(
            username="pharmacist01",
            email="pharmacist01@example.com",
            password="TestPassword123!"
        )
        self.pharmacist.groups.add(self.pharmacist_group)

        self.patient = Patient.objects.create(
            first_name="Test",
            last_name="Patient",
            gender="MALE",
            phone="9876543210",
            email="patient@example.com"
        )

        self.category = MedicineCategory.objects.create(
            name="Pain Relief"
        )

        self.medicine = Medicine.objects.create(
            category=self.category,
            name="Paracetamol",
            generic_name="Paracetamol",
            medicine_code="MED001",
            manufacturer="Test Pharma",
            dosage_form="TABLET",
            strength="500mg",
            unit="tablet",
            reorder_level=10
        )

        self.client.force_authenticate(user=self.pharmacist)

    def test_pharmacist_can_list_medicine_categories(self):
        response = self.client.get("/api/pharmacy/categories/")

        self.assertEqual(response.status_code, 200)

    def test_pharmacist_can_list_medicines(self):
        response = self.client.get("/api/pharmacy/medicines/")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 1)
        self.assertEqual(len(response.data["results"]), 1)

    def test_pharmacist_can_view_inventory(self):
        response = self.client.get("/api/pharmacy/inventory/")

        self.assertEqual(response.status_code, 200)

    def test_pharmacist_can_view_dashboard(self):
        response = self.client.get("/api/pharmacy/dashboard/")

        self.assertEqual(response.status_code, 200)

    def test_patient_cannot_create_medicine(self):
        patient_user = User.objects.create_user(
            username="patient01",
            email="patient01@example.com",
            password="TestPassword123!"
        )

        patient_group, _ = Group.objects.get_or_create(
            name="Patient"
        )
        patient_user.groups.add(patient_group)

        self.client.force_authenticate(user=patient_user)

        response = self.client.post(
            "/api/pharmacy/medicines/",
            {
                "category": self.category.id,
                "name": "New Medicine",
                "generic_name": "New Medicine",
                "medicine_code": "MED002",
                "manufacturer": "Test Pharma",
                "dosage_form": "TABLET",
                "strength": "250mg",
                "unit": "tablet"
            },
            format="json"
        )

        self.assertEqual(response.status_code, 403)

    def test_stock_batch_can_be_created(self):
        batch = MedicineBatch.objects.create(
            medicine=self.medicine,
            manufacturer_batch_number="BATCH001",
            manufacture_date="2026-01-01",
            expiry_date="2028-01-01",
            quantity_received=100,
            quantity_available=100,
            purchase_price=Decimal("5.00"),
            selling_price=Decimal("8.00")
        )

        self.assertEqual(batch.quantity_available, 100)

    def test_stock_movement_records_correct_quantities(self):
        batch = MedicineBatch.objects.create(
            medicine=self.medicine,
            manufacturer_batch_number="BATCH002",
            manufacture_date="2026-01-01",
            expiry_date="2028-01-01",
            quantity_received=100,
            quantity_available=90,
            purchase_price=Decimal("5.00"),
            selling_price=Decimal("8.00")
        )

        movement = StockMovement.objects.create(
            medicine=self.medicine,
            batch=batch,
            movement_type="DISPENSE",
            quantity=-10,
            previous_quantity=100,
            new_quantity=90,
            performed_by=self.pharmacist,
            reference="TEST-DISPENSE",
            notes="Test stock deduction"
        )

        self.assertEqual(movement.previous_quantity, 100)
        self.assertEqual(movement.new_quantity, 90)
        self.assertEqual(movement.quantity, -10)

    def test_dispensing_uses_earliest_expiry_batch_first(self):
        from datetime import date, timedelta

        from apps.pharmacy.models import MedicineBatch

        today = date.today()

        earlier_batch = MedicineBatch.objects.create(
            medicine=self.medicine,
            manufacturer_batch_number="FEFO001",
            manufacture_date=today - timedelta(days=30),
            expiry_date=today + timedelta(days=60),
            quantity_received=10,
            quantity_available=10,
            purchase_price=Decimal("5.00"),
            selling_price=Decimal("8.00")
        )

        later_batch = MedicineBatch.objects.create(
            medicine=self.medicine,
            manufacturer_batch_number="FEFO002",
            manufacture_date=today - timedelta(days=10),
            expiry_date=today + timedelta(days=180),
            quantity_received=20,
            quantity_available=20,
            purchase_price=Decimal("5.00"),
            selling_price=Decimal("8.00")
        )

        response = self.client.post(
            "/api/pharmacy/dispenses/",
            {
                "patient": self.patient.id,
                "items": [
                    {
                        "medicine": self.medicine.id,
                        "quantity": 12
                    }
                ]
            },
            format="json"
        )

        self.assertEqual(response.status_code, 201)

        earlier_batch.refresh_from_db()
        later_batch.refresh_from_db()

        self.assertEqual(earlier_batch.quantity_available, 0)
        self.assertEqual(later_batch.quantity_available, 18)

    def test_insufficient_stock_does_not_partially_deduct_stock(self):
        from datetime import date, timedelta

        today = date.today()

        batch = MedicineBatch.objects.create(
            medicine=self.medicine,
            manufacturer_batch_number="ROLLBACK001",
            manufacture_date=today - timedelta(days=10),
            expiry_date=today + timedelta(days=180),
            quantity_received=5,
            quantity_available=5,
            purchase_price=Decimal("5.00"),
            selling_price=Decimal("8.00")
        )

        second_medicine = Medicine.objects.create(
            category=self.category,
            name="Cetirizine",
            generic_name="Cetirizine",
            medicine_code="MED003",
            manufacturer="Test Pharma",
            dosage_form="TABLET",
            strength="10mg",
            unit="tablet",
            reorder_level=5
        )

        response = self.client.post(
            "/api/pharmacy/dispenses/",
            {
                "patient": self.patient.id,
                "items": [
                    {
                        "medicine": self.medicine.id,
                        "quantity": 3
                    },
                    {
                        "medicine": second_medicine.id,
                        "quantity": 10
                    }
                ]
            },
            format="json"
        )

        self.assertEqual(response.status_code, 400)

        batch.refresh_from_db()

        self.assertEqual(batch.quantity_available, 5)

        self.assertFalse(
            MedicineDispense.objects.filter(
                patient=self.patient
            ).exists()
        )

        self.assertFalse(
            StockMovement.objects.filter(
                batch=batch,
                movement_type=StockMovement.MovementType.DISPENSE
            ).exists()
        )
