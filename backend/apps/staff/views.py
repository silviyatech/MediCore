from django.db import transaction
from django.db.models import Q
from rest_framework import generics, filters, status
from rest_framework.response import Response
from rest_framework.views import APIView
from django_filters.rest_framework import DjangoFilterBackend

from .models import (
    Department,
    Staff,
    DoctorProfile,
    StaffSchedule,
    StaffLeave,
)

from .serializers import (
    DepartmentSerializer,
    StaffSerializer,
    DoctorProfileSerializer,
    StaffScheduleSerializer,
    StaffLeaveSerializer,
)

from .permissions import (
    CanManageStaff,
    CanManageSchedules,
    CanManageLeave,
)


class DepartmentListCreateView(generics.ListCreateAPIView):
    queryset = Department.objects.filter(is_active=True)
    serializer_class = DepartmentSerializer
    permission_classes = [CanManageStaff]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ["name", "code"]
    ordering_fields = ["name", "created_at"]
    ordering = ["name"]


class DepartmentDetailView(generics.RetrieveUpdateAPIView):
    queryset = Department.objects.all()
    serializer_class = DepartmentSerializer
    permission_classes = [CanManageStaff]


class StaffListCreateView(generics.ListCreateAPIView):
    queryset = Staff.objects.select_related(
        "user", "department"
    ).prefetch_related("user__groups", "doctor_profile")
    serializer_class = StaffSerializer
    permission_classes = [CanManageStaff]
    filter_backends = [
        DjangoFilterBackend,
        filters.SearchFilter,
        filters.OrderingFilter,
    ]
    filterset_fields = [
        "department",
        "employment_type",
        "employment_status",
    ]
    search_fields = [
        "employee_id",
        "first_name",
        "last_name",
        "email",
        "designation",
    ]
    ordering_fields = [
        "first_name",
        "date_of_joining",
        "created_at",
    ]
    ordering = ["first_name"]


class StaffDetailView(generics.RetrieveUpdateAPIView):
    queryset = Staff.objects.select_related(
        "user", "department"
    ).prefetch_related("doctor_profile")
    serializer_class = StaffSerializer
    permission_classes = [CanManageStaff]


class DoctorProfileListCreateView(generics.ListCreateAPIView):
    queryset = DoctorProfile.objects.select_related(
        "staff", "staff__department"
    )
    serializer_class = DoctorProfileSerializer
    permission_classes = [CanManageStaff]
    filter_backends = [
        filters.SearchFilter,
        filters.OrderingFilter,
    ]
    search_fields = [
        "specialization",
        "qualifications",
        "license_number",
        "staff__first_name",
        "staff__last_name",
    ]
    ordering_fields = [
        "experience_years",
        "consultation_fee",
    ]


class DoctorProfileDetailView(generics.RetrieveUpdateAPIView):
    queryset = DoctorProfile.objects.select_related("staff")
    serializer_class = DoctorProfileSerializer
    permission_classes = [CanManageStaff]


class StaffScheduleListCreateView(generics.ListCreateAPIView):
    serializer_class = StaffScheduleSerializer
    permission_classes = [CanManageSchedules]
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = ["staff", "weekday", "is_available"]
    ordering_fields = ["weekday", "start_time"]

    def get_queryset(self):
        return StaffSchedule.objects.select_related(
            "staff"
        ).all()


class StaffScheduleDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = StaffSchedule.objects.select_related("staff")
    serializer_class = StaffScheduleSerializer
    permission_classes = [CanManageSchedules]


class StaffLeaveListCreateView(generics.ListCreateAPIView):
    serializer_class = StaffLeaveSerializer
    permission_classes = [CanManageLeave]
    filter_backends = [DjangoFilterBackend, filters.OrderingFilter]
    filterset_fields = ["staff", "leave_type", "status"]
    ordering_fields = ["start_date", "created_at"]
    ordering = ["-created_at"]

    def get_queryset(self):
        return StaffLeave.objects.select_related(
            "staff", "reviewed_by"
        ).all()


class StaffLeaveDetailView(generics.RetrieveAPIView):
    queryset = StaffLeave.objects.select_related(
        "staff", "reviewed_by"
    )
    serializer_class = StaffLeaveSerializer
    permission_classes = [CanManageLeave]


class StaffLeaveReviewView(APIView):
    permission_classes = [CanManageLeave]

    @transaction.atomic
    def post(self, request, pk):
        try:
            leave = StaffLeave.objects.select_for_update().get(pk=pk)
        except StaffLeave.DoesNotExist:
            return Response(
                {"detail": "Leave request not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        decision = request.data.get("status")
        remarks = request.data.get("review_remarks", "")

        if decision not in [
            StaffLeave.LeaveStatus.APPROVED,
            StaffLeave.LeaveStatus.REJECTED,
        ]:
            return Response(
                {"detail": "Status must be APPROVED or REJECTED."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if leave.status != StaffLeave.LeaveStatus.PENDING:
            return Response(
                {"detail": "This leave request has already been reviewed."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        leave.status = decision
        leave.reviewed_by = request.user
        leave.review_remarks = remarks

        leave.save(update_fields=[
            "status",
            "reviewed_by",
            "review_remarks",
            "updated_at",
        ])

        return Response(
            StaffLeaveSerializer(leave).data,
            status=status.HTTP_200_OK,
        )