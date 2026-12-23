
from django.utils import timezone
from django.contrib.auth import get_user_model
from rest_framework import serializers

from .models import (
    Department,
    Staff,
    DoctorProfile,
    StaffSchedule,
    StaffLeave,
)

User = get_user_model()


class DepartmentSerializer(serializers.ModelSerializer):

    class Meta:
        model = Department
        fields = "__all__"
        read_only_fields = ["id", "created_at", "updated_at"]

    def validate_code(self, value):
        value = value.strip().upper()

        if not value:
            raise serializers.ValidationError(
                "Department code is required."
            )

        return value

    def validate_name(self, value):
        value = value.strip()

        if not value:
            raise serializers.ValidationError(
                "Department name is required."
            )

        return value


class DoctorProfileSerializer(serializers.ModelSerializer):

    class Meta:
        model = DoctorProfile
        fields = "__all__"
        read_only_fields = ["id", "created_at", "updated_at"]

    def validate_staff(self, staff):
        if not staff.user.groups.filter(name="Doctor").exists():
            raise serializers.ValidationError(
                "Only users assigned the Doctor role "
                "can have a doctor profile."
            )

        return staff

    def validate_experience_years(self, value):
        if value > 60:
            raise serializers.ValidationError(
                "Experience cannot exceed 60 years."
            )

        return value

    def validate_consultation_fee(self, value):
        if value < 0:
            raise serializers.ValidationError(
                "Consultation fee cannot be negative."
            )

        return value

    def validate_license_number(self, value):
        value = value.strip()

        if not value:
            raise serializers.ValidationError(
                "Doctor license number is required."
            )

        return value


class StaffSerializer(serializers.ModelSerializer):

    department_name = serializers.CharField(
        source="department.name",
        read_only=True,
    )

    full_name = serializers.SerializerMethodField()

    doctor_profile = DoctorProfileSerializer(read_only=True)

    class Meta:
        model = Staff
        fields = [
            "id",
            "user",
            "employee_id",
            "department",
            "department_name",
            "first_name",
            "last_name",
            "full_name",
            "email",
            "phone",
            "designation",
            "employment_type",
            "employment_status",
            "date_of_joining",
            "date_of_birth",
            "address",
            "doctor_profile",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "employee_id",
            "created_at",
            "updated_at",
        ]

    def get_full_name(self, obj):
        return f"{obj.first_name} {obj.last_name}".strip()

    def validate_email(self, value):
        value = value.strip().lower()

        user_id = self.initial_data.get("user")

        if user_id:
            try:
                user_id = int(user_id)
            except (TypeError, ValueError):
                raise serializers.ValidationError(
                    "Invalid user ID."
                )

            if User.objects.filter(email=value).exclude(
                pk=user_id
            ).exists():
                raise serializers.ValidationError(
                    "This email belongs to another user."
                )

        return value

    def validate_date_of_joining(self, value):
        if value > timezone.localdate():
            raise serializers.ValidationError(
                "Date of joining cannot be in the future."
            )

        return value

    def validate_date_of_birth(self, value):
        if value and value >= timezone.localdate():
            raise serializers.ValidationError(
                "Date of birth must be in the past."
            )

        return value

    def validate_phone(self, value):
        value = value.strip()

        if len(value) < 7:
            raise serializers.ValidationError(
                "Enter a valid staff phone number."
            )

        return value

    def validate(self, attrs):

        attrs = super().validate(attrs)

        user = attrs.get(
            "user",
            getattr(self.instance, "user", None),
        )

        email = attrs.get(
            "email",
            getattr(self.instance, "email", None),
        )

        date_of_birth = attrs.get(
            "date_of_birth",
            getattr(self.instance, "date_of_birth", None),
        )

        date_of_joining = attrs.get(
            "date_of_joining",
            getattr(self.instance, "date_of_joining", None),
        )

        if user and email:
            if user.email.strip().lower() != email.strip().lower():
                raise serializers.ValidationError({
                    "email": (
                        "Staff email must match the linked "
                        "user account email."
                    )
                })

        if user:
            user_groups = set(
                user.groups.values_list("name", flat=True)
            )

            staff_groups = {
                "Super Administrator",
                "Doctor",
                "Nurse",
                "Laboratory Technician",
                "Pharmacist",
                "Receptionist",
                "Accountant",
            }

            if "Patient" in user_groups and not (
                user_groups & staff_groups
            ):
                raise serializers.ValidationError({
                    "user": (
                        "A patient-only account cannot be "
                        "registered as staff."
                    )
                })

        if date_of_birth and date_of_joining:
            if date_of_birth >= date_of_joining:
                raise serializers.ValidationError({
                    "date_of_birth": (
                        "Date of birth must be before "
                        "the joining date."
                    )
                })

        return attrs


class StaffScheduleSerializer(serializers.ModelSerializer):

    staff_name = serializers.CharField(
        source="staff.first_name",
        read_only=True,
    )

    class Meta:
        model = StaffSchedule
        fields = "__all__"
        read_only_fields = ["id", "created_at", "updated_at"]

    def validate(self, attrs):

        staff = attrs.get(
            "staff",
            getattr(self.instance, "staff", None),
        )

        weekday = attrs.get(
            "weekday",
            getattr(self.instance, "weekday", None),
        )

        start_time = attrs.get(
            "start_time",
            getattr(self.instance, "start_time", None),
        )

        end_time = attrs.get(
            "end_time",
            getattr(self.instance, "end_time", None),
        )

        if start_time and end_time and end_time <= start_time:
            raise serializers.ValidationError(
                "End time must be later than start time."
            )

        if staff and weekday is not None and start_time and end_time:

            overlapping = StaffSchedule.objects.filter(
                staff=staff,
                weekday=weekday,
                start_time__lt=end_time,
                end_time__gt=start_time,
            )

            if self.instance:
                overlapping = overlapping.exclude(
                    pk=self.instance.pk
                )

            if overlapping.exists():
                raise serializers.ValidationError(
                    "This schedule overlaps an existing schedule."
                )

        return attrs


class StaffLeaveSerializer(serializers.ModelSerializer):

    staff_name = serializers.CharField(
        source="staff.first_name",
        read_only=True,
    )

    class Meta:
        model = StaffLeave
        fields = "__all__"

        read_only_fields = [
            "id",
            "status",
            "reviewed_by",
            "review_remarks",
            "created_at",
            "updated_at",
        ]

    def validate(self, attrs):

        start_date = attrs.get(
            "start_date",
            getattr(self.instance, "start_date", None),
        )

        end_date = attrs.get(
            "end_date",
            getattr(self.instance, "end_date", None),
        )

        if start_date and end_date and end_date < start_date:
            raise serializers.ValidationError(
                "Leave end date cannot be before start date."
            )

        if start_date and start_date < timezone.localdate():
            raise serializers.ValidationError(
                "Leave cannot start in the past."
            )

        return attrs
