
from django.db.models import Q
from django.shortcuts import get_object_or_404
from rest_framework import generics, filters
from django_filters.rest_framework import DjangoFilterBackend

from .models import Patient, PatientAddress, EmergencyContact
from .serializers import (
    PatientSerializer,
    PatientAddressSerializer,
    EmergencyContactSerializer,
)
from .permissions import CanManagePatients


class PatientListCreateView(generics.ListCreateAPIView):
    serializer_class = PatientSerializer
    permission_classes = [CanManagePatients]

    filter_backends = [
        DjangoFilterBackend,
        filters.SearchFilter,
        filters.OrderingFilter,
    ]

    filterset_fields = ["gender", "blood_group", "is_active"]
    search_fields = [
        "patient_number", "first_name", "last_name", "phone", "email"
    ]
    ordering_fields = ["created_at", "first_name", "last_name"]
    ordering = ["-created_at"]

    def get_queryset(self):
        return Patient.objects.filter(is_active=True)


class PatientDetailView(generics.RetrieveUpdateAPIView):
    serializer_class = PatientSerializer
    permission_classes = [CanManagePatients]

    def get_queryset(self):
        return Patient.objects.filter(is_active=True)


class PatientDeactivateView(generics.UpdateAPIView):
    serializer_class = PatientSerializer
    permission_classes = [CanManagePatients]
    http_method_names = ["patch", "head", "options"]

    def get_queryset(self):
        return Patient.objects.filter(is_active=True)

    def perform_update(self, serializer):
        serializer.save(is_active=False)


class PatientAddressListCreateView(generics.ListCreateAPIView):
    serializer_class = PatientAddressSerializer
    permission_classes = [CanManagePatients]

    def get_queryset(self):
        return PatientAddress.objects.filter(
            patient_id=self.kwargs["patient_id"],
            patient__is_active=True,
        ).select_related("patient")

    def perform_create(self, serializer):
        patient = get_object_or_404(
            Patient,
            id=self.kwargs["patient_id"],
            is_active=True,
        )
        serializer.save(patient=patient)


class PatientAddressDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = PatientAddressSerializer
    permission_classes = [CanManagePatients]

    def get_queryset(self):
        return PatientAddress.objects.filter(
            patient_id=self.kwargs["patient_id"],
            patient__is_active=True,
        )


class EmergencyContactListCreateView(generics.ListCreateAPIView):
    serializer_class = EmergencyContactSerializer
    permission_classes = [CanManagePatients]

    def get_queryset(self):
        return EmergencyContact.objects.filter(
            patient_id=self.kwargs["patient_id"],
            patient__is_active=True,
        ).select_related("patient")

    def perform_create(self, serializer):
        patient = get_object_or_404(
            Patient,
            id=self.kwargs["patient_id"],
            is_active=True,
        )
        serializer.save(patient=patient)


class EmergencyContactDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = EmergencyContactSerializer
    permission_classes = [CanManagePatients]

    def get_queryset(self):
        return EmergencyContact.objects.filter(
            patient_id=self.kwargs["patient_id"],
            patient__is_active=True,
        )
