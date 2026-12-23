
from django.urls import path

from .views import (
    MedicineCategoryListCreateView,
    MedicineCategoryDetailView,
    MedicineListCreateView,
    MedicineDetailView,
    SupplierListCreateView,
    SupplierDetailView,
    PurchaseOrderListCreateView,
    PurchaseOrderDetailView,
    PurchaseOrderItemsView,
    ReceivePurchaseStockView,
    MedicineBatchListView,
    MedicineBatchDetailView,
    InventorySummaryView,
    MedicineDispenseListView,
    MedicineDispenseDetailView,
    StockMovementListView,
    PharmacyStockAlertListView,
    ResolvePharmacyStockAlertView,
    PharmacyDashboardView,
)

urlpatterns = [
    # Categories
    path("categories/", MedicineCategoryListCreateView.as_view()),
    path("categories/<int:pk>/", MedicineCategoryDetailView.as_view()),

    # Medicine catalogue
    path("medicines/", MedicineListCreateView.as_view()),
    path("medicines/<int:pk>/", MedicineDetailView.as_view()),

    # Suppliers
    path("suppliers/", SupplierListCreateView.as_view()),
    path("suppliers/<int:pk>/", SupplierDetailView.as_view()),

    # Purchase orders
    path("purchases/", PurchaseOrderListCreateView.as_view()),
    path("purchases/<int:pk>/", PurchaseOrderDetailView.as_view()),
    path("purchases/<int:order_id>/items/", PurchaseOrderItemsView.as_view()),
    path(
        "purchases/items/<int:order_item_id>/receive/",
        ReceivePurchaseStockView.as_view()
    ),

    # Inventory and batches
    path("batches/", MedicineBatchListView.as_view()),
    path("batches/<int:pk>/", MedicineBatchDetailView.as_view()),
    path("inventory/", InventorySummaryView.as_view()),

    # Dispensing
    path("dispenses/", MedicineDispenseListView.as_view()),
    path("dispenses/<int:pk>/", MedicineDispenseDetailView.as_view()),

    # Stock movements
    path("stock-movements/", StockMovementListView.as_view()),

    # Stock alerts
    path("alerts/", PharmacyStockAlertListView.as_view()),
    path("alerts/<int:pk>/resolve/", ResolvePharmacyStockAlertView.as_view()),

    # Dashboard
    path("dashboard/", PharmacyDashboardView.as_view()),
]
