
from django.urls import path

from .views import (
    ServicePriceListCreateView,
    ServicePriceDetailView,
    InvoiceListCreateView,
    InvoiceDetailView,
    InvoiceItemListCreateView,
    InvoiceItemDetailView,
    InvoiceIssueView,
    PaymentListCreateView,
    PaymentDetailView,
    PaymentTransactionListView,
    RefundListCreateView,
    RefundDetailView,
    RefundProcessView,
    BillingDashboardView,
)

urlpatterns = [
    # Service Pricing
    path(
        "service-prices/",
        ServicePriceListCreateView.as_view(),
        name="service-price-list-create"
    ),
    path(
        "service-prices/<int:pk>/",
        ServicePriceDetailView.as_view(),
        name="service-price-detail"
    ),

    # Invoices
    path(
        "invoices/",
        InvoiceListCreateView.as_view(),
        name="invoice-list-create"
    ),
    path(
        "invoices/<int:pk>/",
        InvoiceDetailView.as_view(),
        name="invoice-detail"
    ),
    path(
        "invoices/<int:pk>/issue/",
        InvoiceIssueView.as_view(),
        name="invoice-issue"
    ),

    # Invoice Items
    path(
        "invoices/<int:invoice_id>/items/",
        InvoiceItemListCreateView.as_view(),
        name="invoice-item-list-create"
    ),
    path(
        "invoices/<int:invoice_id>/items/<int:pk>/",
        InvoiceItemDetailView.as_view(),
        name="invoice-item-detail"
    ),

    # Payments
    path(
        "payments/",
        PaymentListCreateView.as_view(),
        name="payment-list-create"
    ),
    path(
        "payments/<int:pk>/",
        PaymentDetailView.as_view(),
        name="payment-detail"
    ),
    path(
        "payment-transactions/",
        PaymentTransactionListView.as_view(),
        name="payment-transaction-list"
    ),

    # Refunds
    path(
        "refunds/",
        RefundListCreateView.as_view(),
        name="refund-list-create"
    ),
    path(
        "refunds/<int:pk>/",
        RefundDetailView.as_view(),
        name="refund-detail"
    ),
    path(
        "refunds/<int:pk>/process/",
        RefundProcessView.as_view(),
        name="refund-process"
    ),

    # Dashboard
    path(
        "dashboard/",
        BillingDashboardView.as_view(),
        name="billing-dashboard"
    ),
]
