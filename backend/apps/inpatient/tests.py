
from django.contrib.auth import get_user_model
from django.utils import timezone

from rest_framework import status
from rest_framework.test import APITestCase

from apps.patients.models import Patient
from apps.staff.models import (
    Department,
    Staff,
    DoctorProfile,
)

from .models import (
    Ward,
    Room,
    Bed,
    InpatientAdmission,
    BedAllocation,
    BedTransfer,
    DischargeSummary,
    InpatientStatusHistory,
)


User = get_user_model()


class InpatientManagementAPITests(APITestCase):

    def setUp(self):

        # -------------------------------------------------
        # ADMIN USER
        # -------------------------------------------------

        self.admin = User.objects.create_superuser(
            username="inpatientadmin",
            email="inpatientadmin@example.com",
            password="TestPassword123!",
        )

        self.client.force_authenticate(user=self.admin)

        # -------------------------------------------------
        # DOCTOR
        # -------------------------------------------------

        self.department = Department.objects.create(
            name="General Medicine",
            code="GEN",
        )

        self.doctor_user = User.objects.create_user(
            username="inpatientdoctor",
            email="doctor@example.com",
            password="TestPassword123!",
        )

        self.staff = Staff.objects.create(
            user=self.doctor_user,
            department=self.department,
            first_name="Arjun",
            last_name="Mehta",
            email="doctor.staff@example.com",
            phone="9876543210",
            designation="Doctor",
            date_of_joining=timezone.localdate(),
        )

        self.doctor = DoctorProfile.objects.create(
            staff=self.staff,
            specialization="General Medicine",
            qualifications="MBBS, MD",
            license_number="INPATIENT-LIC-001",
            experience_years=5,
            consultation_fee="500.00",
            bio="Test doctor",
            is_available_for_appointments=True,
        )

        # -------------------------------------------------
        # PATIENT
        # -------------------------------------------------

        self.patient = Patient.objects.create(
            first_name="Priya",
            last_name="Sharma",
            gender=Patient.Gender.FEMALE,
            phone="9876501234",
            email="priya@example.com",
            is_active=True,
        )

        # -------------------------------------------------
        # WARD
        # -------------------------------------------------

        self.ward = Ward.objects.create(
            name="General Ward",
            code="GW01",
            ward_type=Ward.WardType.GENERAL,
            description="General inpatient ward",
            floor_number=1,
            is_active=True,
        )

        # -------------------------------------------------
        # ROOM
        # -------------------------------------------------

        self.room = Room.objects.create(
            ward=self.ward,
            room_number="101",
            room_type="STANDARD",
            capacity=3,
            is_active=True,
        )

        # -------------------------------------------------
        # BEDS
        # -------------------------------------------------

        self.bed = Bed.objects.create(
            room=self.room,
            bed_number="B01",
            bed_type="STANDARD",
            status=Bed.BedStatus.AVAILABLE,
            daily_charge="1000.00",
            is_active=True,
        )

        self.second_bed = Bed.objects.create(
            room=self.room,
            bed_number="B02",
            bed_type="STANDARD",
            status=Bed.BedStatus.AVAILABLE,
            daily_charge="1000.00",
            is_active=True,
        )

    # =====================================================
    # HELPER METHODS
    # =====================================================

    def create_admission(self):

        response = self.client.post(
            "/api/inpatient/admissions/",
            {
                "patient": self.patient.id,
                "attending_doctor": self.doctor.id,
                "admission_type": "PLANNED",
                "admission_reason": "Patient requires inpatient treatment.",
                "clinical_notes": "Initial admission notes.",
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED,
            response.data,
        )

        return InpatientAdmission.objects.get(
            id=response.data["id"]
        )

    def create_allocation(self, admission):

        response = self.client.post(
            "/api/inpatient/allocations/",
            {
                "admission": admission.id,
                "bed": self.bed.id,
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED,
            response.data,
        )

        return BedAllocation.objects.get(
            id=response.data["id"]
        )

    # =====================================================
    # 1. WARD TESTS
    # =====================================================

    def test_create_ward(self):

        response = self.client.post(
            "/api/inpatient/wards/",
            {
                "name": "ICU Ward",
                "code": "ICU01",
                "ward_type": "ICU",
                "description": "Intensive care ward",
                "floor_number": 2,
                "is_active": True,
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED,
            response.data,
        )

        self.assertTrue(
            Ward.objects.filter(code="ICU01").exists()
        )

    def test_list_wards(self):

        response = self.client.get(
            "/api/inpatient/wards/"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )

    # =====================================================
    # 2. ROOM TESTS
    # =====================================================

    def test_create_room(self):

        response = self.client.post(
            "/api/inpatient/rooms/",
            {
                "ward": self.ward.id,
                "room_number": "102",
                "room_type": "PRIVATE",
                "capacity": 2,
                "is_active": True,
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED,
            response.data,
        )

        self.assertTrue(
            Room.objects.filter(
                ward=self.ward,
                room_number="102",
            ).exists()
        )

    def test_room_capacity_cannot_be_less_than_existing_beds(self):

        response = self.client.patch(
            f"/api/inpatient/rooms/{self.room.id}/",
            {
                "capacity": 0,
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )

    # =====================================================
    # 3. BED TESTS
    # =====================================================

    def test_create_bed(self):

        response = self.client.post(
            "/api/inpatient/beds/",
            {
                "room": self.room.id,
                "bed_number": "B03",
                "bed_type": "STANDARD",
                "status": "AVAILABLE",
                "daily_charge": "1200.00",
                "is_active": True,
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED,
            response.data,
        )

    def test_bed_availability(self):

        response = self.client.get(
            "/api/inpatient/beds/availability/"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )

        self.assertEqual(
            response.data["available_bed_count"],
            2,
        )

    def test_inpatient_dashboard(self):

        response = self.client.get(
            "/api/inpatient/dashboard/"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )

        self.assertEqual(
            response.data["total_beds"],
            2,
        )

        self.assertEqual(
            response.data["available_beds"],
            2,
        )

        self.assertEqual(
            response.data["occupied_beds"],
            0,
        )

    # =====================================================
    # 4. ADMISSION TESTS
    # =====================================================

    def test_create_admission(self):

        admission = self.create_admission()

        self.assertEqual(
            admission.admission_status,
            InpatientAdmission.AdmissionStatus.ADMITTED,
        )

        self.assertEqual(
            admission.patient,
            self.patient,
        )

        self.assertEqual(
            admission.attending_doctor,
            self.doctor,
        )

        self.assertEqual(
            admission.admitted_by,
            self.admin,
        )

    def test_admission_creates_initial_status_history(self):

        admission = self.create_admission()

        self.assertTrue(
            InpatientStatusHistory.objects.filter(
                admission=admission,
                new_status="ADMITTED",
            ).exists()
        )

    def test_duplicate_active_admission_is_rejected(self):

        self.create_admission()

        response = self.client.post(
            "/api/inpatient/admissions/",
            {
                "patient": self.patient.id,
                "attending_doctor": self.doctor.id,
                "admission_type": "PLANNED",
                "admission_reason": "Second admission attempt.",
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )

    def test_list_admissions(self):

        self.create_admission()

        response = self.client.get(
            "/api/inpatient/admissions/"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )

    # =====================================================
    # 5. ADMISSION STATUS TESTS
    # =====================================================

    def test_update_admission_status(self):

        admission = self.create_admission()

        response = self.client.post(
            f"/api/inpatient/admissions/{admission.id}/status/",
            {
                "admission_status": "UNDER_TREATMENT",
                "notes": "Treatment started.",
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
            response.data,
        )

        admission.refresh_from_db()

        self.assertEqual(
            admission.admission_status,
            InpatientAdmission.AdmissionStatus.UNDER_TREATMENT,
        )

    def test_invalid_admission_transition_is_rejected(self):

        admission = self.create_admission()

        response = self.client.post(
            f"/api/inpatient/admissions/{admission.id}/status/",
            {
                "admission_status": "DISCHARGED",
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )

    def test_admission_status_history(self):

        admission = self.create_admission()

        self.client.post(
            f"/api/inpatient/admissions/{admission.id}/status/",
            {
                "admission_status": "UNDER_TREATMENT",
                "notes": "Treatment started.",
            },
            format="json",
        )

        response = self.client.get(
            f"/api/inpatient/admissions/{admission.id}/history/"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
        )

        self.assertEqual(
            InpatientStatusHistory.objects.filter(
                admission=admission
            ).count(),
            2,
        )

    # =====================================================
    # 6. BED ALLOCATION TESTS
    # =====================================================

    def test_allocate_bed_to_admission(self):

        admission = self.create_admission()

        allocation = self.create_allocation(admission)

        self.assertEqual(
            allocation.allocation_status,
            BedAllocation.AllocationStatus.ACTIVE,
        )

        self.bed.refresh_from_db()

        self.assertEqual(
            self.bed.status,
            Bed.BedStatus.OCCUPIED,
        )

    def test_release_bed_allocation(self):

        admission = self.create_admission()

        allocation = self.create_allocation(admission)

        response = self.client.post(
            f"/api/inpatient/allocations/{allocation.id}/release/",
            {
                "release_notes": "Patient moved out of bed.",
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_200_OK,
            response.data,
        )

        allocation.refresh_from_db()
        self.bed.refresh_from_db()

        self.assertEqual(
            allocation.allocation_status,
            BedAllocation.AllocationStatus.RELEASED,
        )

        self.assertEqual(
            self.bed.status,
            Bed.BedStatus.AVAILABLE,
        )

    def test_cannot_allocate_same_bed_twice(self):

        admission = self.create_admission()

        self.create_allocation(admission)

        second_patient = Patient.objects.create(
            first_name="Rahul",
            last_name="Sharma",
            gender=Patient.Gender.MALE,
            phone="9876509876",
            email="rahul@example.com",
        )

        second_admission_response = self.client.post(
            "/api/inpatient/admissions/",
            {
                "patient": second_patient.id,
                "attending_doctor": self.doctor.id,
                "admission_type": "PLANNED",
                "admission_reason": "Second patient admission.",
            },
            format="json",
        )

        self.assertEqual(
            second_admission_response.status_code,
            status.HTTP_201_CREATED,
            second_admission_response.data,
        )

        response = self.client.post(
            "/api/inpatient/allocations/",
            {
                "admission": second_admission_response.data["id"],
                "bed": self.bed.id,
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )

    # =====================================================
    # 7. BED TRANSFER TESTS
    # =====================================================

    def test_transfer_patient_to_another_bed(self):

        admission = self.create_admission()

        self.create_allocation(admission)

        response = self.client.post(
            "/api/inpatient/transfers/",
            {
                "admission": admission.id,
                "from_bed": self.bed.id,
                "to_bed": self.second_bed.id,
                "transfer_reason": "Patient requires another bed.",
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED,
            response.data,
        )

        transfer = BedTransfer.objects.get(
            id=response.data["id"]
        )

        self.assertEqual(
            transfer.transfer_status,
            BedTransfer.TransferStatus.COMPLETED,
        )

        self.bed.refresh_from_db()
        self.second_bed.refresh_from_db()

        self.assertEqual(
            self.bed.status,
            Bed.BedStatus.AVAILABLE,
        )

        self.assertEqual(
            self.second_bed.status,
            Bed.BedStatus.OCCUPIED,
        )

        self.assertTrue(
            BedAllocation.objects.filter(
                admission=admission,
                bed=self.second_bed,
                allocation_status=BedAllocation.AllocationStatus.ACTIVE,
            ).exists()
        )

    # =====================================================
    # 8. DISCHARGE TESTS
    # =====================================================

    def test_discharge_patient(self):

        admission = self.create_admission()

        self.create_allocation(admission)

        response = self.client.post(
            f"/api/inpatient/admissions/{admission.id}/discharge/",
            {
                "discharge_type": "NORMAL",
                "final_diagnosis": "Recovered from illness.",
                "treatment_summary": "Treatment completed successfully.",
                "procedures_performed": "Routine medical treatment.",
                "medications_on_discharge": "As prescribed.",
                "follow_up_instructions": "Review after seven days.",
                "discharge_notes": "Patient discharged in stable condition.",
                "discharged_by": self.doctor.id,
            },
            format="json",
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_201_CREATED,
            response.data,
        )

        admission.refresh_from_db()
        self.bed.refresh_from_db()

        self.assertEqual(
            admission.admission_status,
            InpatientAdmission.AdmissionStatus.DISCHARGED,
        )

        self.assertIsNotNone(
            admission.actual_discharge_date
        )

        self.assertEqual(
            self.bed.status,
            Bed.BedStatus.AVAILABLE,
        )

        self.assertTrue(
            DischargeSummary.objects.filter(
                admission=admission
            ).exists()
        )

    # =====================================================
    # 9. AUTHENTICATION TEST
    # =====================================================

    def test_unauthenticated_user_cannot_access_wards(self):

        self.client.force_authenticate(user=None)

        response = self.client.get(
            "/api/inpatient/wards/"
        )

        self.assertEqual(
            response.status_code,
            status.HTTP_401_UNAUTHORIZED,
        )
