
from django.urls import path

from .views import (
    MedicalRecordListCreateView,
    MedicalRecordDetailView,
    DiagnosisListCreateView,
    DiagnosisDetailView,
    PrescriptionListCreateView,
    PrescriptionDetailView,
    PrescriptionItemListCreateView,
    PrescriptionItemDetailView,
    MedicalRecordAttachmentListCreateView,
    MedicalRecordAttachmentDetailView,
)


urlpatterns = [
    # Medical Records
    path(
        "",
        MedicalRecordListCreateView.as_view(),
        name="medical-record-list-create",
    ),
    path(
        "<int:pk>/",
        MedicalRecordDetailView.as_view(),
        name="medical-record-detail",
    ),

    # Diagnoses
    path(
        "<int:record_id>/diagnoses/",
        DiagnosisListCreateView.as_view(),
        name="diagnosis-list-create",
    ),
    path(
        "<int:record_id>/diagnoses/<int:pk>/",
        DiagnosisDetailView.as_view(),
        name="diagnosis-detail",
    ),

    # Prescriptions
    path(
        "<int:record_id>/prescriptions/",
        PrescriptionListCreateView.as_view(),
        name="prescription-list-create",
    ),
    path(
        "<int:record_id>/prescriptions/<int:pk>/",
        PrescriptionDetailView.as_view(),
        name="prescription-detail",
    ),

    # Prescription Items
    path(
        "<int:record_id>/prescriptions/<int:prescription_id>/items/",
        PrescriptionItemListCreateView.as_view(),
        name="prescription-item-list-create",
    ),
    path(
        "<int:record_id>/prescriptions/<int:prescription_id>/items/<int:pk>/",
        PrescriptionItemDetailView.as_view(),
        name="prescription-item-detail",
    ),

    # Medical Record Attachments
    path(
        "<int:record_id>/attachments/",
        MedicalRecordAttachmentListCreateView.as_view(),
        name="medical-record-attachment-list-create",
    ),
    path(
        "<int:record_id>/attachments/<int:pk>/",
        MedicalRecordAttachmentDetailView.as_view(),
        name="medical-record-attachment-detail",
    ),
]
