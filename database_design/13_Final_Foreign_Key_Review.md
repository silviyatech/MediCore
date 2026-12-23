# MediCore – Final Foreign Key Review

## 1. Purpose

This document defines the primary key and foreign key relationships required across MediCore's database modules.

The objective is to maintain referential integrity, prevent orphan records and support reliable hospital workflows.

## 2. Authentication and User Profiles

| Table | Foreign Key | References | Nullable |
|---|---|---|---|
| patients | user_id | users.id | Yes |
| staff | user_id | users.id | No |
| doctor_profiles | staff_id | staff.id | No |

Constraints:
- `patients.user_id` must be unique when populated.
- `staff.user_id` must be unique.
- `doctor_profiles.staff_id` must be unique.

## 3. Patient Management

| Table | Foreign Key | References |
|---|---|---|
| patient_addresses | patient_id | patients.id |
| patient_emergency_contacts | patient_id | patients.id |

A patient can have multiple addresses or emergency contacts if required.

## 4. Doctor and Staff Management

| Table | Foreign Key | References |
|---|---|---|
| staff | department_id | departments.id |
| staff_schedules | staff_id | staff.id |
| staff_leaves | staff_id | staff.id |

A department can have multiple staff members.

## 5. Appointment and Queue Management

| Table | Foreign Key | References |
|---|---|---|
| appointments | patient_id | patients.id |
| appointments | doctor_id | doctor_profiles.id |
| appointments | created_by_id | users.id |
| appointment_status_history | appointment_id | appointments.id |
| appointment_status_history | changed_by_id | users.id |
| queue_entries | appointment_id | appointments.id |

Constraints:
- Queue entries must reference valid appointments.
- `queue_entries.appointment_id` must be unique if each appointment can enter the queue only once.
- Doctor booking conflicts must be checked using concurrency-safe scheduling logic.

## 6. Electronic Medical Records

| Table | Foreign Key | References |
|---|---|---|
| medical_records | patient_id | patients.id |
| medical_records | doctor_id | doctor_profiles.id |
| diagnoses | medical_record_id | medical_records.id |
| prescriptions | medical_record_id | medical_records.id |
| prescriptions | doctor_id | doctor_profiles.id |
| prescription_items | prescription_id | prescriptions.id |
| medical_record_attachments | medical_record_id | medical_records.id |
| medical_record_attachments | uploaded_by_id | users.id |

Clinical records must maintain appropriate patient, author and creation information.

## 7. Laboratory Management

| Table | Foreign Key | References |
|---|---|---|
| lab_orders | patient_id | patients.id |
| lab_orders | ordered_by_id | users.id |
| lab_order_items | lab_order_id | lab_orders.id |
| lab_order_items | lab_test_id | lab_tests.id |
| lab_samples | lab_order_item_id | lab_order_items.id |
| lab_results | lab_order_item_id | lab_order_items.id |
| lab_results | verified_by_id | users.id |

An order can contain multiple test items. Each item can have multiple result components when required by the test design.

## 8. Pharmacy and Inventory Management

| Table | Foreign Key | References |
|---|---|---|
| medicines | category_id | medicine_categories.id |
| medicine_batches | medicine_id | medicines.id |
| medicine_batches | supplier_id | suppliers.id |
| stock_transactions | medicine_batch_id | medicine_batches.id |
| stock_transactions | performed_by_id | users.id |
| medicine_dispensing | patient_id | patients.id |
| medicine_dispensing | prescription_id | prescriptions.id |
| medicine_dispensing | dispensed_by_id | users.id |
| medicine_dispensing_items | dispensing_id | medicine_dispensing.id |
| medicine_dispensing_items | medicine_batch_id | medicine_batches.id |

Stock must be updated transactionally when medicines are dispensed.

## 9. Billing and Payment Management

| Table | Foreign Key | References |
|---|---|---|
| invoices | patient_id | patients.id |
| invoices | created_by_id | users.id |
| invoice_items | invoice_id | invoices.id |
| payments | invoice_id | invoices.id |
| payments | received_by_id | users.id |
| refunds | payment_id | payments.id |
| refunds | processed_by_id | users.id |

Financial records must preserve their transaction history and should not be casually deleted.

## 10. Inpatient and Bed Management

| Table | Foreign Key | References |
|---|---|---|
| rooms | ward_id | wards.id |
| beds | room_id | rooms.id |
| admissions | patient_id | patients.id |
| admissions | admitted_by_id | users.id |
| bed_allocations | admission_id | admissions.id |
| bed_allocations | bed_id | beds.id |

An active bed allocation must not overlap with another active allocation for the same bed.

## 11. Notification and Administration

| Table | Foreign Key | References |
|---|---|---|
| notifications | user_id | users.id |
| notification_preferences | user_id | users.id |
| audit_logs | user_id | users.id |

`notification_preferences.user_id` should be unique if each user has one preference record.

Audit logs should retain useful actor, action, target and timestamp information.

## 12. Foreign Key Rules

1. Use appropriate primary keys for all tables.
2. Apply foreign keys to enforce valid relationships.
3. Apply unique constraints where relationships are one-to-one.
4. Use `PROTECT` or an appropriate restrictive deletion policy for important clinical and financial history.
5. Use `CASCADE` only where dependent records can safely be removed together.
6. Use `SET_NULL` only for optional historical references where preserving the record is important.
7. Index frequently queried foreign key columns.
8. Validate related-object permissions in the backend.
9. Use database transactions for critical multi-table operations.
10. Avoid deleting important hospital records simply to remove a user account.

## 13. Review Notes

The foreign key definitions are a working design.

Before implementation, verify:
- Whether each relationship is truly one-to-one or one-to-many.
- Whether nullable fields match actual business workflows.
- Whether historical records must survive deletion or deactivation.
- Whether a workflow requires additional references.
- Whether the selected Django model relationships can implement the intended constraints.

## 14. Final Decision

All foreign key relationships must be finalised before implementing the corresponding Django models and generating the first database migrations.