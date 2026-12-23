
from django.db import transaction
from django.db.models import Count, Q
from django.shortcuts import get_object_or_404
from django.utils import timezone

from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.patients.models import Patient
from apps.staff.models import DoctorProfile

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

from .serializers import (
    LabCategorySerializer,
    LabTestSerializer,
    LabOrderSerializer,
    LabOrderItemSerializer,
    LabSampleSerializer,
    LabSampleHistorySerializer,
    LabResultSerializer,
    LabResultVerificationSerializer,
)


# =========================================================
# HELPER FUNCTIONS
# =========================================================

def in_group(user, group_name):
    return user.groups.filter(name=group_name).exists()


def is_admin(user):
    return user.is_superuser or in_group(
        user, "Super Administrator"
    )


def is_lab_technician(user):
    return in_group(user, "Laboratory Technician")


def is_doctor(user):
    return in_group(user, "Doctor")


def is_patient(user):
    return in_group(user, "Patient")


def is_nurse(user):
    return in_group(user, "Nurse")


def get_patient_profile(user):
    return Patient.objects.filter(user=user).first()


def get_doctor_profile(user):
    return DoctorProfile.objects.filter(
        staff__user=user
    ).first()


def can_manage_lab(user):
    return is_admin(user) or is_lab_technician(user)


def can_view_all_lab_data(user):
    return (
        is_admin(user)
        or is_lab_technician(user)
        or is_nurse(user)
        or in_group(user, "Receptionist")
    )


def accessible_orders(user):
    queryset = LabOrder.objects.select_related(
        "patient",
        "doctor",
        "doctor__staff",
        "medical_record",
        "ordered_by",
    ).prefetch_related(
        "items__lab_test",
        "items__sample",
    )

    if is_admin(user) or is_lab_technician(user):
        return queryset

    if is_doctor(user):
        doctor = get_doctor_profile(user)

        if doctor:
            return queryset.filter(doctor=doctor)

        return queryset.none()

    if is_patient(user):
        patient = get_patient_profile(user)

        if patient:
            return queryset.filter(patient=patient)

        return queryset.none()

    if is_nurse(user) or in_group(user, "Receptionist"):
        return queryset

    return queryset.none()


def accessible_results(user):
    queryset = LabResult.objects.select_related(
        "sample",
        "sample__order_item",
        "sample__order_item__lab_order",
        "sample__order_item__lab_order__patient",
        "sample__order_item__lab_order__doctor",
        "entered_by",
    ).prefetch_related("verifications")

    if is_admin(user) or is_lab_technician(user):
        return queryset

    if is_doctor(user):
        doctor = get_doctor_profile(user)

        if doctor:
            return queryset.filter(
                sample__order_item__lab_order__doctor=doctor
            )

        return queryset.none()

    if is_patient(user):
        patient = get_patient_profile(user)

        if patient:
            return queryset.filter(
                sample__order_item__lab_order__patient=patient,
                sample__status=LabSample.Status.COMPLETED,
                verifications__status=(
                    LabResultVerification.Status.VERIFIED
                ),
            ).distinct()

        return queryset.none()

    return queryset.none()


# =========================================================
# 1. LAB CATEGORY APIs
# =========================================================

class LabCategoryListCreateView(generics.ListCreateAPIView):

    serializer_class = LabCategorySerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        queryset = LabCategory.objects.all()

        if not is_admin(self.request.user):
            queryset = queryset.filter(is_active=True)

        return queryset

    def get_permissions(self):
        if self.request.method == "POST":
            from .permissions import CanManageLabCatalogue
            return [CanManageLabCatalogue()]

        return super().get_permissions()


class LabCategoryDetailView(generics.RetrieveUpdateDestroyAPIView):

    serializer_class = LabCategorySerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        queryset = LabCategory.objects.all()

        if not is_admin(self.request.user):
            queryset = queryset.filter(is_active=True)

        return queryset

    def get_permissions(self):
        if self.request.method in ["PUT", "PATCH", "DELETE"]:
            from .permissions import CanManageLabCatalogue
            return [CanManageLabCatalogue()]

        return super().get_permissions()

    def perform_destroy(self, instance):
        instance.is_active = False
        instance.save(update_fields=["is_active", "updated_at"])


# =========================================================
# 2. LAB TEST APIs
# =========================================================

class LabTestListCreateView(generics.ListCreateAPIView):

    serializer_class = LabTestSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        queryset = LabTest.objects.select_related("category")

        if not is_admin(self.request.user):
            queryset = queryset.filter(
                is_active=True,
                category__is_active=True,
            )

        category_id = self.request.query_params.get("category")

        if category_id:
            queryset = queryset.filter(category_id=category_id)

        return queryset

    def get_permissions(self):
        if self.request.method == "POST":
            from .permissions import CanManageLabCatalogue
            return [CanManageLabCatalogue()]

        return super().get_permissions()


class LabTestDetailView(generics.RetrieveUpdateDestroyAPIView):

    serializer_class = LabTestSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        queryset = LabTest.objects.select_related("category")

        if not is_admin(self.request.user):
            queryset = queryset.filter(is_active=True)

        return queryset

    def get_permissions(self):
        if self.request.method in ["PUT", "PATCH", "DELETE"]:
            from .permissions import CanManageLabCatalogue
            return [CanManageLabCatalogue()]

        return super().get_permissions()

    def perform_destroy(self, instance):
        instance.is_active = False
        instance.save(update_fields=["is_active", "updated_at"])


# =========================================================
# 3. LAB ORDER APIs
# =========================================================

class LabOrderListCreateView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        orders = accessible_orders(request.user)

        serializer = LabOrderSerializer(
            orders,
            many=True,
            context={"request": request},
        )

        return Response(serializer.data)

    @transaction.atomic
    def post(self, request):

        user = request.user

        if not (is_admin(user) or is_doctor(user)):
            return Response(
                {"detail": "You are not allowed to create lab orders."},
                status=status.HTTP_403_FORBIDDEN,
            )

        data = request.data.copy()
        items_data = data.pop("items", [])

        if not isinstance(items_data, list) or not items_data:
            return Response(
                {"items": "At least one laboratory test is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if is_doctor(user):
            doctor = get_doctor_profile(user)

            if not doctor:
                return Response(
                    {"detail": "Doctor profile not found."},
                    status=status.HTTP_403_FORBIDDEN,
                )

            data["doctor"] = doctor.id

        patient_id = data.get("patient")

        patient = Patient.objects.filter(
            id=patient_id,
            is_active=True,
        ).first()

        if not patient:
            return Response(
                {"patient": "Valid active patient is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        doctor_id = data.get("doctor")

        doctor = DoctorProfile.objects.select_related(
            "staff",
            "staff__user",
        ).filter(
            id=doctor_id,
            staff__employment_status=(
                "ACTIVE"
            ),
        ).first()

        if not doctor:
            return Response(
                {"doctor": "Valid active doctor is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        medical_record_id = data.get("medical_record")

        if medical_record_id:
            from apps.medical_records.models import MedicalRecord

            record = MedicalRecord.objects.filter(
                id=medical_record_id,
                patient=patient,
                doctor=doctor,
            ).first()

            if not record:
                return Response(
                    {
                        "medical_record": (
                            "Medical record must belong to "
                            "the selected patient and doctor."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

        with transaction.atomic():

            order_data = {
                "patient": patient.id,
                "doctor": doctor.id,
                "medical_record": medical_record_id,
                "clinical_notes": data.get("clinical_notes", ""),
            }

            serializer = LabOrderSerializer(
                data=order_data,
                context={"request": request},
            )

            serializer.is_valid(raise_exception=True)

            order = serializer.save(
                ordered_by=user,
                status=LabOrder.Status.ORDERED,
            )

            created_items = []

            for item in items_data:

                test_id = (
                    item.get("lab_test")
                    if isinstance(item, dict)
                    else item
                )

                test = LabTest.objects.select_for_update().filter(
                    id=test_id,
                    is_active=True,
                    category__is_active=True,
                ).first()

                if not test:
                    transaction.set_rollback(True)

                    return Response(
                        {
                            "items": (
                                f"Laboratory test {test_id} "
                                "does not exist or is inactive."
                            )
                        },
                        status=status.HTTP_400_BAD_REQUEST,
                    )

                order_item = LabOrderItem.objects.create(
                    lab_order=order,
                    lab_test=test,
                    price_at_order=test.price,
                )

                created_items.append(order_item)

            result = LabOrderSerializer(
                order,
                context={"request": request},
            )

            return Response(
                result.data,
                status=status.HTTP_201_CREATED,
            )


class LabOrderDetailView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request, pk):

        order = get_object_or_404(
            accessible_orders(request.user),
            pk=pk,
        )

        serializer = LabOrderSerializer(
            order,
            context={"request": request},
        )

        return Response(serializer.data)

    @transaction.atomic
    def patch(self, request, pk):

        user = request.user

        if not is_admin(user):
            return Response(
                {"detail": "Only administrators can update lab orders."},
                status=status.HTTP_403_FORBIDDEN,
            )

        order = get_object_or_404(
            LabOrder.objects.select_for_update(),
            pk=pk,
        )

        if order.status in (
            LabOrder.Status.COMPLETED,
            LabOrder.Status.CANCELLED,
        ):
            return Response(
                {"detail": "This order can no longer be modified."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        allowed_fields = ["clinical_notes"]

        for field in allowed_fields:
            if field in request.data:
                setattr(order, field, request.data[field])

        order.save()

        return Response(
            LabOrderSerializer(order).data
        )


# =========================================================
# 4. LAB ORDER ITEM LIST API
# =========================================================

class LabOrderItemListView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request, order_id):

        order = get_object_or_404(
            accessible_orders(request.user),
            pk=order_id,
        )

        items = order.items.select_related("lab_test")

        serializer = LabOrderItemSerializer(
            items,
            many=True,
        )

        return Response(serializer.data)

# =========================================================
# HELPER: UPDATE ORDER STATUS
# =========================================================

def refresh_lab_order_status(order):
    items = order.items.all()

    if not items.exists():
        return

    if all(
        item.status in (
            LabOrderItem.Status.COMPLETED,
            LabOrderItem.Status.CANCELLED,
        )
        for item in items
    ):
        order.status = LabOrder.Status.COMPLETED

    elif items.filter(
        status=LabOrderItem.Status.PROCESSING
    ).exists():
        order.status = LabOrder.Status.PROCESSING

    elif items.filter(
        status=LabOrderItem.Status.SAMPLE_COLLECTED
    ).exists():
        order.status = LabOrder.Status.SAMPLE_COLLECTION

    order.save(update_fields=["status", "updated_at"])


# =========================================================
# HELPER: RECORD SAMPLE STATUS CHANGE
# =========================================================

def record_sample_status(sample, new_status, user, notes=""):
    previous_status = sample.status

    sample.status = new_status

    if new_status == LabSample.Status.RECEIVED:
        sample.received_at = timezone.now()

    sample.save()

    LabSampleHistory.objects.create(
        sample=sample,
        previous_status=previous_status,
        new_status=new_status,
        changed_by=user,
        notes=notes,
    )


# =========================================================
# 5. SAMPLE COLLECTION API
# =========================================================

class LabSampleCollectionView(APIView):

    permission_classes = [IsAuthenticated]

    @transaction.atomic
    def post(self, request, order_item_id):

        user = request.user

        if not (
            is_admin(user)
            or is_nurse(user)
            or is_lab_technician(user)
        ):
            return Response(
                {"detail": "You cannot collect laboratory samples."},
                status=status.HTTP_403_FORBIDDEN,
            )

        order_item = get_object_or_404(
            LabOrderItem.objects.select_for_update().select_related(
                "lab_order"
            ),
            pk=order_item_id,
        )

        if order_item.status in (
            LabOrderItem.Status.COMPLETED,
            LabOrderItem.Status.CANCELLED,
        ):
            return Response(
                {"detail": "This test is already completed or cancelled."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if hasattr(order_item, "sample"):
            return Response(
                {"detail": "A sample already exists for this test."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        sample = LabSample.objects.create(
            order_item=order_item,
            sample_type=order_item.lab_test.sample_type,
            status=LabSample.Status.COLLECTED,
            collected_by=user,
            collected_at=timezone.now(),
            notes=request.data.get("notes", ""),
        )

        order_item.status = LabOrderItem.Status.SAMPLE_COLLECTED
        order_item.save(update_fields=["status", "updated_at"])

        LabSampleHistory.objects.create(
            sample=sample,
            previous_status="",
            new_status=LabSample.Status.COLLECTED,
            changed_by=user,
            notes="Sample collected.",
        )

        order_item.lab_order.status = (
            LabOrder.Status.SAMPLE_COLLECTION
        )
        order_item.lab_order.save(
            update_fields=["status", "updated_at"]
        )

        return Response(
            LabSampleSerializer(sample).data,
            status=status.HTTP_201_CREATED,
        )


# =========================================================
# 6. SAMPLE PROCESSING AND STATUS API
# =========================================================

class LabSampleStatusUpdateView(APIView):

    permission_classes = [IsAuthenticated]

    @transaction.atomic
    def patch(self, request, sample_id):

        user = request.user

        if not (
            is_admin(user)
            or is_lab_technician(user)
        ):
            return Response(
                {"detail": "Only laboratory staff can process samples."},
                status=status.HTTP_403_FORBIDDEN,
            )

        sample = get_object_or_404(
            LabSample.objects.select_for_update().select_related(
                "order_item",
                "order_item__lab_order",
            ),
            pk=sample_id,
        )

        new_status = request.data.get("status")
        notes = request.data.get("notes", "").strip()
        rejection_reason = request.data.get(
            "rejection_reason", ""
        ).strip()

        allowed_transitions = {
            LabSample.Status.COLLECTED: [
                LabSample.Status.RECEIVED,
                LabSample.Status.REJECTED,
            ],
            LabSample.Status.RECEIVED: [
                LabSample.Status.PROCESSING,
                LabSample.Status.REJECTED,
            ],
            LabSample.Status.PROCESSING: [
                LabSample.Status.REJECTED,
            ],
        }

        if new_status not in allowed_transitions.get(
            sample.status, []
        ):
            return Response(
                {
                    "detail": (
                        f"Invalid transition from {sample.status} "
                        f"to {new_status}."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if new_status == LabSample.Status.REJECTED:
            if not rejection_reason:
                return Response(
                    {
                        "rejection_reason": (
                            "A rejection reason is required."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            sample.rejection_reason = rejection_reason
            sample.save(update_fields=[
                "rejection_reason",
                "updated_at",
            ])

            sample.order_item.status = (
                LabOrderItem.Status.CANCELLED
            )
            sample.order_item.save(
                update_fields=["status", "updated_at"]
            )

        elif new_status == LabSample.Status.PROCESSING:
            sample.order_item.status = (
                LabOrderItem.Status.PROCESSING
            )
            sample.order_item.save(
                update_fields=["status", "updated_at"]
            )

        record_sample_status(
            sample,
            new_status,
            user,
            notes or rejection_reason,
        )

        refresh_lab_order_status(sample.order_item.lab_order)

        return Response(
            LabSampleSerializer(sample).data
        )


# =========================================================
# 7. SAMPLE HISTORY API
# =========================================================

class LabSampleHistoryView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request, sample_id):

        sample = get_object_or_404(
            LabSample.objects.select_related(
                "order_item",
                "order_item__lab_order",
            ),
            pk=sample_id,
        )

        order = sample.order_item.lab_order

        if not accessible_orders(request.user).filter(
            pk=order.pk
        ).exists():
            return Response(
                {"detail": "You cannot access this sample history."},
                status=status.HTTP_403_FORBIDDEN,
            )

        history = sample.history.select_related("changed_by")

        serializer = LabSampleHistorySerializer(
            history,
            many=True,
        )

        return Response(serializer.data)


# =========================================================
# 8. LAB RESULT ENTRY API
# =========================================================

class LabResultCreateView(APIView):

    permission_classes = [IsAuthenticated]

    @transaction.atomic
    def post(self, request, sample_id):

        user = request.user

        if not can_manage_lab(user):
            return Response(
                {"detail": "You cannot enter laboratory results."},
                status=status.HTTP_403_FORBIDDEN,
            )

        sample = get_object_or_404(
            LabSample.objects.select_for_update().select_related(
                "order_item",
                "order_item__lab_test",
            ),
            pk=sample_id,
        )

        if sample.status != LabSample.Status.PROCESSING:
            return Response(
                {
                    "detail": (
                        "The sample must be in processing status "
                        "before entering a result."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if LabResult.objects.filter(sample=sample).exists():
            return Response(
                {"detail": "A result already exists for this sample."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        result_data = {
            "sample": sample.id,
            "result_value": request.data.get("result_value"),
            "unit": request.data.get("unit", ""),
            "reference_range": request.data.get(
                "reference_range",
                sample.order_item.lab_test.reference_range,
            ),
            "flag": request.data.get(
                "flag",
                LabResult.Flag.NORMAL,
            ),
            "technician_comments": request.data.get(
                "technician_comments",
                "",
            ),
        }

        serializer = LabResultSerializer(
            data=result_data,
            context={"request": request},
        )

        serializer.is_valid(raise_exception=True)

        result = serializer.save(entered_by=user)

        return Response(
            LabResultSerializer(result).data,
            status=status.HTTP_201_CREATED,
        )


# =========================================================
# 9. LAB RESULT LIST AND DETAIL APIs
# =========================================================

class LabResultListView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        results = accessible_results(request.user)

        serializer = LabResultSerializer(
            results,
            many=True,
        )

        return Response(serializer.data)


class LabResultDetailView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request, pk):

        result = get_object_or_404(
            accessible_results(request.user),
            pk=pk,
        )

        return Response(
            LabResultSerializer(result).data
        )


# =========================================================
# 10. LAB RESULT VERIFICATION API
# =========================================================

class LabResultVerificationView(APIView):

    permission_classes = [IsAuthenticated]

    @transaction.atomic
    def post(self, request, result_id):

        user = request.user

        if not (is_admin(user) or is_doctor(user)):
            return Response(
                {"detail": "You cannot verify laboratory results."},
                status=status.HTTP_403_FORBIDDEN,
            )

        result = get_object_or_404(
            LabResult.objects.select_for_update().select_related(
                "sample",
                "sample__order_item",
                "sample__order_item__lab_order",
                "sample__order_item__lab_order__doctor",
            ),
            pk=result_id,
        )

        order = result.sample.order_item.lab_order

        if is_doctor(user):
            doctor = get_doctor_profile(user)

            if not doctor or order.doctor_id != doctor.id:
                return Response(
                    {
                        "detail": (
                            "Doctors can only verify results "
                            "for their own orders."
                        )
                    },
                    status=status.HTTP_403_FORBIDDEN,
                )

        if result.verifications.filter(
            status=LabResultVerification.Status.VERIFIED
        ).exists():
            return Response(
                {"detail": "This result has already been verified."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        review_status = request.data.get("status")
        review_notes = request.data.get("review_notes", "").strip()

        if review_status not in (
            LabResultVerification.Status.VERIFIED,
            LabResultVerification.Status.REJECTED,
        ):
            return Response(
                {
                    "status": (
                        "Choose either VERIFIED or REJECTED."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if (
            review_status == LabResultVerification.Status.REJECTED
            and not review_notes
        ):
            return Response(
                {
                    "review_notes": (
                        "Review notes are required when rejecting a result."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        verification = LabResultVerification.objects.create(
            result=result,
            status=review_status,
            reviewed_by=user,
            review_notes=review_notes,
            reviewed_at=timezone.now(),
        )

        if review_status == LabResultVerification.Status.VERIFIED:

            record_sample_status(
                result.sample,
                LabSample.Status.COMPLETED,
                user,
                "Laboratory result verified.",
            )

            order_item = result.sample.order_item
            order_item.status = LabOrderItem.Status.COMPLETED
            order_item.save(
                update_fields=["status", "updated_at"]
            )

            refresh_lab_order_status(order)

        return Response(
            LabResultVerificationSerializer(
                verification
            ).data,
            status=status.HTTP_201_CREATED,
        )


# =========================================================
# 11. PATIENT RELEASED REPORTS
# =========================================================

class PatientLabReportsView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        patient = get_patient_profile(request.user)

        if not patient:
            return Response(
                {"detail": "Patient profile not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        results = accessible_results(request.user)

        serializer = LabResultSerializer(
            results,
            many=True,
        )

        return Response(serializer.data)

# =========================================================
# 12. LABORATORY SAMPLE LIST API
# =========================================================

class LabSampleListView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        orders = accessible_orders(request.user)

        samples = LabSample.objects.filter(
            order_item__lab_order__in=orders
        ).select_related(
            "order_item",
            "order_item__lab_test",
            "order_item__lab_order",
            "collected_by",
        )

        sample_status = request.query_params.get("status")

        if sample_status:
            samples = samples.filter(status=sample_status)

        serializer = LabSampleSerializer(
            samples,
            many=True,
        )

        return Response(serializer.data)


# =========================================================
# 13. LABORATORY DASHBOARD API
# =========================================================

class LabDashboardView(APIView):

    permission_classes = [IsAuthenticated]

    def get(self, request):

        user = request.user

        if not (
            is_admin(user)
            or is_lab_technician(user)
        ):
            return Response(
                {
                    "detail": (
                        "Only administrators and laboratory "
                        "technicians can access the lab dashboard."
                    )
                },
                status=status.HTTP_403_FORBIDDEN,
            )

        orders = LabOrder.objects.all()
        samples = LabSample.objects.all()
        results = LabResult.objects.all()

        today = timezone.localdate()

        data = {
            "total_orders": orders.count(),

            "today_orders": orders.filter(
                ordered_at__date=today
            ).count(),

            "pending_orders": orders.filter(
                status__in=[
                    LabOrder.Status.ORDERED,
                    LabOrder.Status.SAMPLE_COLLECTION,
                ]
            ).count(),

            "processing_orders": orders.filter(
                status=LabOrder.Status.PROCESSING
            ).count(),

            "completed_orders": orders.filter(
                status=LabOrder.Status.COMPLETED
            ).count(),

            "cancelled_orders": orders.filter(
                status=LabOrder.Status.CANCELLED
            ).count(),

            "pending_samples": samples.filter(
                status=LabSample.Status.PENDING
            ).count(),

            "collected_samples": samples.filter(
                status=LabSample.Status.COLLECTED
            ).count(),

            "received_samples": samples.filter(
                status=LabSample.Status.RECEIVED
            ).count(),

            "processing_samples": samples.filter(
                status=LabSample.Status.PROCESSING
            ).count(),

            "rejected_samples": samples.filter(
                status=LabSample.Status.REJECTED
            ).count(),

            "completed_samples": samples.filter(
                status=LabSample.Status.COMPLETED
            ).count(),

            "pending_verifications": LabResultVerification.objects.filter(
                status=LabResultVerification.Status.PENDING
            ).count(),

            "verified_results": LabResultVerification.objects.filter(
                status=LabResultVerification.Status.VERIFIED
            ).count(),

            "total_results": results.count(),
        }

        return Response(data)
