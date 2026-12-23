
# MediCore – User Roles and Permissions

## 1. Introduction

MediCore implements Role-Based Access Control (RBAC) to ensure that users can access only the features and information required for their responsibilities.

Each user will be assigned an appropriate role. Permissions will be enforced by the Django backend rather than relying only on frontend visibility.

## 2. System User Roles

### 2.1 Super Administrator

The Super Administrator has overall administrative control over the application.

Responsibilities:
- Manage user accounts.
- Create and manage roles and permissions.
- Manage hospital departments.
- View hospital-wide dashboards.
- Monitor system activity and audit logs.
- Configure application settings.
- Manage staff access.
- View operational and financial summaries.

### 2.2 Receptionist

The Receptionist handles patient registration and front-desk operations.

Responsibilities:
- Register new patients.
- Update permitted patient demographic information.
- Search patient records.
- Book appointments.
- Reschedule and cancel appointments.
- Generate queue tokens.
- View doctor availability.
- Assist with patient admission registration.

Restrictions:
- Cannot create or modify clinical diagnoses.
- Cannot issue prescriptions.
- Cannot access restricted administrative settings.

### 2.3 Doctor

Doctors manage consultations and clinical information for their patients.

Responsibilities:
- View assigned appointments.
- Access authorised patient medical records.
- Record consultation notes.
- Record diagnoses.
- Review patient vital signs.
- Create digital prescriptions.
- Request laboratory investigations.
- Review verified laboratory reports.
- Maintain consultation history.

Restrictions:
- Cannot manage system-wide user permissions.
- Cannot modify financial transactions without appropriate permission.
- Clinical access must be restricted to legitimate care-related needs.

### 2.4 Nurse

Nurses support patient care and inpatient operations.

Responsibilities:
- View assigned patient information.
- Record patient vital signs.
- Update permitted nursing observations.
- View admission and bed details.
- Update permitted nursing care records.
- Monitor assigned inpatient information.

Restrictions:
- Cannot independently modify a doctor's diagnosis.
- Cannot issue or modify a doctor's prescription unless a specifically authorised workflow permits it.

### 2.5 Laboratory Technician

Laboratory Technicians manage laboratory investigations.

Responsibilities:
- View assigned laboratory requests.
- Update sample collection status.
- Record laboratory test results.
- Upload laboratory reports.
- Submit results for verification.
- Track laboratory workflow status.

Restrictions:
- Cannot independently prescribe medicines.
- Cannot modify unrelated patient clinical records.

### 2.6 Pharmacist

Pharmacists manage medicine dispensing and pharmacy inventory.

Responsibilities:
- View authorised prescriptions.
- Dispense prescribed medicines.
- Manage medicine information.
- Manage medicine batches.
- Monitor expiry dates.
- Update inventory through authorised transactions.
- Manage suppliers and purchase records.
- Monitor low-stock alerts.

Restrictions:
- Cannot modify a doctor's prescription.
- Cannot access unrelated confidential clinical information.

### 2.7 Accountant

Accountants handle hospital billing and financial activities.

Responsibilities:
- Generate invoices.
- View billing information.
- Record payments.
- Process authorised refunds.
- Track outstanding balances.
- Generate financial reports.
- Review transaction history.

Restrictions:
- Cannot modify clinical records.
- Cannot issue prescriptions.
- Cannot change medical diagnoses.

### 2.8 Patient

Patients can access their own permitted information and services.

Responsibilities:
- Register or access their patient account.
- View their own profile.
- Book and manage appointments.
- View permitted medical records.
- View verified laboratory reports.
- View prescriptions.
- View invoices and payment history.
- Receive notifications.

Restrictions:
- Cannot access another patient's information.
- Cannot modify clinical records.
- Cannot access staff or administrative dashboards.

## 3. Role and Module Access Matrix

| Module | Admin | Receptionist | Doctor | Nurse | Lab Tech | Pharmacist | Accountant | Patient |
|---|---|---|---|---|---|---|---|---|
| Patient Management | Full | Manage | Clinical view | Assigned view | Limited | Limited | Billing view | Own |
| Staff Management | Full | No | Own profile | Own profile | Own profile | Own profile | Own profile | No |
| Appointments | Full | Manage | Assigned | Assigned view | No | No | Billing view | Own |
| Medical Records | Full* | Limited | Manage | Nursing view | Limited | Prescription view | No | Own view |
| Laboratory | Full | Limited | Request/view | Assigned view | Manage | No | Billing view | Own reports |
| Pharmacy | Full | No | Prescription | No | No | Manage | Billing view | Own prescriptions |
| Billing | Full | Limited | Limited | No | No | Limited | Manage | Own bills |
| Inpatient | Full | Register | Clinical view | Manage assigned care | No | No | Billing view | Own view |
| Notifications | Full | Operational | Relevant | Relevant | Relevant | Relevant | Relevant | Own |
| Analytics | Full | Limited | Clinical | Limited | Lab | Inventory | Financial | No |

*Administrative access to clinical records must still be controlled and audited. Full system administration does not automatically justify unrestricted clinical access.

## 4. Authentication and Authorisation

The application will implement:

- JWT-based authentication.
- Secure password hashing.
- Role-based access control.
- Permission-based API restrictions.
- Object-level access checks.
- Token expiration and refresh.
- Secure logout and token handling.
- Audit logging for sensitive operations.

## 5. Access Control Principles

1. Least Privilege: Users receive only the permissions necessary for their responsibilities.
2. Separation of Duties: Clinical, financial and administrative responsibilities are separated.
3. Data Privacy: Users cannot access another person's restricted information.
4. Backend Enforcement: Permissions are checked by the backend.
5. Accountability: Important operations are recorded in audit logs.
6. Secure Administration: Privileged actions require appropriate authorisation.

## 6. Expected Outcome

A secure role-based application in which eight user categories can independently access their respective dashboards and perform authorised hospital operations without exposing restricted information.
