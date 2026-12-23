# MediCore — Database Constraints and Indexes

## 1. Introduction

Database constraints and indexes maintain data integrity, prevent invalid records and improve query performance.

MediCore will use MySQL 8+ with InnoDB.

## 2. Primary Key Constraints

1. Every table must have a primary key.
2. Primary keys will generally use BIGINT AUTO_INCREMENT.
3. Primary keys must be unique and cannot contain NULL values.

## 3. Foreign Key Constraints

Foreign keys must maintain valid relationships between connected tables.

Examples:

| Table | Foreign Key | References |
|---|---|---|
| patients | user_id | users.id |
| appointments | patient_id | patients.id |
| appointments | doctor_id | staff_profiles.id |
| medical_records | patient_id | patients.id |
| lab_orders | patient_id | patients.id |
| medicines | category_id | medicine_categories.id |
| invoices | patient_id | patients.id |
| admissions | patient_id | patients.id |
| beds | room_id | rooms.id |

Historical clinical, financial and audit records must be protected from accidental deletion.

## 4. Unique Constraints

The following fields must have unique constraints:

- users.email
- patients.patient_number
- staff_profiles.employee_number
- appointments.appointment_number
- lab_tests.test_code
- lab_samples.sample_code
- invoices.invoice_number
- payments.payment_reference
- refunds.refund_reference
- admissions.admission_number

Composite unique constraints:

- user_roles: (user_id, role_id)
- role_permissions: (role_id, permission_id)
- medicine_batches: (medicine_id, batch_number)
- queues: (department_id, queue_date, queue_name)
- queue_entries: (queue_id, token_number)
- rooms: (ward_id, room_number)
- beds: (room_id, bed_number)
- notification_preferences: (user_id, channel)

## 5. Check Constraints

Where supported by MySQL and Django, enforce:

1. Monetary values must be zero or positive.
2. Medicine quantities must be non-negative.
3. Expiry date must not be earlier than manufacturing date when manufacturing date is supplied.
4. Appointment end time must be later than start time.
5. Leave end date must not be earlier than start date.
6. Received purchase quantity must not exceed the permitted order quantity unless an authorised adjustment is recorded.
7. Refund amounts must be positive and must not exceed the refundable payment balance.
8. Invoice totals and balances must be valid.

Additional business rules must also be validated in Django service logic.

## 6. Important Database Indexes

### 6.1 Authentication

- users.email — UNIQUE INDEX
- users.is_active — INDEX

### 6.2 Patient Management

- patients.patient_number — UNIQUE INDEX
- patients.phone — INDEX
- patients.user_id — UNIQUE INDEX

### 6.3 Staff Management

- staff_profiles.employee_number — UNIQUE INDEX
- staff_profiles.department_id — INDEX
- staff_profiles.specialization_id — INDEX

### 6.4 Appointment Management

- appointments.patient_id — INDEX
- appointments.doctor_id — INDEX
- appointments.appointment_date — INDEX
- appointments.status — INDEX
- appointments(doctor_id, appointment_date, status) — COMPOSITE INDEX

### 6.5 Medical Records

- medical_records.patient_id — INDEX
- medical_records.doctor_id — INDEX
- medical_records.visit_date — INDEX

### 6.6 Laboratory

- lab_orders.patient_id — INDEX
- lab_orders.order_date — INDEX
- lab_order_items.lab_order_id — INDEX
- lab_results.lab_order_item_id — INDEX

### 6.7 Pharmacy

- medicines.medicine_name — INDEX
- medicine_batches.medicine_id — INDEX
- medicine_batches.expiry_date — INDEX
- stock_transactions.medicine_batch_id — INDEX

### 6.8 Billing

- invoices.patient_id — INDEX
- invoices.invoice_date — INDEX
- invoices.status — INDEX
- payments.invoice_id — INDEX
- payments.payment_status — INDEX

### 6.9 Inpatient Management

- admissions.patient_id — INDEX
- admissions.status — INDEX
- bed_allocations.bed_id — INDEX
- bed_allocations.status — INDEX

### 6.10 Notifications and Administration

- notifications.user_id — INDEX
- notifications.is_read — INDEX
- audit_logs.user_id — INDEX
- audit_logs.created_at — INDEX
- audit_logs(entity_type, entity_id) — COMPOSITE INDEX

## 7. Transaction and Concurrency Rules

### Appointment Booking

- Use database transactions.
- Lock the appropriate doctor scheduling resource.
- Check existing appointments for overlapping time ranges.
- Reject conflicting bookings.
- Test simultaneous booking requests.

### Pharmacy Dispensing

- Select eligible, unexpired medicine batches.
- Lock affected batch records.
- Check available stock.
- Deduct stock and create stock transaction records atomically.
- Roll back the complete operation if any item fails.

### Bed Allocation

- Lock the selected bed record.
- Check for an active allocation.
- Reject allocation if the bed is occupied.
- Create the allocation within the same transaction.

### Billing and Payments

- Use transactions for payment and refund operations.
- Prevent duplicate processing using idempotency keys or unique transaction references.
- Reconcile invoice balances against successful payments and refunds.

## 8. Database Performance Rules

1. Index frequently searched columns.
2. Index foreign-key columns.
3. Avoid unnecessary duplicate indexes.
4. Use pagination for large result sets.
5. Use select_related and prefetch_related in Django where appropriate.
6. Use database query optimisation and EXPLAIN when investigating slow queries.
7. Avoid loading unnecessary columns.
8. Review indexes using realistic test data.

## 9. Data Integrity and Security

1. Use transactions for critical operations.
2. Restrict access to sensitive patient records.
3. Preserve financial and clinical history.
4. Store passwords as secure hashes.
5. Avoid storing raw authentication tokens.
6. Maintain audit records for sensitive operations.
7. Use appropriate deletion policies.
8. Protect database backups and uploaded documents.

## 10. Implementation Strategy

- Django ORM constraints will define most schema rules.
- Django migrations will manage database changes.
- MySQL constraints will enforce supported integrity rules.
- Django service-layer transactions will handle complex business operations.
- Indexes will be reviewed and optimised after performance testing.

## 11. Status

**Database constraints and indexing strategy: Initial design completed.**

All constraints and indexes will be validated against the final schema and actual application queries before deployment.