# MediCore — Authentication and Role Architecture

## 1. Overview

MediCore will use Django's authentication framework with a custom user model and role-based access control.

The authentication architecture will provide secure login, account management, role assignment and permission enforcement across all ten functional modules.

## 2. Authentication Technology

| Component | Technology |
|---|---|
| Backend authentication | Django Authentication |
| Custom user model | Django AbstractUser |
| API authentication | JWT |
| JWT implementation | Simple JWT |
| Role management | Django Groups |
| Permission management | Django Permissions |
| Password security | Django password hashing |
| API framework | Django REST Framework |

## 3. Custom User Model

MediCore will implement a custom Django user model before creating the first database migration.

Proposed user attributes:

- id
- email
- first_name
- last_name
- phone
- is_active
- is_staff
- is_superuser
- date_joined
- last_login

### Authentication Rules

1. Email will be the unique login identifier.
2. Passwords will be stored only as secure hashes.
3. Inactive accounts cannot authenticate.
4. JWT access and refresh tokens will be used for API authentication.
5. Token expiry and refresh policies will be configured.
6. Raw passwords and authentication tokens must never be stored in application logs.

## 4. Role-Based Access Control

MediCore will use Django Groups to represent its eight predefined application roles.

| Group | Description |
|---|---|
| Super Administrator | System-wide administration |
| Receptionist | Patient registration and appointment operations |
| Doctor | Consultations, diagnoses and prescriptions |
| Nurse | Nursing workflows and vital signs |
| Laboratory Technician | Laboratory operations |
| Pharmacist | Pharmacy and inventory operations |
| Accountant | Billing and financial operations |
| Patient | Access to permitted personal information |

## 5. Permission Management

Django permissions will control operations such as:

- View records
- Add records
- Change records
- Delete records
- Verify laboratory results
- Create prescriptions
- Dispense medicines
- Process payments
- Allocate beds
- Manage staff accounts

Custom permissions will be created for important business operations.

Examples:

- verify_lab_result
- dispense_medicine
- process_refund
- allocate_bed
- manage_staff
- view_sensitive_medical_record

## 6. Object-Level Access Control

Role permissions alone are not sufficient for sensitive hospital data.

MediCore must also validate access to individual records.

Examples:

1. Patients may access only their own permitted records.
2. Doctors may access records for patients under their authorised care.
3. Laboratory technicians may access the laboratory information needed for their work.
4. Pharmacists may access prescriptions and dispensing information needed for pharmacy operations.
5. Accountants may access financial information without automatically receiving unrestricted clinical-record access.
6. Administrators must follow controlled access policies for sensitive clinical information.

Object-level permissions will be enforced in Django API views and service logic.

## 7. User Profile Relationships

### Patient Profile

- A patient may have an optional user account.
- One user account can be linked to at most one patient profile.
- Receptionists may register patients without creating login accounts.

### Staff Profile

- A staff member must have a user account.
- One staff user can have at most one staff profile.
- Staff roles will be assigned through Django Groups.

## 8. Database Design Decision

The following proposed custom tables from the initial entity inventory will not be created as separate application tables:

- roles
- user_roles
- permissions
- role_permissions

Django's built-in Group, Permission and user-group relationships will provide this functionality.

The user_sessions table is also excluded from the initial core schema. Authentication session and JWT lifecycle management will use the selected Django and Simple JWT mechanisms. Additional session tracking can be introduced later if justified.

## 9. Security Requirements

1. Enforce strong password validation.
2. Use secure password hashing.
3. Apply JWT expiration and refresh controls.
4. Protect sensitive endpoints.
5. Validate permissions on the backend.
6. Prevent unauthorised access to patient records.
7. Maintain audit logs for sensitive operations.
8. Avoid exposing sensitive information in API responses.
9. Apply rate limiting to authentication endpoints.
10. Use HTTPS in deployment.

## 10. Implementation Readiness

The custom user model must be configured before the first Django migration.

The project will define the custom user model in the accounts application and configure AUTH_USER_MODEL in Django settings.

**Status:** Proposed authentication and role architecture prepared for implementation review.