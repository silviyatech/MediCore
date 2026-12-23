
from django.urls import path

from .views import (
    WardListCreateView,
    WardDetailView,
    RoomListCreateView,
    RoomDetailView,
    BedListCreateView,
    BedDetailView,
    BedAvailabilityView,
    InpatientBedDashboardView,
    InpatientAdmissionListCreateView,
    InpatientAdmissionDetailView,
    InpatientAdmissionStatusView,
    BedAllocationListCreateView,
    BedAllocationReleaseView,
    BedTransferListCreateView,
    BedTransferDetailView,
    InpatientDischargeView,
    InpatientStatusHistoryListView,
)


app_name = "inpatient"


urlpatterns = [

    # WARDS
    path(
        "wards/",
        WardListCreateView.as_view(),
        name="ward-list-create",
    ),
    path(
        "wards/<int:pk>/",
        WardDetailView.as_view(),
        name="ward-detail",
    ),

    # ROOMS
    path(
        "rooms/",
        RoomListCreateView.as_view(),
        name="room-list-create",
    ),
    path(
        "rooms/<int:pk>/",
        RoomDetailView.as_view(),
        name="room-detail",
    ),

    # BEDS
    path(
        "beds/",
        BedListCreateView.as_view(),
        name="bed-list-create",
    ),
    path(
        "beds/<int:pk>/",
        BedDetailView.as_view(),
        name="bed-detail",
    ),
    path(
        "beds/availability/",
        BedAvailabilityView.as_view(),
        name="bed-availability",
    ),
    path(
        "dashboard/",
        InpatientBedDashboardView.as_view(),
        name="inpatient-dashboard",
    ),

    # ADMISSIONS
    path(
        "admissions/",
        InpatientAdmissionListCreateView.as_view(),
        name="admission-list-create",
    ),
    path(
        "admissions/<int:pk>/",
        InpatientAdmissionDetailView.as_view(),
        name="admission-detail",
    ),
    path(
        "admissions/<int:admission_id>/status/",
        InpatientAdmissionStatusView.as_view(),
        name="admission-status",
    ),
    path(
        "admissions/<int:admission_id>/discharge/",
        InpatientDischargeView.as_view(),
        name="admission-discharge",
    ),

    # BED ALLOCATIONS
    path(
        "allocations/",
        BedAllocationListCreateView.as_view(),
        name="allocation-list-create",
    ),
    path(
        "allocations/<int:pk>/release/",
        BedAllocationReleaseView.as_view(),
        name="allocation-release",
    ),

    # BED TRANSFERS
    path(
        "transfers/",
        BedTransferListCreateView.as_view(),
        name="transfer-list-create",
    ),
    path(
        "transfers/<int:pk>/",
        BedTransferDetailView.as_view(),
        name="transfer-detail",
    ),

    # ADMISSION STATUS HISTORY
    path(
        "admissions/<int:admission_id>/history/",
        InpatientStatusHistoryListView.as_view(),
        name="admission-status-history",
    ),

]
