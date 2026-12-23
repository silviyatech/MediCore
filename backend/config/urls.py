
from django.contrib import admin
from django.urls import path, include
from django.urls import include, path


urlpatterns = [
    path("admin/", admin.site.urls),

    # Authentication
    path("api/auth/", include("apps.accounts.urls")),

    # Patient Management
    path("api/patients/", include("apps.patients.urls")),

    # Staff Management
    path("api/staff/", include("apps.staff.urls")),

    # Appointment and Queue Management
    path("api/appointments/", include("apps.appointments.urls")),

    # Electronic Medical Records
    path("api/medical-records/", include("apps.medical_records.urls")),

    # Laboratory Management
    path("api/laboratory/", include("apps.laboratory.urls")),

    # Pharmacy Management
    path("api/pharmacy/", include("apps.pharmacy.urls")),

    # Billing and Payment Management
    path("api/billing/", include("apps.billing.urls")),

    # Inpatient and Bed Management
    path("api/inpatient/", include("apps.inpatient.urls")),

    path(
    "api/notifications/",
    include("apps.notifications.urls"),
),

    path(
    "api/analytics/",
    include("apps.analytics.urls"),
),
]
