
import { Navigate, Route, Routes } from "react-router-dom";

import LoginPage from "./pages/auth/LoginPage";
import RegisterPage from "./pages/auth/RegisterPage";
import DashboardPage from "./pages/dashboard/DashboardPage";

import PatientsPage from "./pages/patients/PatientsPage";
import PatientDetailPage from "./pages/patients/PatientDetailPage";
import PatientEditPage from "./pages/patients/PatientEditPage";

import StaffPage from "./pages/staff/StaffPage";

import AppointmentsPage from "./pages/appointments/AppointmentsPage";
import QueuePage from "./pages/appointments/QueuePage";

import MedicalRecordsPage from "./pages/medical-records/MedicalRecordsPage";
import MedicalRecordDetailPage from "./pages/medical-records/MedicalRecordDetailPage";
import PrescriptionsPage from "./pages/prescriptions/PrescriptionsPage";

import LaboratoryPage from "./pages/laboratory/LaboratoryPage";
import PharmacyPage from "./pages/pharmacy/PharmacyPage";
import BillingPage from "./pages/billing/BillingPage";
import InpatientPage from "./pages/inpatient/InpatientPage";


import ProtectedRoute from "./routes/ProtectedRoute";
import { USER_ROLES } from "./utils/roles";

import NotificationsPage from "./pages/notifications/NotificationsPage";
import NotificationPreferencesPage from "./pages/notifications/NotificationPreferencesPage";

function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<DashboardPage />} />

        <Route
          element={
            <ProtectedRoute
              allowedRoles={[
                USER_ROLES.SUPER_ADMIN,
                USER_ROLES.RECEPTIONIST,
                USER_ROLES.DOCTOR,
                USER_ROLES.NURSE,
              ]}
            />
          }
        >
          <Route path="/patients" element={<PatientsPage />} />
          <Route path="/patients/:id" element={<PatientDetailPage />} />
        </Route>

        <Route
          element={
            <ProtectedRoute
              allowedRoles={[
                USER_ROLES.SUPER_ADMIN,
                USER_ROLES.RECEPTIONIST,
              ]}
            />
          }
        >
          <Route path="/patients/:id/edit" element={<PatientEditPage />} />
          <Route path="/staff" element={<StaffPage />} />
        </Route>

        <Route
          element={
            <ProtectedRoute
              allowedRoles={[
                USER_ROLES.SUPER_ADMIN,
                USER_ROLES.RECEPTIONIST,
                USER_ROLES.DOCTOR,
                USER_ROLES.PATIENT,
              ]}
            />
          }
        >
          <Route path="/appointments" element={<AppointmentsPage />} />
        </Route>

        <Route
          element={
            <ProtectedRoute
              allowedRoles={[
                USER_ROLES.SUPER_ADMIN,
                USER_ROLES.RECEPTIONIST,
                USER_ROLES.DOCTOR,
                USER_ROLES.NURSE,
              ]}
            />
          }
        >
          <Route path="/queue" element={<QueuePage />} />
        </Route>

        <Route
          element={
            <ProtectedRoute
              allowedRoles={[
                USER_ROLES.SUPER_ADMIN,
                USER_ROLES.DOCTOR,
                USER_ROLES.NURSE,
                USER_ROLES.PATIENT,
              ]}
            />
          }
        >
          <Route path="/medical-records" element={<MedicalRecordsPage />} />
          <Route
            path="/medical-records/:id"
            element={<MedicalRecordDetailPage />}
          />
        </Route>

        <Route
          element={
            <ProtectedRoute
              allowedRoles={[
                USER_ROLES.SUPER_ADMIN,
                USER_ROLES.DOCTOR,
              ]}
            />
          }
        >
          <Route path="/prescriptions" element={<PrescriptionsPage />} />
        </Route>

        <Route
          element={
            <ProtectedRoute
              allowedRoles={[
                USER_ROLES.SUPER_ADMIN,
                USER_ROLES.DOCTOR,
                USER_ROLES.LABORATORY_TECHNICIAN,
                USER_ROLES.NURSE,
                USER_ROLES.RECEPTIONIST,
                USER_ROLES.PATIENT,
              ]}
            />
          }
        >
          <Route path="/laboratory" element={<LaboratoryPage />} />
        </Route>

        <Route
          element={
            <ProtectedRoute
              allowedRoles={[
                USER_ROLES.SUPER_ADMIN,
                USER_ROLES.PHARMACIST,
                USER_ROLES.DOCTOR,
                USER_ROLES.NURSE,
                USER_ROLES.RECEPTIONIST,
                USER_ROLES.ACCOUNTANT,
                USER_ROLES.PATIENT,
              ]}
            />
          }
        >
          <Route path="/pharmacy" element={<PharmacyPage />} />
        </Route>

        <Route
          element={
            <ProtectedRoute
              allowedRoles={[
                USER_ROLES.SUPER_ADMIN,
                USER_ROLES.ACCOUNTANT,
                USER_ROLES.RECEPTIONIST,
                USER_ROLES.DOCTOR,
                USER_ROLES.PATIENT,
              ]}
            />
          }
        >
          <Route path="/billing" element={<BillingPage />} />
        </Route>

        {/* Inpatient Management */}
        <Route
          element={
            <ProtectedRoute
              allowedRoles={[
                USER_ROLES.SUPER_ADMIN,
                USER_ROLES.RECEPTIONIST,
                USER_ROLES.DOCTOR,
                USER_ROLES.NURSE,
                USER_ROLES.PATIENT,
              ]}
            />
          }
        >
          <Route path="/inpatient" element={<InpatientPage />} />
        </Route>

        <Route
  element={
    <ProtectedRoute allowedRoles={Object.values(USER_ROLES)} />
  }
>
  <Route path="/notifications" element={<NotificationsPage />} />

  <Route
    path="/notification-preferences"
    element={<NotificationPreferencesPage />}
  />
</Route>
      </Route>

      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default App;
