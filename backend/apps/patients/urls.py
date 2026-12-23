
from django.urls import path

from .views import (
    PatientListCreateView,
    PatientDetailView,
    PatientDeactivateView,
    PatientAddressListCreateView,
    PatientAddressDetailView,
    EmergencyContactListCreateView,
    EmergencyContactDetailView,
)

urlpatterns = [
    path("", PatientListCreateView.as_view(), name="patient-list-create"),
    path("<int:pk>/", PatientDetailView.as_view(), name="patient-detail"),
    path("<int:pk>/deactivate/", PatientDeactivateView.as_view(), name="patient-deactivate"),

    path(
        "<int:patient_id>/addresses/",
        PatientAddressListCreateView.as_view(),
        name="patient-addresses",
    ),
    path(
        "<int:patient_id>/addresses/<int:pk>/",
        PatientAddressDetailView.as_view(),
        name="patient-address-detail",
    ),

    path(
        "<int:patient_id>/emergency-contacts/",
        EmergencyContactListCreateView.as_view(),
        name="patient-emergency-contacts",
    ),
    path(
        "<int:patient_id>/emergency-contacts/<int:pk>/",
        EmergencyContactDetailView.as_view(),
        name="emergency-contact-detail",
    ),
]
