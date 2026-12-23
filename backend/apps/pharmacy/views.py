
from datetime import date

from django.db import transaction
from django.db.models import Sum, Q
from django.shortcuts import get_object_or_404
from django.utils import timezone

from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.patients.models import Patient
from apps.medical_records.models import Prescription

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

from .serializers import (
    MedicineCategorySerializer,
    MedicineSerializer,
    SupplierSerializer,
    PurchaseOrderSerializer,
    PurchaseOrderItemSerializer,
    MedicineBatchSerializer,
    StockMovementSerializer,
    MedicineDispenseSerializer,
    MedicineDispenseItemSerializer,
    PharmacyStockAlertSerializer,
)

from .permissions import (
    is_admin,
    is_pharmacist,
    can_manage_pharmacy,
    CanViewPharmacy,
    CanManageMedicineCatalogue,
    CanManageSuppliers,
    CanManagePurchases,
    CanManageInventory,
    CanDispenseMedicine,
    CanViewStockMovements,
)


# =========================================================
# HELPER FUNCTIONS
# =========================================================

def get_patient_profile(user):
    return Patient.objects.filter(user=user).first()


def get_accessible_dispenses(user):
    if is_admin(user) or is_pharmacist(user):
        return MedicineDispense.objects.select_related(
            "patient", "prescription", "dispensed_by"
        ).prefetch_related("items")

    if user.groups.filter(name="Patient").exists():
        patient = get_patient_profile(user)
        if patient:
            return MedicineDispense.objects.filter(
                patient=patient,
                status=MedicineDispense.Status.DISPENSED
            ).select_related("patient").prefetch_related("items")

    return MedicineDispense.objects.none()


def create_stock_movement(
    medicine,
    batch,
    movement_type,
    quantity,
    previous_quantity,
    new_quantity,
    user,
    reference="",
    notes=""
):
    return StockMovement.objects.create(
        medicine=medicine,
        batch=batch,
        movement_type=movement_type,
        quantity=quantity,
        previous_quantity=previous_quantity,
        new_quantity=new_quantity,
        performed_by=user,
        reference=reference,
        notes=notes,
    )


# =========================================================
# 1. MEDICINE CATEGORY
# =========================================================

class MedicineCategoryListCreateView(generics.ListCreateAPIView):
    serializer_class = MedicineCategorySerializer
    permission_classes = [IsAuthenticated, CanViewPharmacy]

    def get_queryset(self):
        queryset = MedicineCategory.objects.all()
        if not can_manage_pharmacy(self.request.user):
            queryset = queryset.filter(is_active=True)
        return queryset

    def get_permissions(self):
        if self.request.method == "POST":
            return [IsAuthenticated(), CanManageMedicineCatalogue()]
        return super().get_permissions()


class MedicineCategoryDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = MedicineCategorySerializer
    permission_classes = [IsAuthenticated, CanViewPharmacy]

    def get_queryset(self):
        return MedicineCategory.objects.all()

    def get_permissions(self):
        if self.request.method in ["PUT", "PATCH", "DELETE"]:
            return [IsAuthenticated(), CanManageMedicineCatalogue()]
        return super().get_permissions()

    def perform_destroy(self, instance):
        instance.is_active = False
        instance.save(update_fields=["is_active", "updated_at"])


# =========================================================
# 2. MEDICINE CATALOGUE
# =========================================================

class MedicineListCreateView(generics.ListCreateAPIView):
    serializer_class = MedicineSerializer
    permission_classes = [IsAuthenticated, CanViewPharmacy]

    def get_queryset(self):
        queryset = Medicine.objects.select_related("category")

        if not can_manage_pharmacy(self.request.user):
            queryset = queryset.filter(
                is_active=True,
                category__is_active=True
            )

        category_id = self.request.query_params.get("category")
        if category_id:
            queryset = queryset.filter(category_id=category_id)

        search = self.request.query_params.get("search")
        if search:
            queryset = queryset.filter(name__icontains=search)

        return queryset

    def get_permissions(self):
        if self.request.method == "POST":
            return [IsAuthenticated(), CanManageMedicineCatalogue()]
        return super().get_permissions()


class MedicineDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = MedicineSerializer
    permission_classes = [IsAuthenticated, CanViewPharmacy]

    def get_queryset(self):
        return Medicine.objects.select_related("category")

    def get_permissions(self):
        if self.request.method in ["PUT", "PATCH", "DELETE"]:
            return [IsAuthenticated(), CanManageMedicineCatalogue()]
        return super().get_permissions()

    def perform_destroy(self, instance):
        instance.is_active = False
        instance.save(update_fields=["is_active", "updated_at"])


# =========================================================
# 3. SUPPLIER MANAGEMENT
# =========================================================

class SupplierListCreateView(generics.ListCreateAPIView):
    serializer_class = SupplierSerializer
    permission_classes = [IsAuthenticated, CanManageSuppliers]
    queryset = Supplier.objects.all()


class SupplierDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = SupplierSerializer
    permission_classes = [IsAuthenticated, CanManageSuppliers]
    queryset = Supplier.objects.all()

    def perform_destroy(self, instance):
        instance.is_active = False
        instance.save(update_fields=["is_active", "updated_at"])


# =========================================================
# 4. PURCHASE ORDERS
# =========================================================

class PurchaseOrderListCreateView(APIView):
    permission_classes = [IsAuthenticated, CanManagePurchases]

    def get(self, request):
        orders = PurchaseOrder.objects.select_related(
            "supplier", "created_by"
        ).prefetch_related("items__medicine")

        supplier_id = request.query_params.get("supplier")
        if supplier_id:
            orders = orders.filter(supplier_id=supplier_id)

        order_status = request.query_params.get("status")
        if order_status:
            orders = orders.filter(status=order_status)

        return Response(
            PurchaseOrderSerializer(orders, many=True).data
        )

    @transaction.atomic
    def post(self, request):
        items_data = request.data.get("items", [])

        if not isinstance(items_data, list) or not items_data:
            return Response(
                {"items": "At least one purchase item is required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        serializer = PurchaseOrderSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        seen_medicines = set()
        validated_items = []

        for item in items_data:
            medicine_id = item.get("medicine")
            quantity = item.get("quantity_ordered")
            unit_cost = item.get("unit_cost")

            if not medicine_id or not quantity or unit_cost is None:
                return Response(
                    {"items": "Each item requires medicine, quantity_ordered and unit_cost."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            if medicine_id in seen_medicines:
                return Response(
                    {"items": "A medicine can appear only once per purchase order."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            seen_medicines.add(medicine_id)

            medicine = Medicine.objects.filter(
                pk=medicine_id,
                is_active=True
            ).first()

            if not medicine:
                return Response(
                    {"items": f"Active medicine {medicine_id} was not found."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            try:
                quantity = int(quantity)
                unit_cost = float(unit_cost)
                if quantity <= 0 or unit_cost < 0:
                    raise ValueError
            except (ValueError, TypeError):
                return Response(
                    {"items": "Quantity must be positive and cost cannot be negative."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            validated_items.append((medicine, quantity, unit_cost))

        order = serializer.save(
            created_by=request.user,
            status=PurchaseOrder.Status.ORDERED
        )

        for medicine, quantity, unit_cost in validated_items:
            PurchaseOrderItem.objects.create(
                purchase_order=order,
                medicine=medicine,
                quantity_ordered=quantity,
                unit_cost=unit_cost
            )

        return Response(
            PurchaseOrderSerializer(order).data,
            status=status.HTTP_201_CREATED
        )


class PurchaseOrderDetailView(generics.RetrieveAPIView):
    serializer_class = PurchaseOrderSerializer
    permission_classes = [IsAuthenticated, CanManagePurchases]
    queryset = PurchaseOrder.objects.select_related(
        "supplier", "created_by"
    ).prefetch_related("items__medicine")


class PurchaseOrderItemsView(generics.ListAPIView):
    serializer_class = PurchaseOrderItemSerializer
    permission_classes = [IsAuthenticated, CanManagePurchases]

    def get_queryset(self):
        return PurchaseOrderItem.objects.filter(
            purchase_order_id=self.kwargs["order_id"]
        ).select_related("medicine", "purchase_order")


# =========================================================
# 5. RECEIVE PURCHASE STOCK
# =========================================================

class ReceivePurchaseStockView(APIView):
    permission_classes = [IsAuthenticated, CanManageInventory]

    @transaction.atomic
    def post(self, request, order_item_id):
        order_item = get_object_or_404(
            PurchaseOrderItem.objects.select_for_update().select_related(
                "purchase_order", "medicine"
            ),
            pk=order_item_id
        )

        order = PurchaseOrder.objects.select_for_update().get(
            pk=order_item.purchase_order_id
        )

        if order.status in [
            PurchaseOrder.Status.CANCELLED,
            PurchaseOrder.Status.DRAFT,
            PurchaseOrder.Status.RECEIVED,
        ]:
            return Response(
                {"error": "This purchase order cannot receive stock."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            quantity = int(request.data.get("quantity"))
            selling_price = float(request.data.get("selling_price"))
            manufacturer_batch_number = str(
                request.data.get("manufacturer_batch_number", "")
            ).strip()
            expiry_date = date.fromisoformat(
                request.data.get("expiry_date", "")
            )
            manufacture_date_raw = request.data.get("manufacture_date")
            manufacture_date = (
                date.fromisoformat(manufacture_date_raw)
                if manufacture_date_raw else None
            )
        except (ValueError, TypeError):
            return Response(
                {"error": "Provide valid quantity, prices and dates."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if quantity <= 0 or not manufacturer_batch_number:
            return Response(
                {"error": "Quantity and manufacturer batch number are required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if expiry_date <= timezone.localdate():
            return Response(
                {"error": "Cannot receive an already expired batch."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if manufacture_date and manufacture_date >= expiry_date:
            return Response(
                {"error": "Manufacture date must be before expiry date."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if selling_price < float(order_item.unit_cost):
            return Response(
                {"error": "Selling price cannot be below purchase cost."},
                status=status.HTTP_400_BAD_REQUEST
            )

        remaining = order_item.quantity_ordered - order_item.quantity_received

        if quantity > remaining:
            return Response(
                {"error": f"Only {remaining} units remain to be received."},
                status=status.HTTP_400_BAD_REQUEST
            )

        batch = MedicineBatch.objects.create(
            medicine=order_item.medicine,
            purchase_order_item=order_item,
            manufacturer_batch_number=manufacturer_batch_number,
            manufacture_date=manufacture_date,
            expiry_date=expiry_date,
            quantity_received=quantity,
            quantity_available=quantity,
            purchase_price=order_item.unit_cost,
            selling_price=selling_price,
            status=MedicineBatch.Status.ACTIVE
        )

        order_item.quantity_received += quantity
        order_item.save(update_fields=["quantity_received"])

        previous_quantity = 0

        create_stock_movement(
            medicine=order_item.medicine,
            batch=batch,
            movement_type=StockMovement.MovementType.PURCHASE,
            quantity=quantity,
            previous_quantity=previous_quantity,
            new_quantity=quantity,
            user=request.user,
            reference=order.purchase_number,
            notes="Stock received against purchase order."
        )

        all_items = list(
            PurchaseOrderItem.objects.filter(
                purchase_order=order
            )
        )

        if all(
            item.quantity_received == item.quantity_ordered
            for item in all_items
        ):
            order.status = PurchaseOrder.Status.RECEIVED
        elif any(item.quantity_received > 0 for item in all_items):
            order.status = PurchaseOrder.Status.PARTIALLY_RECEIVED

        order.save(update_fields=["status", "updated_at"])

        return Response(
            {
                "message": "Stock received successfully.",
                "batch": MedicineBatchSerializer(batch).data,
                "purchase_order_status": order.status,
            },
            status=status.HTTP_201_CREATED
        )


# =========================================================
# 6. MEDICINE BATCHES AND INVENTORY
# =========================================================

class MedicineBatchListView(generics.ListAPIView):
    serializer_class = MedicineBatchSerializer
    permission_classes = [IsAuthenticated, CanViewPharmacy]

    def get_queryset(self):
        queryset = MedicineBatch.objects.select_related("medicine")

        if not can_manage_pharmacy(self.request.user):
            queryset = queryset.filter(
                status=MedicineBatch.Status.ACTIVE,
                expiry_date__gt=timezone.localdate(),
                quantity_available__gt=0
            )

        medicine_id = self.request.query_params.get("medicine")
        if medicine_id:
            queryset = queryset.filter(medicine_id=medicine_id)

        return queryset


class MedicineBatchDetailView(generics.RetrieveAPIView):
    serializer_class = MedicineBatchSerializer
    permission_classes = [IsAuthenticated, CanViewPharmacy]
    queryset = MedicineBatch.objects.select_related("medicine")


class InventorySummaryView(APIView):
    permission_classes = [IsAuthenticated, CanViewPharmacy]

    def get(self, request):
        medicines = Medicine.objects.filter(is_active=True)

        data = []

        for medicine in medicines:
            batches = MedicineBatch.objects.filter(
                medicine=medicine,
                status=MedicineBatch.Status.ACTIVE,
                expiry_date__gt=timezone.localdate()
            )

            total_stock = batches.aggregate(
                total=Sum("quantity_available")
            )["total"] or 0

            if can_manage_pharmacy(request.user):
                data.append({
                    "medicine_id": medicine.id,
                    "medicine_name": medicine.name,
                    "medicine_code": medicine.medicine_code,
                    "total_stock": total_stock,
                    "reorder_level": medicine.reorder_level,
                    "low_stock": total_stock <= medicine.reorder_level,
                })
            else:
                data.append({
                    "medicine_id": medicine.id,
                    "medicine_name": medicine.name,
                    "total_stock": total_stock,
                })

        return Response(data)


# =========================================================
# 7. MEDICINE DISPENSING – FEFO
# =========================================================


class MedicineDispenseListView(APIView):
    permission_classes = [IsAuthenticated, CanViewPharmacy]

    def get(self, request):
        dispenses = get_accessible_dispenses(request.user)
        return Response(
            MedicineDispenseSerializer(dispenses, many=True).data
        )

    @transaction.atomic
    def post(self, request):
        if not can_manage_pharmacy(request.user):
            return Response(
                {"error": "Only pharmacy staff can dispense medicines."},
                status=status.HTTP_403_FORBIDDEN
            )

        patient = get_object_or_404(
            Patient,
            pk=request.data.get("patient"),
            is_active=True
        )

        prescription_id = request.data.get("prescription")
        prescription = None

        if prescription_id:
            prescription = get_object_or_404(
                Prescription.objects.select_for_update().select_related(
                    "medical_record"
                ),
                pk=prescription_id
            )

            if prescription.medical_record.patient_id != patient.id:
                return Response(
                    {"error": "Prescription does not belong to this patient."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            if prescription.status != "ACTIVE":
                return Response(
                    {"error": "Only active prescriptions can be dispensed."},
                    status=status.HTTP_400_BAD_REQUEST
                )

        items_data = request.data.get("items", [])

        if not isinstance(items_data, list) or not items_data:
            return Response(
                {"items": "At least one medicine item is required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        requested = []
        seen_medicines = set()

        for item in items_data:
            try:
                medicine_id = int(item.get("medicine"))
                quantity = int(item.get("quantity"))
            except (TypeError, ValueError, AttributeError):
                return Response(
                    {"items": "Each item requires a valid medicine and quantity."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            if quantity <= 0 or medicine_id in seen_medicines:
                return Response(
                    {
                        "items": (
                            "Quantities must be positive and medicines "
                            "must not be duplicated."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            medicine = Medicine.objects.filter(
                pk=medicine_id,
                is_active=True
            ).first()

            if not medicine:
                return Response(
                    {"items": f"Active medicine {medicine_id} was not found."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            seen_medicines.add(medicine_id)
            requested.append((medicine, quantity))

        # Validate requested medicines against the prescription.
        if prescription:
            prescription_items = list(prescription.items.all())

            for medicine, quantity in requested:
                matching_items = [
                    item for item in prescription_items
                    if item.medicine_name.strip().casefold() in {
                        medicine.name.strip().casefold(),
                        medicine.generic_name.strip().casefold()
                        if medicine.generic_name else ""
                    }
                ]

                if not matching_items:
                    return Response(
                        {
                            "error": (
                                f"{medicine.name} is not included "
                                "in this prescription."
                            )
                        },
                        status=status.HTTP_400_BAD_REQUEST
                    )

                prescribed_quantity = sum(
                    item.quantity for item in matching_items
                )

                already_dispensed = (
                    MedicineDispenseItem.objects.filter(
                        dispense__prescription=prescription,
                        dispense__status=MedicineDispense.Status.DISPENSED,
                        medicine=medicine
                    ).aggregate(total=Sum("quantity"))["total"] or 0
                )

                remaining_prescribed = (
                    prescribed_quantity - already_dispensed
                )

                if quantity > remaining_prescribed:
                    return Response(
                        {
                            "error": (
                                f"Prescription allows only "
                                f"{remaining_prescribed} more units of "
                                f"{medicine.name}."
                            )
                        },
                        status=status.HTTP_400_BAD_REQUEST
                    )

        # Lock and validate ALL required batches before making changes.
        today = timezone.localdate()
        locked_batches_by_medicine = {}

        for medicine, quantity in sorted(
            requested, key=lambda item: item[0].id
        ):
            batches = list(
                MedicineBatch.objects.select_for_update().filter(
                    medicine=medicine,
                    status=MedicineBatch.Status.ACTIVE,
                    expiry_date__gt=today,
                    quantity_available__gt=0
                ).order_by("expiry_date", "received_at", "id")
            )

            available = sum(
                batch.quantity_available for batch in batches
            )

            if available < quantity:
                return Response(
                    {
                        "error": (
                            f"Insufficient stock for {medicine.name}. "
                            f"Available: {available}, requested: {quantity}."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            locked_batches_by_medicine[medicine.id] = batches

        # All validations passed. Now create the dispense.
        dispense = MedicineDispense.objects.create(
            patient=patient,
            prescription=prescription,
            dispensed_by=request.user,
            status=MedicineDispense.Status.PENDING,
            notes=request.data.get("notes", "")
        )

        # Deduct stock using FEFO: earliest expiry first.
        for medicine, quantity in requested:
            remaining = quantity
            batches = locked_batches_by_medicine[medicine.id]

            for batch in batches:
                if remaining == 0:
                    break

                previous_quantity = batch.quantity_available
                deducted = min(previous_quantity, remaining)

                batch.quantity_available -= deducted

                if batch.quantity_available == 0:
                    batch.status = MedicineBatch.Status.DEPLETED

                batch.save(update_fields=[
                    "quantity_available",
                    "status"
                ])

                MedicineDispenseItem.objects.create(
                    dispense=dispense,
                    medicine=medicine,
                    batch=batch,
                    quantity=deducted,
                    unit_price=batch.selling_price
                )

                create_stock_movement(
                    medicine=medicine,
                    batch=batch,
                    movement_type=StockMovement.MovementType.DISPENSE,
                    quantity=-deducted,
                    previous_quantity=previous_quantity,
                    new_quantity=batch.quantity_available,
                    user=request.user,
                    reference=dispense.dispense_number,
                    notes="Medicine dispensed using FEFO."
                )

                remaining -= deducted

        dispense.status = MedicineDispense.Status.DISPENSED
        dispense.dispensed_at = timezone.now()
        dispense.save(update_fields=["status", "dispensed_at"])

        return Response(
            MedicineDispenseSerializer(dispense).data,
            status=status.HTTP_201_CREATED
        )



# =========================================================
# 8. STOCK MOVEMENT HISTORY
# =========================================================

class StockMovementListView(generics.ListAPIView):
    serializer_class = StockMovementSerializer
    permission_classes = [IsAuthenticated, CanViewStockMovements]

    def get_queryset(self):
        queryset = StockMovement.objects.select_related(
            "medicine", "batch", "performed_by"
        )

        medicine_id = self.request.query_params.get("medicine")
        if medicine_id:
            queryset = queryset.filter(medicine_id=medicine_id)

        movement_type = self.request.query_params.get("type")
        if movement_type:
            queryset = queryset.filter(movement_type=movement_type)

        return queryset


# =========================================================
# 9. PHARMACY STOCK ALERTS
# =========================================================

class PharmacyStockAlertListView(generics.ListAPIView):
    serializer_class = PharmacyStockAlertSerializer
    permission_classes = [IsAuthenticated, CanManageInventory]

    def get_queryset(self):
        queryset = PharmacyStockAlert.objects.select_related(
            "medicine", "batch"
        )

        resolved = self.request.query_params.get("resolved")
        if resolved is not None:
            queryset = queryset.filter(
                is_resolved=resolved.lower() == "true"
            )

        return queryset


class ResolvePharmacyStockAlertView(APIView):
    permission_classes = [IsAuthenticated, CanManageInventory]

    def patch(self, request, pk):
        alert = get_object_or_404(
            PharmacyStockAlert,
            pk=pk
        )

        if alert.is_resolved:
            return Response(
                {"message": "Alert is already resolved."},
                status=status.HTTP_200_OK
            )

        alert.is_resolved = True
        alert.resolved_at = timezone.now()
        alert.save(update_fields=["is_resolved", "resolved_at"])

        return Response(
            PharmacyStockAlertSerializer(alert).data
        )


# =========================================================
# 10. PHARMACY DASHBOARD
# =========================================================

class PharmacyDashboardView(APIView):
    permission_classes = [IsAuthenticated, CanManageInventory]

    def get(self, request):
        today = timezone.localdate()

        active_batches = MedicineBatch.objects.filter(
            status=MedicineBatch.Status.ACTIVE,
            expiry_date__gt=today
        )

        stock_by_medicine = Medicine.objects.filter(
            is_active=True
        ).annotate(
            total_stock=Sum(
                "batches__quantity_available",
                filter=(
                    Q(batches__status=MedicineBatch.Status.ACTIVE)
                    & Q(batches__expiry_date__gt=today)
                )
            )
        )

        low_stock_count = 0
        for medicine in stock_by_medicine:
            if (medicine.total_stock or 0) <= medicine.reorder_level:
                low_stock_count += 1

        return Response({
            "total_medicines": Medicine.objects.filter(
                is_active=True
            ).count(),

            "total_suppliers": Supplier.objects.filter(
                is_active=True
            ).count(),

            "total_active_batches": active_batches.count(),

            "total_available_stock": active_batches.aggregate(
                total=Sum("quantity_available")
            )["total"] or 0,

            "low_stock_medicines": low_stock_count,

            "expired_batches": MedicineBatch.objects.filter(
                expiry_date__lte=today
            ).exclude(
                status=MedicineBatch.Status.QUARANTINED
            ).count(),

            "pending_purchase_orders": PurchaseOrder.objects.filter(
                status__in=[
                    PurchaseOrder.Status.ORDERED,
                    PurchaseOrder.Status.PARTIALLY_RECEIVED
                ]
            ).count(),

            "pending_alerts": PharmacyStockAlert.objects.filter(
                is_resolved=False
            ).count(),

            "today_dispenses": MedicineDispense.objects.filter(
                status=MedicineDispense.Status.DISPENSED,
                dispensed_at__date=today
            ).count(),
        })

class MedicineDispenseDetailView(APIView):
    permission_classes = [IsAuthenticated, CanViewPharmacy]

    def get(self, request, pk):
        dispense = get_object_or_404(
            get_accessible_dispenses(request.user),
            pk=pk
        )

        return Response(
            MedicineDispenseSerializer(dispense).data
        )    
