
from datetime import date

from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .permissions import IsAnalyticsAdmin
from .services import (
    get_patient_analytics,
    get_staff_analytics,
    get_appointment_analytics,
    get_medical_records_analytics,
    get_laboratory_analytics,
    get_pharmacy_analytics,
    get_billing_analytics,
    get_inpatient_analytics,
    get_monthly_appointment_trend,
    get_monthly_revenue_trend,
)


class AdminDashboardAnalyticsView(APIView):
    """
    Provides hospital-wide aggregate analytics.
    Restricted to Super Administrators.
    """

    permission_classes = [IsAuthenticated, IsAnalyticsAdmin]

    def get(self, request):
        start_date_value = request.query_params.get("start_date")
        end_date_value = request.query_params.get("end_date")

        start_date = None
        end_date = None

        try:
            if start_date_value:
                start_date = date.fromisoformat(start_date_value)

            if end_date_value:
                end_date = date.fromisoformat(end_date_value)

        except ValueError:
            return Response(
                {
                    "error": (
                        "Invalid date format. Use YYYY-MM-DD."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if start_date and end_date and start_date > end_date:
            return Response(
                {
                    "error": (
                        "start_date cannot be later than end_date."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        analytics = {
            "patients": get_patient_analytics(
                start_date=start_date,
                end_date=end_date,
            ),
            "staff": get_staff_analytics(
                start_date=start_date,
                end_date=end_date,
            ),
            "appointments": get_appointment_analytics(
                start_date=start_date,
                end_date=end_date,
            ),
            "medical_records": get_medical_records_analytics(
                start_date=start_date,
                end_date=end_date,
            ),
            "laboratory": get_laboratory_analytics(
                start_date=start_date,
                end_date=end_date,
            ),
            "pharmacy": get_pharmacy_analytics(
                start_date=start_date,
                end_date=end_date,
            ),
            "billing": get_billing_analytics(
                start_date=start_date,
                end_date=end_date,
            ),
            "inpatient": get_inpatient_analytics(
                start_date=start_date,
                end_date=end_date,
            ),
            "trends": {
                "monthly_appointments": get_monthly_appointment_trend(
                    months=6
                ),
                "monthly_revenue": get_monthly_revenue_trend(
                    months=6
                ),
            },
        }

        return Response(
            {
                "message": "Dashboard analytics retrieved successfully.",
                "filters": {
                    "start_date": (
                        start_date.isoformat() if start_date else None
                    ),
                    "end_date": (
                        end_date.isoformat() if end_date else None
                    ),
                },
                "data": analytics,
            },
            status=status.HTTP_200_OK,
        )
