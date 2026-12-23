
import tempfile

from datetime import date, timedelta

from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings

from rest_framework import status
from rest_framework.test import APIRequestFactory, force_authenticate

from apps.patients.models import Patient
from apps.staff.models import Department, Staff, DoctorProfile

from .models import (
    MedicalRecord,
    Diagnosis,
    Prescription,
    PrescriptionItem,
    MedicalRecordAttachment,
)

from .views import (
    MedicalRecordListCreateView,
    MedicalRecordDetailView,
    DiagnosisListCreateView,
    PrescriptionListCreateView,
    PrescriptionItemListCreateView,
    PrescriptionItemDetailView,
    MedicalRecordAttachmentListCreateView,
)


User = get_user_model()


class MedicalRecordAPITests(TestCase):

    def setUp(self):
        self.factory = APIRequestFactory()

        self.media_directory = tempfile.TemporaryDirectory()
        self.media_settings = override_settings(
            MEDIA_ROOT=self.media_directory.name
        )
        self.media_settings.enable()

        # Create user groups
        self.doctor_group, _ = Group.objects.get_or_create(
            name="Doctor"
        )
        self.patient_group, _ = Group.objects.get_or_create(
            name="Patient"
        )
        self.nurse_group, _ = Group.objects.get_or_create(
            name="Nurse"
        )
        self.admin_group, _ = Group.objects.get_or_create(
            name="Super Administrator"
        )

        # Create first doctor
        self.doctor_user = User.objects.create_user(
            username="doctor01",
            email="doctor@example.com",
            password="TestPassword123!",
        )
        self.doctor_user.groups.add(self.doctor_group)

        self.department = Department.objects.create(
            name="Cardiology",
            code="CARD",
            description="Cardiology Department",
        )

        self.staff = Staff.objects.create(
            user=self.doctor_user,
            department=self.department,
            first_name="Aarav",
            last_name="Sharma",
            email="doctor@example.com",
            phone="9876543210",
            designation="Consultant",
            date_of_joining=date.today() - timedelta(days=365),
        )

        self.doctor = DoctorProfile.objects.create(
            staff=self.staff,
            specialization="Cardiology",
            qualifications="MBBS, MD",
            license_number="MED-LIC-001",
            experience_years=8,
            consultation_fee="800.00",
            bio="Cardiology specialist",
            is_available_for_appointments=True,
        )

        # Create second doctor
        self.other_doctor_user = User.objects.create_user(
            username="doctor02",
            email="doctor2@example.com",
            password="TestPassword123!",
        )
        self.other_doctor_user.groups.add(self.doctor_group)

        self.other_staff = Staff.objects.create(
            user=self.other_doctor_user,
            department=self.department,
            first_name="Rahul",
            last_name="Verma",
            email="doctor2@example.com",
            phone="9876543211",
            designation="Consultant",
            date_of_joining=date.today() - timedelta(days=200),
        )

        self.other_doctor = DoctorProfile.objects.create(
            staff=self.other_staff,
            specialization="Neurology",
            qualifications="MBBS, MD",
            license_number="MED-LIC-002",
            experience_years=5,
            consultation_fee="700.00",
            is_available_for_appointments=True,
        )

        # Create first patient
        self.patient = Patient.objects.create(
            first_name="Priya",
            last_name="Sharma",
            gender="FEMALE",
            blood_group="O+",
            phone="9123456789",
            email="priya@example.com",
        )

        # Create second patient
        self.other_patient = Patient.objects.create(
            first_name="Rahul",
            last_name="Kumar",
            gender="MALE",
            blood_group="A+",
            phone="9123456788",
            email="rahul@example.com",
        )

        # Create patient login
        self.patient_user = User.objects.create_user(
            username="patient01",
            email="patient@example.com",
            password="TestPassword123!",
        )
        self.patient_user.groups.add(self.patient_group)

        self.patient.user = self.patient_user
        self.patient.save()

        # Create nurse
        self.nurse_user = User.objects.create_user(
            username="nurse01",
            email="nurse@example.com",
            password="TestPassword123!",
        )
        self.nurse_user.groups.add(self.nurse_group)

        # Create administrator
        self.admin_user = User.objects.create_superuser(
            username="admin01",
            email="admin@example.com",
            password="TestPassword123!",
        )

        # Create first medical record
        self.record = MedicalRecord.objects.create(
            patient=self.patient,
            doctor=self.doctor,
            chief_complaint="Chest discomfort",
            symptoms="Mild chest pain",
            medical_history="No previous history",
            clinical_examination="Normal examination",
            vital_signs={
                "temperature": 37,
                "heart_rate": 78,
                "blood_pressure": "120/80",
            },
            doctor_notes="Patient requires follow-up",
            created_by=self.doctor_user,
        )

        # Create second medical record
        self.other_record = MedicalRecord.objects.create(
            patient=self.other_patient,
            doctor=self.other_doctor,
            chief_complaint="Headache",
            symptoms="Mild headache",
            created_by=self.other_doctor_user,
        )

    def tearDown(self):
        self.media_settings.disable()
        self.media_directory.cleanup()

    # HELPER METHODS

    def make_request(
        self,
        view,
        method,
        user,
        data=None,
        kwargs=None,
        format="json",
    ):
        path = "/api/medical-records/test/"

        request_method = getattr(self.factory, method)

        if method in ["get", "delete"]:
            request = request_method(path)
        else:
            request = request_method(
                path,
                data,
                format=format,
            )

        force_authenticate(request, user=user)

        response = view.as_view()(
            request,
            **(kwargs or {})
        )

        return response

    def get_response_results(self, response):
        """
        Supports both paginated and non-paginated DRF responses.
        """
        if isinstance(response.data, dict):
            return response.data.get("results", [])

        return response.data

    # MEDICAL RECORD TESTS

    def test_doctor_can_view_own_medical_records(self):
        response = self.make_request(
            MedicalRecordListCreateView,
            "get",
            self.doctor_user,
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )

        self.assertEqual(
            len(self.get_response_results(response)),
            1,
        )

    def test_doctor_cannot_view_other_doctors_records(self):
        response = self.make_request(
            MedicalRecordDetailView,
            "get",
            self.doctor_user,
            kwargs={"pk": self.other_record.id},
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_404_NOT_FOUND,
        )

    def test_patient_can_view_own_medical_records(self):
        response = self.make_request(
            MedicalRecordListCreateView,
            "get",
            self.patient_user,
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )

        self.assertEqual(
            len(self.get_response_results(response)),
            1,
        )

    def test_nurse_can_view_medical_records(self):
        response = self.make_request(
            MedicalRecordListCreateView,
            "get",
            self.nurse_user,
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )

        self.assertEqual(
            len(self.get_response_results(response)),
            2,
        )

    def test_doctor_can_create_medical_record(self):
        payload = {
            "patient": self.patient.id,
            "doctor": self.doctor.id,
            "chief_complaint": "Fever",
            "symptoms": "High temperature",
            "vital_signs": {
                "temperature": 38,
            },
        }

        response = self.make_request(
            MedicalRecordListCreateView,
            "post",
            self.doctor_user,
            data=payload,
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED,
            response.data,
        )

        self.assertEqual(
            MedicalRecord.objects.count(),
            3,
        )

    def test_patient_cannot_create_medical_record(self):
        payload = {
            "patient": self.patient.id,
            "doctor": self.doctor.id,
            "chief_complaint": "Fever",
        }

        response = self.make_request(
            MedicalRecordListCreateView,
            "post",
            self.patient_user,
            data=payload,
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_403_FORBIDDEN,
        )

    # DIAGNOSIS TESTS

    def test_doctor_can_create_diagnosis(self):
        payload = {
            "diagnosis_name": "Hypertension",
            "diagnosis_code": "i10",
            "diagnosis_type": "PRIMARY",
            "description": "Elevated blood pressure",
        }

        response = self.make_request(
            DiagnosisListCreateView,
            "post",
            self.doctor_user,
            data=payload,
            kwargs={"record_id": self.record.id},
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED,
            response.data,
        )

        self.assertEqual(
            Diagnosis.objects.count(),
            1,
        )

        diagnosis = Diagnosis.objects.first()

        self.assertEqual(
            diagnosis.diagnosis_code,
            "I10",
        )

    # PRESCRIPTION TESTS

    def test_doctor_can_create_prescription(self):
        payload = {
            "instructions": "Take medicines as prescribed",
        }

        response = self.make_request(
            PrescriptionListCreateView,
            "post",
            self.doctor_user,
            data=payload,
            kwargs={"record_id": self.record.id},
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED,
            response.data,
        )

        prescription = Prescription.objects.first()

        self.assertEqual(
            prescription.medical_record,
            self.record,
        )

        self.assertEqual(
            prescription.prescribed_by,
            self.doctor,
        )

    def test_doctor_can_create_prescription_item(self):
        prescription = Prescription.objects.create(
            medical_record=self.record,
            prescribed_by=self.doctor,
            instructions="Follow dosage instructions",
        )

        payload = {
            "medicine_name": "Paracetamol",
            "dosage": "500 mg",
            "frequency": "Twice daily",
            "duration": "5 days",
            "quantity": 10,
            "instructions": "After food",
        }

        response = self.make_request(
            PrescriptionItemListCreateView,
            "post",
            self.doctor_user,
            data=payload,
            kwargs={
                "record_id": self.record.id,
                "prescription_id": prescription.id,
            },
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED,
            response.data,
        )

        self.assertEqual(
            PrescriptionItem.objects.count(),
            1,
        )

    def test_cannot_add_item_to_completed_prescription(self):
        prescription = Prescription.objects.create(
            medical_record=self.record,
            prescribed_by=self.doctor,
            status="COMPLETED",
        )

        payload = {
            "medicine_name": "Paracetamol",
            "dosage": "500 mg",
            "frequency": "Twice daily",
            "duration": "5 days",
            "quantity": 10,
        }

        response = self.make_request(
            PrescriptionItemListCreateView,
            "post",
            self.doctor_user,
            data=payload,
            kwargs={
                "record_id": self.record.id,
                "prescription_id": prescription.id,
            },
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )

        self.assertEqual(
            PrescriptionItem.objects.count(),
            0,
        )

    def test_cannot_update_item_in_completed_prescription(self):
        prescription = Prescription.objects.create(
            medical_record=self.record,
            prescribed_by=self.doctor,
            status="COMPLETED",
        )

        item = PrescriptionItem.objects.create(
            prescription=prescription,
            medicine_name="Paracetamol",
            dosage="500 mg",
            frequency="Twice daily",
            duration="5 days",
            quantity=10,
        )

        response = self.make_request(
            PrescriptionItemDetailView,
            "patch",
            self.doctor_user,
            data={"quantity": 20},
            kwargs={
                "record_id": self.record.id,
                "prescription_id": prescription.id,
                "pk": item.id,
            },
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )

        item.refresh_from_db()

        self.assertEqual(
            item.quantity,
            10,
        )

    def test_cannot_delete_item_from_completed_prescription(self):
        prescription = Prescription.objects.create(
            medical_record=self.record,
            prescribed_by=self.doctor,
            status="COMPLETED",
        )

        item = PrescriptionItem.objects.create(
            prescription=prescription,
            medicine_name="Paracetamol",
            dosage="500 mg",
            frequency="Twice daily",
            duration="5 days",
            quantity=10,
        )

        response = self.make_request(
            PrescriptionItemDetailView,
            "delete",
            self.doctor_user,
            kwargs={
                "record_id": self.record.id,
                "prescription_id": prescription.id,
                "pk": item.id,
            },
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )

        self.assertTrue(
            PrescriptionItem.objects.filter(pk=item.id).exists()
        )

    # ATTACHMENT TESTS

    def test_doctor_can_upload_medical_record_attachment(self):
        uploaded_file = SimpleUploadedFile(
            "lab_report.pdf",
            b"Test PDF content",
            content_type="application/pdf",
        )

        payload = {
            "file": uploaded_file,
            "attachment_type": "LAB_REPORT",
            "description": "Blood test report",
        }

        response = self.make_request(
            MedicalRecordAttachmentListCreateView,
            "post",
            self.doctor_user,
            data=payload,
            kwargs={"record_id": self.record.id},
            format="multipart",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED,
            response.data,
        )

        self.assertEqual(
            MedicalRecordAttachment.objects.count(),
            1,
        )

        attachment = MedicalRecordAttachment.objects.first()

        self.assertEqual(
            attachment.medical_record,
            self.record,
        )

        self.assertEqual(
            attachment.uploaded_by,
            self.doctor_user,
        )
