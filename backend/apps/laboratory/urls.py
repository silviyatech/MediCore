
from django.urls import path

from .views import (
    LabCategoryListCreateView,
    LabCategoryDetailView,
    LabTestListCreateView,
    LabTestDetailView,
    LabOrderListCreateView,
    LabOrderDetailView,
    LabOrderItemListView,
    LabSampleCollectionView,
    LabSampleStatusUpdateView,
    LabSampleHistoryView,
    LabResultCreateView,
    LabResultListView,
    LabResultDetailView,
    LabResultVerificationView,
    PatientLabReportsView,
    LabSampleListView,
    LabDashboardView,
)

urlpatterns = [
    # Laboratory categories
    path("categories/", LabCategoryListCreateView.as_view(), name="lab-category-list-create"),
    path("categories/<int:pk>/", LabCategoryDetailView.as_view(), name="lab-category-detail"),

    # Laboratory tests
    path("tests/", LabTestListCreateView.as_view(), name="lab-test-list-create"),
    path("tests/<int:pk>/", LabTestDetailView.as_view(), name="lab-test-detail"),

    # Laboratory orders
    path("orders/", LabOrderListCreateView.as_view(), name="lab-order-list-create"),
    path("orders/<int:pk>/", LabOrderDetailView.as_view(), name="lab-order-detail"),
    path("orders/<int:order_id>/items/", LabOrderItemListView.as_view(), name="lab-order-items"),

    # Sample collection and processing
    path("order-items/<int:order_item_id>/collect-sample/", LabSampleCollectionView.as_view(), name="lab-sample-collect"),
    path("samples/", LabSampleListView.as_view(), name="lab-sample-list"),
    path("samples/<int:sample_id>/status/", LabSampleStatusUpdateView.as_view(), name="lab-sample-status"),
    path("samples/<int:sample_id>/history/", LabSampleHistoryView.as_view(), name="lab-sample-history"),

    # Laboratory results
    path("samples/<int:sample_id>/results/", LabResultCreateView.as_view(), name="lab-result-create"),
    path("results/", LabResultListView.as_view(), name="lab-result-list"),
    path("results/<int:pk>/", LabResultDetailView.as_view(), name="lab-result-detail"),
    path("results/<int:result_id>/verify/", LabResultVerificationView.as_view(), name="lab-result-verify"),

    # Patient reports and dashboard
    path("patient/reports/", PatientLabReportsView.as_view(), name="patient-lab-reports"),
    path("dashboard/", LabDashboardView.as_view(), name="lab-dashboard"),
]
