from django.urls import path

from .views import (
    DepartmentListCreateView,
    DepartmentDetailView,
    StaffListCreateView,
    StaffDetailView,
    DoctorProfileListCreateView,
    DoctorProfileDetailView,
    StaffScheduleListCreateView,
    StaffScheduleDetailView,
    StaffLeaveListCreateView,
    StaffLeaveDetailView,
    StaffLeaveReviewView,
)

urlpatterns = [
    # Departments
    path("departments/", DepartmentListCreateView.as_view()),
    path("departments/<int:pk>/", DepartmentDetailView.as_view()),

    # Staff
    path("", StaffListCreateView.as_view()),
    path("<int:pk>/", StaffDetailView.as_view()),

    # Doctors
    path("doctors/", DoctorProfileListCreateView.as_view()),
    path("doctors/<int:pk>/", DoctorProfileDetailView.as_view()),

    # Staff schedules
    path("schedules/", StaffScheduleListCreateView.as_view()),
    path("schedules/<int:pk>/", StaffScheduleDetailView.as_view()),

    # Staff leave
    path("leaves/", StaffLeaveListCreateView.as_view()),
    path("leaves/<int:pk>/", StaffLeaveDetailView.as_view()),
    path("leaves/<int:pk>/review/", StaffLeaveReviewView.as_view()),
]