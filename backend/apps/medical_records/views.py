
from django.shortcuts import get_object_or_404

from rest_framework import generics
from rest_framework.exceptions import ValidationError
from rest_framework.parsers import MultiPartParser, FormParser

from .models import (
    MedicalRecord,
    Diagnosis,
    Prescription,
    PrescriptionItem,
    MedicalRecordAttachment,
)

from .serializers import (
    MedicalRecordSerializer,
    DiagnosisSerializer,
    PrescriptionSerializer,
    PrescriptionItemSerializer,
    MedicalRecordAttachmentSerializer,
)

from .permissions import (
    CanManageMedicalRecords,
    CanViewMedicalRecords,
)

from apps.staff.models import DoctorProfile


# HELPER FUNCTIONS

def is_in_group(user, group_name):
    return user.groups.filter(name=group_name).exists()


def get_accessible_records(user):
    queryset = MedicalRecord.objects.select_related(
        "patient",
        "doctor__staff",
        "appointment",
        "created_by",
    ).prefetch_related(
        "diagnoses",
        "prescriptions__items",
        "attachments",
    )

    if user.is_superuser or is_in_group(
        user, "Super Administrator"
    ):
        return queryset

    if is_in_group(user, "Doctor"):
        return queryset.filter(doctor__staff__user=user)

    if is_in_group(user, "Patient"):
        return queryset.filter(patient__user=user)

    if is_in_group(user, "Nurse"):
        return queryset

    return queryset.none()


def get_accessible_prescriptions(user, record_id):
    records = get_accessible_records(user)

    return Prescription.objects.filter(
        medical_record__in=records,
        medical_record_id=record_id,
    )


# MEDICAL RECORD APIs

class MedicalRecordListCreateView(generics.ListCreateAPIView):
    serializer_class = MedicalRecordSerializer

    def get_permissions(self):
        if self.request.method == "POST":
            return [CanManageMedicalRecords()]

        return [CanViewMedicalRecords()]

    def get_queryset(self):
        return get_accessible_records(self.request.user)

    def perform_create(self, serializer):
        user = self.request.user

        if is_in_group(user, "Doctor"):
            doctor = get_object_or_404(
                DoctorProfile,
                staff__user=user,
            )

            serializer.save(
                doctor=doctor,
                created_by=user,
            )
        else:
            serializer.save(created_by=user)


class MedicalRecordDetailView(generics.RetrieveUpdateAPIView):
    serializer_class = MedicalRecordSerializer

    def get_permissions(self):
        if self.request.method in ["PUT", "PATCH"]:
            return [CanManageMedicalRecords()]

        return [CanViewMedicalRecords()]

    def get_queryset(self):
        return get_accessible_records(self.request.user)


# DIAGNOSIS APIs

class DiagnosisListCreateView(generics.ListCreateAPIView):
    serializer_class = DiagnosisSerializer

    def get_permissions(self):
        if self.request.method == "POST":
            return [CanManageMedicalRecords()]

        return [CanViewMedicalRecords()]

    def get_queryset(self):
        records = get_accessible_records(self.request.user)

        return Diagnosis.objects.filter(
            medical_record__in=records,
            medical_record_id=self.kwargs["record_id"],
        ).select_related("medical_record")

    def perform_create(self, serializer):
        record = get_object_or_404(
            get_accessible_records(self.request.user),
            pk=self.kwargs["record_id"],
        )

        serializer.save(medical_record=record)


class DiagnosisDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = DiagnosisSerializer

    def get_permissions(self):
        if self.request.method in ["PUT", "PATCH", "DELETE"]:
            return [CanManageMedicalRecords()]

        return [CanViewMedicalRecords()]

    def get_queryset(self):
        records = get_accessible_records(self.request.user)

        return Diagnosis.objects.filter(
            medical_record__in=records,
            medical_record_id=self.kwargs["record_id"],
        ).select_related("medical_record")


# PRESCRIPTION APIs

class PrescriptionListCreateView(generics.ListCreateAPIView):
    serializer_class = PrescriptionSerializer
    permission_classes = [CanManageMedicalRecords]

    def get_queryset(self):
        return get_accessible_prescriptions(
            self.request.user,
            self.kwargs["record_id"],
        ).select_related(
            "medical_record",
            "prescribed_by__staff",
        ).prefetch_related("items")

    def perform_create(self, serializer):
        record = get_object_or_404(
            get_accessible_records(self.request.user),
            pk=self.kwargs["record_id"],
        )

        serializer.save(
            medical_record=record,
            prescribed_by=record.doctor,
        )


class PrescriptionDetailView(generics.RetrieveUpdateAPIView):
    serializer_class = PrescriptionSerializer
    permission_classes = [CanManageMedicalRecords]

    def get_queryset(self):
        return get_accessible_prescriptions(
            self.request.user,
            self.kwargs["record_id"],
        ).select_related(
            "medical_record",
            "prescribed_by__staff",
        ).prefetch_related("items")

    def perform_update(self, serializer):
        prescription = self.get_object()

        if prescription.status != Prescription.PrescriptionStatus.ACTIVE:
            raise ValidationError(
                "Only active prescriptions can be updated."
            )

        serializer.save()


# PRESCRIPTION ITEM APIs

class PrescriptionItemListCreateView(generics.ListCreateAPIView):
    serializer_class = PrescriptionItemSerializer
    permission_classes = [CanManageMedicalRecords]

    def get_prescription(self):
        return get_object_or_404(
            get_accessible_prescriptions(
                self.request.user,
                self.kwargs["record_id"],
            ),
            pk=self.kwargs["prescription_id"],
        )

    def get_queryset(self):
        return PrescriptionItem.objects.filter(
            prescription=self.get_prescription()
        ).select_related("prescription")

    def perform_create(self, serializer):
        prescription = self.get_prescription()

        if prescription.status != Prescription.PrescriptionStatus.ACTIVE:
            raise ValidationError(
                "Items can only be added to active prescriptions."
            )

        serializer.save(prescription=prescription)


class PrescriptionItemDetailView(
    generics.RetrieveUpdateDestroyAPIView
):
    serializer_class = PrescriptionItemSerializer
    permission_classes = [CanManageMedicalRecords]

    def get_prescription(self):
        return get_object_or_404(
            get_accessible_prescriptions(
                self.request.user,
                self.kwargs["record_id"],
            ),
            pk=self.kwargs["prescription_id"],
        )

    def get_queryset(self):
        return PrescriptionItem.objects.filter(
            prescription=self.get_prescription()
        ).select_related("prescription")

    def perform_update(self, serializer):
        prescription = self.get_prescription()

        if prescription.status != Prescription.PrescriptionStatus.ACTIVE:
            raise ValidationError(
                "Items can only be updated in active prescriptions."
            )

        serializer.save(prescription=prescription)

    def perform_destroy(self, instance):
        prescription = self.get_prescription()

        if prescription.status != Prescription.PrescriptionStatus.ACTIVE:
            raise ValidationError(
                "Items can only be deleted from active prescriptions."
            )

        instance.delete()


# MEDICAL RECORD ATTACHMENT APIs

class MedicalRecordAttachmentListCreateView(
    generics.ListCreateAPIView
):
    serializer_class = MedicalRecordAttachmentSerializer
    parser_classes = [MultiPartParser, FormParser]

    def get_permissions(self):
        if self.request.method == "POST":
            return [CanManageMedicalRecords()]

        return [CanViewMedicalRecords()]

    def get_record(self):
        return get_object_or_404(
            get_accessible_records(self.request.user),
            pk=self.kwargs["record_id"],
        )

    def get_queryset(self):
        record = self.get_record()

        return MedicalRecordAttachment.objects.filter(
            medical_record=record
        ).select_related("uploaded_by")

    def perform_create(self, serializer):
        record = self.get_record()

        serializer.save(
            medical_record=record,
            uploaded_by=self.request.user,
        )


class MedicalRecordAttachmentDetailView(
    generics.RetrieveUpdateDestroyAPIView
):
    serializer_class = MedicalRecordAttachmentSerializer
    parser_classes = [MultiPartParser, FormParser]

    def get_permissions(self):
        if self.request.method in ["PUT", "PATCH", "DELETE"]:
            return [CanManageMedicalRecords()]

        return [CanViewMedicalRecords()]

    def get_queryset(self):
        records = get_accessible_records(self.request.user)

        return MedicalRecordAttachment.objects.filter(
            medical_record__in=records,
            medical_record_id=self.kwargs["record_id"],
        ).select_related(
            "uploaded_by",
            "medical_record",
        )
