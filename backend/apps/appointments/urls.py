from django.urls import path

from .views import (
    AppointmentListCreateView,
    AppointmentDetailView,
    AppointmentCancelView,
    AppointmentCheckInView,
    AppointmentHistoryView,
    AppointmentRescheduleView,
    DailyQueueListView,
    QueueActionView,
)

urlpatterns = [
    path("", AppointmentListCreateView.as_view(), name="appointment-list-create"),

    path("<int:pk>/", AppointmentDetailView.as_view(), name="appointment-detail"),
    path("<int:pk>/cancel/", AppointmentCancelView.as_view(), name="appointment-cancel"),
    path("<int:pk>/check-in/", AppointmentCheckInView.as_view(), name="appointment-check-in"),
    path("<int:pk>/reschedule/", AppointmentRescheduleView.as_view(), name="appointment-reschedule"),
    path("<int:appointment_id>/history/", AppointmentHistoryView.as_view(), name="appointment-history"),

    path("queue/", DailyQueueListView.as_view(), name="daily-queue"),
    path("queue/<int:pk>/<str:action>/", QueueActionView.as_view(), name="queue-action"),
]