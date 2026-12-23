
from django.utils import timezone
from rest_framework import serializers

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


# =========================================================
# 1. WARD SERIALIZER
# =========================================================

class WardSerializer(serializers.ModelSerializer):

    class Meta:
        model = Ward
        fields = "__all__"
        read_only_fields = ("id", "created_at", "updated_at")

    def validate_name(self, value):
        value = value.strip()

        queryset = Ward.objects.filter(name__iexact=value)

        if self.instance:
            queryset = queryset.exclude(pk=self.instance.pk)

        if queryset.exists():
            raise serializers.ValidationError(
                "A ward with this name already exists."
            )

        return value

    def validate_code(self, value):
        value = value.strip().upper()

        queryset = Ward.objects.filter(code__iexact=value)

        if self.instance:
            queryset = queryset.exclude(pk=self.instance.pk)

        if queryset.exists():
            raise serializers.ValidationError(
                "A ward with this code already exists."
            )

        return value


# =========================================================
# 2. ROOM SERIALIZER
# =========================================================

class RoomSerializer(serializers.ModelSerializer):

    ward_name = serializers.CharField(
        source="ward.name",
        read_only=True
    )

    class Meta:
        model = Room
        fields = "__all__"
        read_only_fields = ("id", "created_at", "updated_at")

    def validate(self, attrs):
        ward = attrs.get(
            "ward",
            self.instance.ward if self.instance else None
        )

        capacity = attrs.get(
            "capacity",
            self.instance.capacity if self.instance else 1
        )

        if ward and not ward.is_active:
            raise serializers.ValidationError(
                {"ward": "Cannot assign a room to an inactive ward."}
            )

        if self.instance and capacity < self.instance.beds.count():
            raise serializers.ValidationError(
                {
                    "capacity": (
                        "Room capacity cannot be lower than "
                        "the number of existing beds."
                    )
                }
            )

        return attrs


# =========================================================
# 3. BED SERIALIZER
# =========================================================

class BedSerializer(serializers.ModelSerializer):

    room_number = serializers.CharField(
        source="room.room_number",
        read_only=True
    )

    ward_name = serializers.CharField(
        source="room.ward.name",
        read_only=True
    )

    class Meta:
        model = Bed
        fields = "__all__"
        read_only_fields = ("id", "created_at", "updated_at")

    def validate(self, attrs):
        room = attrs.get(
            "room",
            self.instance.room if self.instance else None
        )

        status_value = attrs.get(
            "status",
            self.instance.status if self.instance else Bed.BedStatus.AVAILABLE
        )

        is_active = attrs.get(
            "is_active",
            self.instance.is_active if self.instance else True
        )

        if room:
            if not room.is_active or not room.ward.is_active:
                raise serializers.ValidationError(
                    {"room": "Cannot assign a bed to an inactive room or ward."}
                )

        if self.instance:
            has_active_allocation = self.instance.allocations.filter(
                allocation_status=BedAllocation.AllocationStatus.ACTIVE
            ).exists()

            if has_active_allocation and (
                status_value != Bed.BedStatus.OCCUPIED or not is_active
            ):
                raise serializers.ValidationError(
                    "An actively allocated bed cannot be deactivated "
                    "or changed to another status."
                )

        return attrs


# =========================================================
# 4. INPATIENT ADMISSION SERIALIZER
# =========================================================

class InpatientAdmissionSerializer(serializers.ModelSerializer):

    patient_name = serializers.SerializerMethodField()
    doctor_name = serializers.SerializerMethodField()

    class Meta:
        model = InpatientAdmission
        fields = "__all__"
        read_only_fields = (
            "id",
            "admission_number",
            "admitted_by",
            "discharged_by",
            "actual_discharge_date",
            "created_at",
            "updated_at",
        )

    def get_patient_name(self, obj):
        return str(obj.patient)

    def get_doctor_name(self, obj):
        return str(obj.attending_doctor)

    
def validate(self, attrs):
    patient = attrs.get(
        "patient",
        self.instance.patient if self.instance else None
    )

    doctor = attrs.get(
        "attending_doctor",
        self.instance.attending_doctor if self.instance else None
    )

    appointment = attrs.get(
        "appointment",
        self.instance.appointment if self.instance else None
    )

    admission_date = attrs.get(
        "admission_date",
        self.instance.admission_date if self.instance else timezone.now()
    )

    expected_discharge = attrs.get(
        "expected_discharge_date",
        self.instance.expected_discharge_date if self.instance else None
    )

    # 1. Validate patient
    if patient and not patient.is_active:
        raise serializers.ValidationError({
            "patient": "The selected patient is inactive."
        })

    # 2. Validate doctor availability and employment status
    if doctor:
        if (
            not doctor.is_available_for_appointments
            or doctor.staff.employment_status
            != doctor.staff.EmploymentStatus.ACTIVE
        ):
            raise serializers.ValidationError({
                "attending_doctor": (
                    "The selected doctor is unavailable or inactive."
                )
            })

    # 3. Validate appointment ownership
    if appointment:
        if appointment.patient_id != patient.id:
            raise serializers.ValidationError({
                "appointment": "Appointment belongs to another patient."
            })

        if appointment.doctor_id != doctor.id:
            raise serializers.ValidationError({
                "appointment": "Appointment belongs to another doctor."
            })

    # 4. Validate expected discharge date
    if expected_discharge and expected_discharge < admission_date.date():
        raise serializers.ValidationError({
            "expected_discharge_date": (
                "Expected discharge cannot be before admission."
            )
        })

    # 5. Prevent duplicate active admissions
    if not self.instance and patient:
        existing_admission = InpatientAdmission.objects.filter(
            patient=patient,
            admission_status__in=[
                InpatientAdmission.AdmissionStatus.ADMITTED,
                InpatientAdmission.AdmissionStatus.UNDER_TREATMENT,
                InpatientAdmission.AdmissionStatus.DISCHARGE_PENDING,
            ]
        ).exists()

        if existing_admission:
            raise serializers.ValidationError({
                "patient": "Patient already has an active admission."
            })

    # 6. Prevent editing discharged or cancelled admissions
    if self.instance:
        if self.instance.admission_status in [
            InpatientAdmission.AdmissionStatus.DISCHARGED,
            InpatientAdmission.AdmissionStatus.CANCELLED,
        ]:
            raise serializers.ValidationError(
                "A discharged or cancelled admission cannot be edited."
            )

    return attrs



# =========================================================
# 5. BED ALLOCATION SERIALIZER
# =========================================================

class BedAllocationSerializer(serializers.ModelSerializer):

    bed_number = serializers.CharField(
        source="bed.bed_number",
        read_only=True
    )

    admission_number = serializers.CharField(
        source="admission.admission_number",
        read_only=True
    )

    class Meta:
        model = BedAllocation
        fields = "__all__"
        read_only_fields = ("id", "allocated_at", "allocated_by")

    def validate(self, attrs):
        admission = attrs.get(
            "admission",
            self.instance.admission if self.instance else None
        )

        bed = attrs.get(
            "bed",
            self.instance.bed if self.instance else None
        )

        if not self.instance and admission and bed:

            if admission.admission_status not in [
                InpatientAdmission.AdmissionStatus.ADMITTED,
                InpatientAdmission.AdmissionStatus.UNDER_TREATMENT,
            ]:
                raise serializers.ValidationError(
                    {"admission": "Admission is not eligible for bed allocation."}
                )

            if not bed.is_active or not bed.room.is_active:
                raise serializers.ValidationError(
                    {"bed": "Bed or room is inactive."}
                )

            if not bed.room.ward.is_active:
                raise serializers.ValidationError(
                    {"bed": "Ward is inactive."}
                )

            if bed.status != Bed.BedStatus.AVAILABLE:
                raise serializers.ValidationError(
                    {"bed": "Selected bed is not available."}
                )

            if bed.allocations.filter(
                allocation_status=BedAllocation.AllocationStatus.ACTIVE
            ).exists():
                raise serializers.ValidationError(
                    {"bed": "Bed already has an active allocation."}
                )

            if admission.bed_allocations.filter(
                allocation_status=BedAllocation.AllocationStatus.ACTIVE
            ).exists():
                raise serializers.ValidationError(
                    {"admission": "Admission already has an active bed."}
                )

        return attrs


# =========================================================
# 6. BED TRANSFER SERIALIZER
# =========================================================

class BedTransferSerializer(serializers.ModelSerializer):

    class Meta:
        model = BedTransfer
        fields = "__all__"
        read_only_fields = (
            "id",
            "transfer_number",
            "requested_by",
            "approved_by",
            "transfer_status",
            "requested_at",
            "completed_at",
        )

    def validate(self, attrs):
        admission = attrs.get(
            "admission",
            self.instance.admission if self.instance else None
        )

        from_bed = attrs.get(
            "from_bed",
            self.instance.from_bed if self.instance else None
        )

        to_bed = attrs.get(
            "to_bed",
            self.instance.to_bed if self.instance else None
        )

        if from_bed and to_bed and from_bed.id == to_bed.id:
            raise serializers.ValidationError(
                {"to_bed": "Destination bed must be different."}
            )

        if self.instance is None and admission:
            if admission.admission_status not in [
                InpatientAdmission.AdmissionStatus.ADMITTED,
                InpatientAdmission.AdmissionStatus.UNDER_TREATMENT,
            ]:
                raise serializers.ValidationError(
                    {"admission": "Admission is not eligible for transfer."}
                )

            current_allocation = admission.bed_allocations.filter(
                allocation_status=BedAllocation.AllocationStatus.ACTIVE
            ).first()

            if not current_allocation or current_allocation.bed_id != from_bed.id:
                raise serializers.ValidationError(
                    {"from_bed": "Source bed is not currently allocated."}
                )

            if to_bed.status != Bed.BedStatus.AVAILABLE:
                raise serializers.ValidationError(
                    {"to_bed": "Destination bed is not available."}
                )

            if not to_bed.is_active:
                raise serializers.ValidationError(
                    {"to_bed": "Destination bed is inactive."}
                )

        return attrs


# =========================================================
# 7. DISCHARGE SUMMARY SERIALIZER
# =========================================================

class DischargeSummarySerializer(serializers.ModelSerializer):

    admission_number = serializers.CharField(
        source="admission.admission_number",
        read_only=True
    )

    class Meta:
        model = DischargeSummary
        fields = "__all__"
        read_only_fields = (
            "id",
            "created_at",
            "updated_at",
        )

    
    def validate(self, attrs):
        admission = attrs.get(
            "admission",
            self.instance.admission if self.instance else None
        )

        if self.instance is None and admission:
            if admission.admission_status not in [
                InpatientAdmission.AdmissionStatus.ADMITTED,
                InpatientAdmission.AdmissionStatus.UNDER_TREATMENT,
                InpatientAdmission.AdmissionStatus.DISCHARGE_PENDING,
            ]:
                raise serializers.ValidationError(
                    {"admission": "Admission is not eligible for discharge."}
                )

            if DischargeSummary.objects.filter(
                admission=admission
            ).exists():
                raise serializers.ValidationError(
                    {"admission": "Discharge summary already exists."}
                )

        return attrs



# =========================================================
# 8. INPATIENT STATUS HISTORY SERIALIZER
# =========================================================

class InpatientStatusHistorySerializer(serializers.ModelSerializer):

    admission_number = serializers.CharField(
        source="admission.admission_number",
        read_only=True
    )

    class Meta:
        model = InpatientStatusHistory
        fields = "__all__"
        read_only_fields = ("id", "changed_at")
