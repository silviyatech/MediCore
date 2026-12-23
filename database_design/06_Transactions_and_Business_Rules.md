# MediCore — Transactions and Business Rules

## 1. Introduction

This document defines the critical business rules and transaction-management requirements for MediCore.

The system will use Django ORM, MySQL InnoDB transactions and database-level constraints to maintain consistency.

## 2. Patient Management Rules

1. Every patient must have a unique patient number.
2. Patient registration must validate required information.
3. A patient may exist without a login account.
4. Patient records must not be permanently deleted when historical medical or billing records exist.
5. Only authorised users may view or modify patient information.
6. Changes to sensitive patient information must be auditable.

## 3. Staff Management Rules

1. Every staff member must have a unique employee number.
2. Every staff member must belong to an appropriate department.
3. Doctors may have specializations.
4. Inactive staff members must not receive new appointments.
5. Staff role assignments must be authorised.
6. Doctor schedules and approved leave periods must be considered during appointment booking.

## 4. Appointment Management Rules

1. Every appointment must have a unique appointment number.
2. Every appointment must reference a valid patient and doctor.
3. Appointment end time must be later than start time.
4. A doctor must not have overlapping confirmed appointments.
5. Appointments must respect doctor schedules and approved leave.
6. Appointment status changes must be recorded.
7. Cancelled appointments must preserve their history.

### Appointment Transaction Workflow

1. Begin database transaction.
2. Lock the relevant doctor scheduling resource.
3. Check doctor availability and approved leave.
4. Check for overlapping appointments.
5. Create the appointment if no conflict exists.
6. Record the initial appointment status.
7. Commit the transaction.

If any validation fails, roll back the transaction.

## 5. Electronic Medical Record Rules

1. Medical records must belong to valid patients.
2. Every medical record must identify its authoring doctor.
3. Clinical notes must be accessible only to authorised personnel.
4. Prescriptions must be linked to medical records.
5. Prescription items must preserve the originally prescribed medicine details.
6. Clinical record modifications must be auditable.
7. Verified clinical records must not be silently overwritten.
8. Corrections must preserve appropriate historical information.

## 6. Laboratory Management Rules

1. Every laboratory order must belong to a patient.
2. Laboratory orders may contain multiple test items.
3. Every test item must reference a valid laboratory test.
4. Sample collection must be recorded.
5. Results must be linked to the correct test item.
6. Only authorised laboratory personnel may verify results.
7. Reports must not be marked final before required verification.
8. Result changes must be recorded in an audit history.

## 7. Pharmacy and Inventory Rules

1. Every medicine must have a valid category.
2. Every batch must reference a valid medicine.
3. Batch numbers must be unique for each medicine.
4. Expired batches must not be dispensed.
5. Dispensing quantities must not exceed available stock.
6. Every stock movement must generate a stock transaction.
7. Stock adjustments must record the responsible user and reason.
8. Reorder alerts must be generated when stock reaches the configured reorder level.

### Pharmacy Dispensing Transaction

1. Begin database transaction.
2. Lock the required medicine batch records.
3. Select eligible, unexpired batches.
4. Verify sufficient available stock.
5. Deduct the required quantities.
6. Create dispensing records and dispensing items.
7. Create corresponding stock transaction entries.
8. Commit the transaction.

If stock is insufficient or any operation fails, roll back the entire transaction.

## 8. Billing and Payment Rules

1. Every invoice must have a unique invoice number.
2. Every invoice must belong to a patient.
3. Invoice items must preserve their original descriptions and prices.
4. Payments must reference valid invoices.
5. Payment amounts must be positive.
6. Successful payments must update invoice balances consistently.
7. Refunds must not exceed the refundable payment balance.
8. Duplicate payment processing must be prevented.
9. Financial transactions must maintain an audit trail.

### Payment Transaction Workflow

1. Begin database transaction.
2. Lock the invoice record.
3. Validate the payment request and idempotency key.
4. Record the payment attempt.
5. Verify the payment result through the configured payment provider where applicable.
6. Update payment status and invoice balance consistently.
7. Commit the database changes.

External payment-provider operations require careful handling because a database rollback cannot reverse a payment already completed by an external provider. Use idempotency, reconciliation and retry-safe processing.

## 9. Inpatient and Bed Management Rules

1. Every admission must reference a valid patient.
2. Every bed must belong to a valid room.
3. A bed must not have overlapping active allocations.
4. Only available beds may be allocated.
5. Bed release must be recorded.
6. Admission and discharge information must be preserved.
7. Discharge summaries must be linked to the correct admission.

### Bed Allocation Transaction

1. Begin database transaction.
2. Lock the selected bed record.
3. Check whether the bed has an active allocation.
4. Validate the admission.
5. Create a new bed allocation.
6. Update bed status consistently.
7. Commit the transaction.

If the bed is already occupied, reject the allocation.

## 10. Notification Rules

1. Notifications must reference valid recipients where applicable.
2. Notification preferences must be respected.
3. Important notification delivery attempts must be logged.
4. Failed notifications may be retried.
5. Notification delivery failures must not corrupt the original business transaction.

## 11. Audit and Administration Rules

1. Sensitive operations must create audit records.
2. Audit records must identify the responsible user where available.
3. Audit history must not be editable by ordinary application users.
4. System settings must only be modified by authorised administrators.
5. Dashboard metrics must be derived from reliable operational data.

## 12. Transaction Management Strategy

MediCore will use:

- Django transaction.atomic() for critical operations.
- select_for_update() where row-level locking is appropriate.
- MySQL InnoDB for transactional consistency.
- Foreign keys and unique constraints for data integrity.
- Idempotency keys for retry-sensitive operations.
- Audit records for important changes.
- Background tasks for non-critical notifications and reporting.

## 13. Concurrency Testing

The following scenarios must be tested:

1. Two users booking the same doctor at overlapping times.
2. Two pharmacists dispensing the last available medicine stock.
3. Two receptionists allocating the same bed simultaneously.
4. Duplicate payment callbacks arriving more than once.
5. Multiple users updating the same operational record.

The system must prevent inconsistent or duplicate business operations.

## 14. Final Status

**Business rules and transaction strategy: Initial design completed.**

All rules must be implemented and verified through backend tests before MediCore is considered ready for deployment.