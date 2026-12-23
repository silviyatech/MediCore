# MediCore – Final Database Constraints and Indexes

## 1. Purpose

This document defines database constraints and indexes for the MediCore Hospital Management System.

The objective is to maintain data accuracy, prevent invalid operations and improve query performance.

## 2. Primary Key Constraints

Every database table must have a primary key.

The primary key will uniquely identify each record.

Django models will generally use automatically generated primary keys.

## 3. Unique Constraints

The following fields require unique constraints:

| Table | Field |
|---|---|
| users | email |
| patients | patient_number |
| patients | user_id (when populated) |
| staff | employee_number |
| staff | user_id |
| doctor_profiles | staff_id |
| departments | department_name |
| queue_entries | appointment_id |
| medicine_categories | category_name |
| medicines | medicine_code |
| medicine_batches | batch_number with medicine reference |
| invoices | invoice_number |
| wards | ward_name |
| beds | bed_number within room |
| notification_preferences | user_id |

Unique constraints must be implemented using Django model constraints and database migrations.

## 4. Not Null Constraints

The following fields must not be null:

- User email
- User password hash
- Patient number
- Staff user reference
- Employee number
- Appointment patient reference
- Appointment doctor reference
- Medicine name
- Medicine batch reference
- Invoice patient reference
- Invoice number
- Bed room reference
- Admission patient reference

Optional profile and contact information may allow null values where appropriate.

## 5. Check Constraints

The following database checks should be implemented:

1. Consultation fees must be zero or greater.
2. Medicine batch quantity must not be negative.
3. Medicine expiry dates must be valid dates.
4. Invoice totals must not be negative.
5. Payment amounts must be greater than zero.
6. Refund amounts must be greater than zero.
7. Experience years must not be negative.
8. Appointment end time must be later than start time.
9. Leave end date must not be earlier than start date.
10. Bed allocation end time must be later than its start time when an end time exists.

Business rules that depend on multiple records or changing workflow states must also be validated in backend services and transactions.

## 6. Important Indexes

### Authentication and Patients

- users.email
- patients.patient_number
- patients.user_id
- patients.date_of_birth

### Staff and Appointments

- staff.employee_number
- staff.department_id
- doctor_profiles.specialization
- appointments.patient_id
- appointments.doctor_id
- appointments.appointment_date
- appointments.status

### Medical Records and Laboratory

- medical_records.patient_id
- medical_records.doctor_id
- prescriptions.medical_record_id
- lab_orders.patient_id
- lab_orders.status
- lab_order_items.lab_order_id
- lab_results.lab_order_item_id

### Pharmacy and Inventory

- medicines.medicine_code
- medicines.category_id
- medicine_batches.medicine_id
- medicine_batches.expiry_date
- medicine_batches.batch_number
- stock_transactions.medicine_batch_id

### Billing and Inpatient

- invoices.patient_id
- invoices.invoice_number
- invoices.status
- payments.invoice_id
- admissions.patient_id
- admissions.status
- beds.room_id
- bed_allocations.bed_id

### Notifications and Auditing

- notifications.user_id
- notifications.is_read
- audit_logs.user_id
- audit_logs.created_at

## 7. Composite Indexes

The following composite indexes should be considered:

| Table | Fields | Purpose |
|---|---|---|
| appointments | doctor_id, appointment_date | Doctor schedule searches |
| appointments | patient_id, appointment_date | Patient appointment history |
| queue_entries | queue_date, department_id, queue_number | Queue management |
| medicine_batches | medicine_id, expiry_date | Batch selection |
| invoices | patient_id, status | Patient billing history |
| audit_logs | user_id, created_at | User activity history |
| notifications | user_id, is_read | Unread notifications |

Actual indexes will be validated against query patterns and database execution plans.

## 8. Critical Business Constraints

### Appointment Booking

- Prevent overlapping appointments for the same doctor.
- Validate appointment duration and availability.
- Use concurrency-safe transaction logic.
- Do not rely only on a simple unique constraint for overlapping time ranges.

### Pharmacy Stock

- Prevent negative inventory.
- Use unexpired batches for dispensing.
- Update batch quantities atomically.
- Maintain stock transaction history.

### Bed Allocation

- Prevent simultaneous active allocations for the same bed.
- Use transactions and appropriate locking.
- Maintain admission and discharge history.

### Billing

- Prevent duplicate successful payment processing.
- Validate payment and refund amounts.
- Preserve financial transaction history.

## 9. Indexing Strategy

1. Index frequently searched columns.
2. Index commonly used foreign keys.
3. Use composite indexes for frequent multi-column queries.
4. Avoid unnecessary duplicate indexes.
5. Review indexes using MySQL EXPLAIN.
6. Monitor query performance as the application grows.
7. Add indexes through Django migrations.

## 10. Final Decision

Database constraints will protect data integrity, while indexes will improve query performance.

Critical hospital workflows will use a combination of database constraints, backend validation, permissions and transaction-safe business logic.

The final constraints and indexes will be verified during implementation and testing.