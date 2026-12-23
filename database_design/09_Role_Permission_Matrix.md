# MediCore — Role and Permission Matrix

## 1. Purpose

This document defines the access permissions for all eight MediCore user roles.

Permissions will be enforced through Django Groups, Django Permissions and custom object-level permission checks.

## 2. Role Abbreviations

| Abbreviation | Role |
|---|---|
| SA | Super Administrator |
| RE | Receptionist |
| DO | Doctor |
| NU | Nurse |
| LT | Laboratory Technician |
| PH | Pharmacist |
| AC | Accountant |
| PA | Patient |

## 3. Module Access Matrix

Legend:
- Full: Full authorised module operations.
- Limited: Only specified operations.
- Own: Only the user's permitted personal records.
- No: No access by default.

| Module | SA | RE | DO | NU | LT | PH | AC | PA |
|---|---|---|---|---|---|---|---|---|
| Patient Management | Full | Full | Limited | Limited | No | Limited | Limited | Own |
| Staff Management | Full | No | Own | Own | Own | Own | Own | No |
| Appointment Management | Full | Full | Limited | Limited | No | No | No | Own |
| Medical Records | Full* | Limited | Full | Limited | Limited | Limited | No | Own |
| Laboratory | Full | Limited | Full | Limited | Full | Limited | No | Own |
| Pharmacy | Full | Limited | Limited | Limited | No | Full | Limited | Own |
| Billing | Full | Limited | Limited | No | No | Limited | Full | Own |
| Inpatient Management | Full | Limited | Full | Full | No | Limited | Limited | Own |
| Notifications | Full | Full | Full | Full | Full | Full | Full | Own |
| Analytics | Full | Limited | Limited | Limited | Limited | Limited | Limited | No |

*Super Administrator access to clinical information must be controlled and audited, not treated as unrestricted routine access.

## 4. Detailed Permission Rules

### Super Administrator
- Manage users and staff accounts.
- Assign and revoke application roles.
- Configure system settings.
- View operational analytics.
- Manage application-wide configurations.
- Sensitive clinical access requires authorised purpose and audit logging.

### Receptionist
- Register patients.
- Update permitted demographic information.
- Book and manage appointments.
- Manage patient queues.
- View permitted appointment and billing summaries.
- Cannot create or modify clinical diagnoses and prescriptions.

### Doctor
- View authorised patient records.
- Create medical records and diagnoses.
- Create prescriptions.
- Request laboratory tests.
- Review laboratory reports.
- Manage permitted appointments.
- Cannot process refunds or modify pharmacy stock.

### Nurse
- View permitted patient information.
- Record vital signs.
- Update permitted nursing information.
- Manage authorised inpatient care workflows.
- Cannot independently create doctor prescriptions or verify laboratory results.

### Laboratory Technician
- View assigned laboratory orders.
- Record sample collection.
- Enter laboratory results.
- Verify results when authorised by the configured verification policy.
- Generate laboratory reports.
- Cannot modify prescriptions or financial records.

### Pharmacist
- View valid prescriptions.
- Manage medicine batches and stock.
- Process medicine dispensing.
- Record stock transactions.
- Manage supplier and purchase workflows.
- Cannot independently prescribe medicines.

### Accountant
- Create and manage invoices.
- Record payments.
- Process authorised refunds.
- View financial reports.
- Cannot access unrestricted clinical notes.

### Patient
- View permitted personal profile information.
- View own appointments.
- View permitted medical records and verified reports.
- View prescriptions.
- View invoices and payment history.
- Manage personal notification preferences.

## 5. Backend Permission Enforcement

1. Every protected API endpoint must require authentication.
2. Django Groups will represent application roles.
3. Django Permissions will control module-level operations.
4. Custom DRF permission classes will enforce object-level access.
5. Querysets must be filtered to prevent unauthorised record discovery.
6. Sensitive operations must generate audit records.
7. Frontend route protection is supplementary and cannot replace backend security.

## 6. Final Security Rule

A user must never receive access merely because a frontend button or menu item is visible.

The backend must independently validate the user's identity, role, permission and access to the requested record.

**Status:** Initial role-permission matrix prepared for implementation and security testing.