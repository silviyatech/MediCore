# Database Schema Corrections

## 1. Purpose

This document records the corrections required to make the initial MediCore database design consistent with the selected Django authentication architecture and hospital workflows.

## 2. Authentication Table Corrections

The following initial tables will not be created as separate application tables:

- roles
- user_roles
- permissions
- role_permissions
- user_sessions

### Reason

Django already provides:

- Custom user model
- Groups
- Permissions
- User-group relationships
- Authentication and session infrastructure

MediCore will use Django Groups and Permissions instead of duplicating these structures.

The custom user model will be configured before the first database migration.

## 3. Patient and Staff Corrections

- The patients table will have an optional, unique user_id.
- The staff table will have a mandatory, unique user_id.
- The doctor_profiles table will reference staff through a unique staff_id.
- Department information will be maintained through the departments table.
- Staff roles will be assigned using Django Groups.

## 4. Appointment and Queue Corrections

The appointments table will store appointment details.

The queue_entries table will reference the relevant appointment.

Rules:

- An appointment can have zero or one queue entry.
- A queue entry must reference a valid appointment.
- Queue numbers must be unique within their applicable date and department or queue.
- Appointment scheduling must prevent overlapping bookings for the same doctor.
- Concurrency-safe booking logic must be implemented in the backend.

## 5. Medical Records Corrections

The medical_records table will maintain patient clinical records.

Supporting tables will include:

- diagnoses
- prescriptions
- prescription_items
- medical_record_attachments

Clinical records must maintain patient and author references.

Access to medical records must be restricted and audited.

## 6. Laboratory Corrections

The laboratory workflow will use:

- lab_orders
- lab_order_items
- lab_tests
- lab_samples
- lab_results

Relationship rules:

- A patient can have multiple laboratory orders.
- A laboratory order can contain multiple ordered tests.
- Each lab order item can have multiple result components when the test requires them.
- Laboratory results must be linked to the appropriate order item.
- Results must record verification status and relevant technician or verifier information.

## 7. Pharmacy and Inventory Corrections

The pharmacy workflow will maintain:

- medicines
- medicine_categories
- suppliers
- medicine_batches
- stock_transactions
- medicine_dispensing
- medicine_dispensing_items

Rules:

- A medicine can have multiple batches.
- Every batch must reference a medicine.
- Batch records must track expiry dates and available quantities.
- Dispensing must use valid, unexpired stock.
- Stock deduction and dispensing records must be committed atomically.
- Stock adjustments must be recorded as transactions.

## 8. Billing and Payment Corrections

The billing workflow will maintain:

- invoices
- invoice_items
- payments
- refunds

Rules:

- An invoice can contain multiple invoice items.
- An invoice can have multiple payment records.
- Payment records must maintain transaction references and payment status.
- Refunds must reference their original payment.
- Financial transactions must be auditable.
- Repeated payment requests must not create duplicate successful transactions.

## 9. Inpatient and Bed Management Corrections

The inpatient workflow will maintain:

- wards
- rooms
- beds
- admissions
- bed_allocations

Rules:

- A ward can contain multiple rooms.
- A room can contain multiple beds.
- An admission belongs to a patient.
- Bed allocations must reference valid admissions and beds.
- A bed must not have overlapping active allocations.
- Bed allocation must use concurrency-safe database transactions.

## 10. Audit and Notification Corrections

The system will maintain:

- notifications
- notification_preferences
- audit_logs

Audit records should include:

- User reference
- Action performed
- Affected entity
- Record identifier
- Timestamp
- Relevant change information

Sensitive information must not be unnecessarily copied into audit logs.

Notifications must support read and unread status.

## 11. Database Design Principles

1. Use MySQL 8+ with the InnoDB storage engine.
2. Use Django ORM and migrations as the primary schema-management approach.
3. Apply foreign keys and appropriate unique constraints.
4. Add indexes to frequently searched and joined columns.
5. Use database transactions for critical workflows.
6. Use appropriate decimal types for financial values.
7. Use appropriate date and time types for appointments and clinical workflows.
8. Avoid unnecessary duplicate information.
9. Maintain historical records where required for hospital operations and auditing.
10. Use consistent naming conventions.

## 12. Final Correction Decision

The initial schema is a proposed design and must not be treated as the final database structure until all module relationships, constraints and workflows have been reviewed.

These corrections will serve as the foundation for the refined MediCore database schema and Django model implementation.