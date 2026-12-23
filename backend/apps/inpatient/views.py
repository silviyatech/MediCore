
from django.db import transaction
from django.db.models import Count, Q
from django.shortcuts import get_object_or_404
from django.utils import timezone

from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import (
    Ward,
    Room,
    Bed,
    InpatientAdmission,
    BedAllocation,
    BedTransfer,
    DischargeSummary,
    InpatientStatusHistory,
)

from .serializers import (
    WardSerializer,
    RoomSerializer,
    BedSerializer,
    InpatientAdmissionSerializer,
    BedAllocationSerializer,
    BedTransferSerializer,
    DischargeSummarySerializer,
    InpatientStatusHistorySerializer,
)

from .permissions import (
    CanViewInpatient,
    CanManageWardsAndRooms,
    CanManageBeds,
    CanManageAdmissions,
    CanManageBedAllocations,
    CanManageBedTransfers,
    CanManageDischarges,
)


# =========================================================
# HELPER FUNCTIONS
# =========================================================

ACTIVE_ADMISSION_STATUSES = [
    InpatientAdmission.AdmissionStatus.ADMITTED,
    InpatientAdmission.AdmissionStatus.UNDER_TREATMENT,
    InpatientAdmission.AdmissionStatus.DISCHARGE_PENDING,
]


def user_in_group(user, group_name):
    return user.groups.filter(name=group_name).exists()


def scope_admissions(queryset, user):
    """Restrict patients and doctors to their own admissions."""

    if user_in_group(user, "Patient"):
        return queryset.filter(patient__user=user)

    if user_in_group(user, "Doctor"):
        return queryset.filter(
            attending_doctor__staff__user=user
        )

    return queryset


def scope_allocations(queryset, user):
    if user_in_group(user, "Patient"):
        return queryset.filter(admission__patient__user=user)

    if user_in_group(user, "Doctor"):
        return queryset.filter(
            admission__attending_doctor__staff__user=user
        )

    return queryset


def scope_transfers(queryset, user):
    if user_in_group(user, "Patient"):
        return queryset.filter(admission__patient__user=user)

    if user_in_group(user, "Doctor"):
        return queryset.filter(
            admission__attending_doctor__staff__user=user
        )

    return queryset


# =========================================================
# 1. WARD VIEWS
# =========================================================

class WardListCreateView(generics.ListCreateAPIView):

    queryset = Ward.objects.all()
    serializer_class = WardSerializer
    permission_classes = [IsAuthenticated, CanViewInpatient]

    def get_permissions(self):
        if self.request.method == "POST":
            return [IsAuthenticated(), CanManageWardsAndRooms()]

        return super().get_permissions()


class WardDetailView(generics.RetrieveUpdateDestroyAPIView):

    queryset = Ward.objects.all()
    serializer_class = WardSerializer
    permission_classes = [IsAuthenticated, CanViewInpatient]

    def get_permissions(self):
        if self.request.method in ["PUT", "PATCH", "DELETE"]:
            return [IsAuthenticated(), CanManageWardsAndRooms()]

        return super().get_permissions()


# =========================================================
# 2. ROOM VIEWS
# =========================================================

class RoomListCreateView(generics.ListCreateAPIView):

    serializer_class = RoomSerializer
    permission_classes = [IsAuthenticated, CanViewInpatient]

    def get_queryset(self):
        queryset = Room.objects.select_related("ward")

        ward_id = self.request.query_params.get("ward")

        if ward_id:
            queryset = queryset.filter(ward_id=ward_id)

        return queryset

    def get_permissions(self):
        if self.request.method == "POST":
            return [IsAuthenticated(), CanManageWardsAndRooms()]

        return super().get_permissions()


class RoomDetailView(generics.RetrieveUpdateDestroyAPIView):

    queryset = Room.objects.select_related("ward")
    serializer_class = RoomSerializer
    permission_classes = [IsAuthenticated, CanViewInpatient]

    def get_permissions(self):
        if self.request.method in ["PUT", "PATCH", "DELETE"]:
            return [IsAuthenticated(), CanManageWardsAndRooms()]

        return super().get_permissions()


# =========================================================
# 3. BED VIEWS
# =========================================================

class BedListCreateView(generics.ListCreateAPIView):

    serializer_class = BedSerializer
    permission_classes = [IsAuthenticated, CanViewInpatient]

    def get_queryset(self):
        queryset = Bed.objects.select_related(
            "room",
            "room__ward",
        )

        room_id = self.request.query_params.get("room")
        ward_id = self.request.query_params.get("ward")
        bed_status = self.request.query_params.get("status")

        if room_id:
            queryset = queryset.filter(room_id=room_id)

        if ward_id:
            queryset = queryset.filter(room__ward_id=ward_id)

        if bed_status:
            queryset = queryset.filter(status=bed_status)

        return queryset

    def get_permissions(self):
        if self.request.method == "POST":
            return [IsAuthenticated(), CanManageBeds()]

        return super().get_permissions()


class BedDetailView(generics.RetrieveUpdateDestroyAPIView):

    queryset = Bed.objects.select_related(
        "room",
        "room__ward",
    )

    serializer_class = BedSerializer
    permission_classes = [IsAuthenticated, CanViewInpatient]

    def get_permissions(self):
        if self.request.method in ["PUT", "PATCH", "DELETE"]:
            return [IsAuthenticated(), CanManageBeds()]

        return super().get_permissions()

    def perform_destroy(self, instance):
        # Preserve historical allocation records.
        instance.is_active = False
        instance.status = Bed.BedStatus.INACTIVE

        instance.save(
            update_fields=[
                "is_active",
                "status",
                "updated_at",
            ]
        )


# =========================================================
# 4. BED AVAILABILITY
# =========================================================

class BedAvailabilityView(APIView):

    permission_classes = [IsAuthenticated, CanViewInpatient]

    def get(self, request):

        queryset = Bed.objects.filter(
            is_active=True,
            status=Bed.BedStatus.AVAILABLE,
            room__is_active=True,
            room__ward__is_active=True,
        ).select_related(
            "room",
            "room__ward",
        )

        ward_id = request.query_params.get("ward")

        if ward_id:
            queryset = queryset.filter(room__ward_id=ward_id)

        return Response({
            "available_bed_count": queryset.count(),
            "beds": BedSerializer(queryset, many=True).data,
        })


# =========================================================
# 5. INPATIENT BED DASHBOARD
# =========================================================

class InpatientBedDashboardView(APIView):

    permission_classes = [IsAuthenticated, CanViewInpatient]

    def get(self, request):

        beds = Bed.objects.filter(
            is_active=True,
            room__is_active=True,
            room__ward__is_active=True,
        )

        bed_summary = beds.aggregate(
            available=Count(
                "id",
                filter=Q(status=Bed.BedStatus.AVAILABLE),
            ),
            occupied=Count(
                "id",
                filter=Q(status=Bed.BedStatus.OCCUPIED),
            ),
            reserved=Count(
                "id",
                filter=Q(status=Bed.BedStatus.RESERVED),
            ),
            maintenance=Count(
                "id",
                filter=Q(status=Bed.BedStatus.MAINTENANCE),
            ),
        )

        active_admissions = InpatientAdmission.objects.filter(
            admission_status__in=ACTIVE_ADMISSION_STATUSES
        ).count()

        return Response({
            "total_beds": beds.count(),
            "available_beds": bed_summary["available"],
            "occupied_beds": bed_summary["occupied"],
            "reserved_beds": bed_summary["reserved"],
            "maintenance_beds": bed_summary["maintenance"],
            "active_admissions": active_admissions,
        })


# =========================================================
# 6. INPATIENT ADMISSION VIEWS
# =========================================================

class InpatientAdmissionListCreateView(generics.ListCreateAPIView):

    serializer_class = InpatientAdmissionSerializer
    permission_classes = [IsAuthenticated, CanViewInpatient]

    def get_queryset(self):
        queryset = InpatientAdmission.objects.select_related(
            "patient",
            "attending_doctor",
            "attending_doctor__staff",
            "admitted_by",
            "discharged_by",
        )

        queryset = scope_admissions(queryset, self.request.user)

        admission_status = self.request.query_params.get("status")

        if admission_status:
            queryset = queryset.filter(
                admission_status=admission_status
            )

        return queryset

    def get_permissions(self):
        if self.request.method == "POST":
            return [IsAuthenticated(), CanManageAdmissions()]

        return super().get_permissions()

    def create(self, request, *args, **kwargs):

        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        patient = serializer.validated_data["patient"]

        with transaction.atomic():

            # Serialize admission creation for the same patient.
            type(patient).objects.select_for_update().get(
                pk=patient.pk
            )

            existing_admission = InpatientAdmission.objects.filter(
                patient=patient,
                admission_status__in=ACTIVE_ADMISSION_STATUSES,
            ).exists()

            if existing_admission:
                return Response(
                    {
                        "detail": (
                            "Patient already has an active inpatient admission."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            # Initial admission status is controlled by the system.
            admission = serializer.save(
                admitted_by=request.user,
                admission_status=InpatientAdmission.AdmissionStatus.ADMITTED,
            )

            InpatientStatusHistory.objects.create(
                admission=admission,
                previous_status="",
                new_status=admission.admission_status,
                changed_by=request.user,
                notes="Initial patient admission.",
            )

        return Response(
            InpatientAdmissionSerializer(admission).data,
            status=status.HTTP_201_CREATED,
        )


class InpatientAdmissionDetailView(generics.RetrieveUpdateAPIView):

    serializer_class = InpatientAdmissionSerializer
    permission_classes = [IsAuthenticated, CanViewInpatient]

    def get_queryset(self):
        queryset = InpatientAdmission.objects.select_related(
            "patient",
            "attending_doctor",
            "attending_doctor__staff",
            "admitted_by",
            "discharged_by",
        )

        return scope_admissions(queryset, self.request.user)

    def get_permissions(self):
        if self.request.method in ["PUT", "PATCH"]:
            return [IsAuthenticated(), CanManageAdmissions()]

        return super().get_permissions()

    def update(self, request, *args, **kwargs):

        # Status changes must go through the dedicated transition endpoint.
        if "admission_status" in request.data:
            return Response(
                {
                    "detail": (
                        "Use the admission status transition endpoint "
                        "to change admission status."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        return super().update(request, *args, **kwargs)


# =========================================================
# 7. ADMISSION STATUS TRANSITIONS
# =========================================================

class InpatientAdmissionStatusView(APIView):

    permission_classes = [IsAuthenticated, CanManageAdmissions]

    ALLOWED_TRANSITIONS = {
        InpatientAdmission.AdmissionStatus.ADMITTED: [
            InpatientAdmission.AdmissionStatus.UNDER_TREATMENT,
            InpatientAdmission.AdmissionStatus.DISCHARGE_PENDING,
            InpatientAdmission.AdmissionStatus.CANCELLED,
        ],
        InpatientAdmission.AdmissionStatus.UNDER_TREATMENT: [
            InpatientAdmission.AdmissionStatus.DISCHARGE_PENDING,
        ],
        InpatientAdmission.AdmissionStatus.DISCHARGE_PENDING: [
            InpatientAdmission.AdmissionStatus.UNDER_TREATMENT,
        ],
    }

    def post(self, request, admission_id):

        new_status = request.data.get("admission_status")
        notes = request.data.get("notes", "")

        valid_statuses = [
            choice[0]
            for choice in InpatientAdmission.AdmissionStatus.choices
        ]

        if new_status not in valid_statuses:
            return Response(
                {"detail": "Invalid admission status."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        with transaction.atomic():

            admission = get_object_or_404(
                InpatientAdmission.objects.select_for_update(),
                pk=admission_id,
            )

            previous_status = admission.admission_status

            allowed = self.ALLOWED_TRANSITIONS.get(
                previous_status,
                [],
            )

            if new_status not in allowed:
                return Response(
                    {
                        "detail": (
                            f"Transition from {previous_status} "
                            f"to {new_status} is not allowed."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            if new_status == InpatientAdmission.AdmissionStatus.CANCELLED:
                has_active_allocation = admission.bed_allocations.filter(
                    allocation_status=BedAllocation.AllocationStatus.ACTIVE
                ).exists()

                if has_active_allocation:
                    return Response(
                        {
                            "detail": (
                                "Release the active bed allocation "
                                "before cancelling the admission."
                            )
                        },
                        status=status.HTTP_400_BAD_REQUEST,
                    )

            admission.admission_status = new_status
            admission.save(
                update_fields=[
                    "admission_status",
                    "updated_at",
                ]
            )

            InpatientStatusHistory.objects.create(
                admission=admission,
                previous_status=previous_status,
                new_status=new_status,
                changed_by=request.user,
                notes=notes,
            )

        return Response(
            {
                "detail": "Admission status updated successfully.",
                "admission": InpatientAdmissionSerializer(admission).data,
            },
            status=status.HTTP_200_OK,
        )


# =========================================================
# 8. BED ALLOCATION VIEWS
# =========================================================

class BedAllocationListCreateView(generics.ListCreateAPIView):

    serializer_class = BedAllocationSerializer
    permission_classes = [IsAuthenticated, CanViewInpatient]

    def get_queryset(self):
        queryset = BedAllocation.objects.select_related(
            "admission",
            "admission__patient",
            "bed",
            "bed__room",
            "bed__room__ward",
            "allocated_by",
        )

        queryset = scope_allocations(queryset, self.request.user)

        admission_id = self.request.query_params.get("admission")
        bed_id = self.request.query_params.get("bed")
        allocation_status = self.request.query_params.get("status")

        if admission_id:
            queryset = queryset.filter(admission_id=admission_id)

        if bed_id:
            queryset = queryset.filter(bed_id=bed_id)

        if allocation_status:
            queryset = queryset.filter(
                allocation_status=allocation_status
            )

        return queryset

    def get_permissions(self):
        if self.request.method == "POST":
            return [IsAuthenticated(), CanManageBedAllocations()]

        return super().get_permissions()

    def create(self, request, *args, **kwargs):

        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        admission = serializer.validated_data["admission"]
        bed = serializer.validated_data["bed"]

        with transaction.atomic():

            locked_admission = (
                InpatientAdmission.objects
                .select_for_update()
                .get(pk=admission.pk)
            )

            locked_bed = (
                Bed.objects
                .select_for_update()
                .select_related("room", "room__ward")
                .get(pk=bed.pk)
            )

            if locked_admission.admission_status not in [
                InpatientAdmission.AdmissionStatus.ADMITTED,
                InpatientAdmission.AdmissionStatus.UNDER_TREATMENT,
            ]:
                return Response(
                    {"detail": "Admission is not eligible for bed allocation."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            if (
                not locked_bed.is_active
                or not locked_bed.room.is_active
                or not locked_bed.room.ward.is_active
            ):
                return Response(
                    {"detail": "Bed, room or ward is inactive."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            if locked_bed.status != Bed.BedStatus.AVAILABLE:
                return Response(
                    {"detail": "Selected bed is not available."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            bed_already_allocated = BedAllocation.objects.filter(
                bed=locked_bed,
                allocation_status=BedAllocation.AllocationStatus.ACTIVE,
            ).exists()

            admission_already_allocated = BedAllocation.objects.filter(
                admission=locked_admission,
                allocation_status=BedAllocation.AllocationStatus.ACTIVE,
            ).exists()

            if bed_already_allocated or admission_already_allocated:
                return Response(
                    {
                        "detail": (
                            "Bed or admission already has an active allocation."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            allocation = serializer.save(
                allocated_by=request.user,
                allocation_status=BedAllocation.AllocationStatus.ACTIVE,
            )

            locked_bed.status = Bed.BedStatus.OCCUPIED
            locked_bed.save(
                update_fields=["status", "updated_at"]
            )

        return Response(
            BedAllocationSerializer(allocation).data,
            status=status.HTTP_201_CREATED,
        )


# =========================================================
# 9. RELEASE BED ALLOCATION
# =========================================================

class BedAllocationReleaseView(APIView):

    permission_classes = [
        IsAuthenticated,
        CanManageBedAllocations,
    ]

    def post(self, request, pk):

        # First read the related IDs, then lock in a consistent order.
        initial_allocation = get_object_or_404(
            BedAllocation.objects.only(
                "id",
                "admission_id",
                "bed_id",
            ),
            pk=pk,
        )

        with transaction.atomic():

            InpatientAdmission.objects.select_for_update().get(
                pk=initial_allocation.admission_id
            )

            bed = Bed.objects.select_for_update().get(
                pk=initial_allocation.bed_id
            )

            allocation = get_object_or_404(
                BedAllocation.objects.select_for_update(),
                pk=pk,
            )

            if allocation.allocation_status != (
                BedAllocation.AllocationStatus.ACTIVE
            ):
                return Response(
                    {"detail": "Allocation is not active."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            if bed.status != Bed.BedStatus.OCCUPIED:
                return Response(
                    {"detail": "Bed is not marked as occupied."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            allocation.allocation_status = (
                BedAllocation.AllocationStatus.RELEASED
            )
            allocation.released_at = timezone.now()
            allocation.release_notes = request.data.get(
                "release_notes",
                "",
            )

            allocation.save(
                update_fields=[
                    "allocation_status",
                    "released_at",
                    "release_notes",
                ]
            )

            bed.status = Bed.BedStatus.AVAILABLE
            bed.save(update_fields=["status", "updated_at"])

        return Response(
            {
                "detail": "Bed allocation released successfully.",
                "allocation": BedAllocationSerializer(allocation).data,
            },
            status=status.HTTP_200_OK,
        )


# =========================================================
# 10. BED TRANSFER VIEWS
# =========================================================

class BedTransferListCreateView(generics.ListCreateAPIView):

    serializer_class = BedTransferSerializer
    permission_classes = [IsAuthenticated, CanViewInpatient]

    def get_queryset(self):
        queryset = BedTransfer.objects.select_related(
            "admission",
            "admission__patient",
            "from_bed",
            "to_bed",
            "requested_by",
            "approved_by",
        )

        queryset = scope_transfers(queryset, self.request.user)

        admission_id = self.request.query_params.get("admission")
        transfer_status = self.request.query_params.get("status")

        if admission_id:
            queryset = queryset.filter(admission_id=admission_id)

        if transfer_status:
            queryset = queryset.filter(
                transfer_status=transfer_status
            )

        return queryset.order_by("-requested_at")

    def get_permissions(self):
        if self.request.method == "POST":
            return [IsAuthenticated(), CanManageBedTransfers()]

        return super().get_permissions()

    def create(self, request, *args, **kwargs):

        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        admission_id = serializer.validated_data["admission"].pk
        from_bed_id = serializer.validated_data["from_bed"].pk
        to_bed_id = serializer.validated_data["to_bed"].pk

        with transaction.atomic():

            admission = get_object_or_404(
                InpatientAdmission.objects.select_for_update(),
                pk=admission_id,
            )

            if admission.admission_status not in [
                InpatientAdmission.AdmissionStatus.ADMITTED,
                InpatientAdmission.AdmissionStatus.UNDER_TREATMENT,
            ]:
                return Response(
                    {"detail": "This admission cannot be transferred."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            locked_beds = list(
                Bed.objects.select_for_update()
                .select_related("room", "room__ward")
                .filter(pk__in=[from_bed_id, to_bed_id])
                .order_by("pk")
            )

            beds = {bed.pk: bed for bed in locked_beds}

            if from_bed_id not in beds or to_bed_id not in beds:
                return Response(
                    {"detail": "Source or destination bed was not found."},
                    status=status.HTTP_404_NOT_FOUND,
                )

            from_bed = beds[from_bed_id]
            to_bed = beds[to_bed_id]

            active_allocation = (
                BedAllocation.objects.select_for_update()
                .filter(
                    admission=admission,
                    bed=from_bed,
                    allocation_status=BedAllocation.AllocationStatus.ACTIVE,
                )
                .first()
            )

            if not active_allocation:
                return Response(
                    {
                        "detail": (
                            "The source bed is not actively allocated "
                            "to this admission."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            if from_bed.status != Bed.BedStatus.OCCUPIED:
                return Response(
                    {"detail": "Source bed is not marked as occupied."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            if (
                not to_bed.is_active
                or not to_bed.room.is_active
                or not to_bed.room.ward.is_active
                or to_bed.status != Bed.BedStatus.AVAILABLE
            ):
                return Response(
                    {"detail": "Destination bed is not available."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            destination_has_allocation = BedAllocation.objects.filter(
                bed=to_bed,
                allocation_status=BedAllocation.AllocationStatus.ACTIVE,
            ).exists()

            if destination_has_allocation:
                return Response(
                    {
                        "detail": (
                            "Destination bed already has an active allocation."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            now = timezone.now()

            transfer = serializer.save(
                transfer_status=BedTransfer.TransferStatus.COMPLETED,
                requested_by=request.user,
                approved_by=request.user,
                completed_at=now,
            )

            active_allocation.allocation_status = (
                BedAllocation.AllocationStatus.TRANSFERRED
            )
            active_allocation.released_at = now
            active_allocation.release_notes = (
                f"Transferred to bed {to_bed.bed_number}."
            )

            active_allocation.save(
                update_fields=[
                    "allocation_status",
                    "released_at",
                    "release_notes",
                ]
            )

            from_bed.status = Bed.BedStatus.AVAILABLE
            from_bed.save(update_fields=["status", "updated_at"])

            BedAllocation.objects.create(
                admission=admission,
                bed=to_bed,
                allocation_status=BedAllocation.AllocationStatus.ACTIVE,
                allocated_by=request.user,
            )

            to_bed.status = Bed.BedStatus.OCCUPIED
            to_bed.save(update_fields=["status", "updated_at"])

        return Response(
            BedTransferSerializer(transfer).data,
            status=status.HTTP_201_CREATED,
        )


class BedTransferDetailView(generics.RetrieveAPIView):

    serializer_class = BedTransferSerializer
    permission_classes = [IsAuthenticated, CanViewInpatient]

    def get_queryset(self):
        queryset = BedTransfer.objects.select_related(
            "admission",
            "admission__patient",
            "from_bed",
            "to_bed",
            "requested_by",
            "approved_by",
        )

        return scope_transfers(queryset, self.request.user)


# =========================================================
# 11. INPATIENT DISCHARGE
# =========================================================

class InpatientDischargeView(APIView):

    permission_classes = [
        IsAuthenticated,
        CanManageDischarges,
    ]

    def post(self, request, admission_id):

        with transaction.atomic():

            admission = get_object_or_404(
                InpatientAdmission.objects.select_for_update(),
                pk=admission_id,
            )

            if admission.admission_status not in [
                InpatientAdmission.AdmissionStatus.ADMITTED,
                InpatientAdmission.AdmissionStatus.UNDER_TREATMENT,
                InpatientAdmission.AdmissionStatus.DISCHARGE_PENDING,
            ]:
                return Response(
                    {"detail": "This admission cannot be discharged."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            if DischargeSummary.objects.filter(
                admission=admission
            ).exists():
                return Response(
                    {"detail": "A discharge summary already exists."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            # Force the admission ID from the URL.
            discharge_data = request.data.copy()
            discharge_data["admission"] = admission.pk

            serializer = DischargeSummarySerializer(
                data=discharge_data,
                context={"request": request},
            )
            serializer.is_valid(raise_exception=True)

            active_allocation = (
                BedAllocation.objects.filter(
                    admission=admission,
                    allocation_status=BedAllocation.AllocationStatus.ACTIVE,
                )
                .only("id", "bed_id")
                .first()
            )

            bed = None

            if active_allocation:
                bed = Bed.objects.select_for_update().get(
                    pk=active_allocation.bed_id
                )

                active_allocation = (
                    BedAllocation.objects.select_for_update()
                    .get(pk=active_allocation.pk)
                )

                active_allocation.allocation_status = (
                    BedAllocation.AllocationStatus.RELEASED
                )
                active_allocation.released_at = timezone.now()
                active_allocation.release_notes = "Patient discharged."

                active_allocation.save(
                    update_fields=[
                        "allocation_status",
                        "released_at",
                        "release_notes",
                    ]
                )

                bed.status = Bed.BedStatus.AVAILABLE
                bed.save(update_fields=["status", "updated_at"])

            summary = serializer.save(admission=admission)

            previous_status = admission.admission_status

            admission.admission_status = (
                InpatientAdmission.AdmissionStatus.DISCHARGED
            )
            admission.actual_discharge_date = timezone.now()
            admission.discharged_by = request.user

            admission.save(
                update_fields=[
                    "admission_status",
                    "actual_discharge_date",
                    "discharged_by",
                    "updated_at",
                ]
            )

            InpatientStatusHistory.objects.create(
                admission=admission,
                previous_status=previous_status,
                new_status=admission.admission_status,
                changed_by=request.user,
                notes="Patient discharged.",
            )

        return Response(
            {
                "detail": "Patient discharged successfully.",
                "admission": InpatientAdmissionSerializer(admission).data,
                "discharge_summary": DischargeSummarySerializer(summary).data,
            },
            status=status.HTTP_201_CREATED,
        )


# =========================================================
# 12. INPATIENT STATUS HISTORY
# =========================================================


class InpatientStatusHistoryListView(generics.ListAPIView):

    serializer_class = InpatientStatusHistorySerializer
    permission_classes = [IsAuthenticated, CanViewInpatient]

    def get_queryset(self):
        queryset = InpatientStatusHistory.objects.select_related(
            "admission",
            "admission__patient",
            "admission__attending_doctor",
            "admission__attending_doctor__staff",
            "changed_by",
        ).filter(
            admission_id=self.kwargs["admission_id"]
        )

        user = self.request.user

        if user_in_group(user, "Patient"):
            queryset = queryset.filter(
                admission__patient__user=user
            )

        elif user_in_group(user, "Doctor"):
            queryset = queryset.filter(
                admission__attending_doctor__staff__user=user
            )

        return queryset
