# MediCore — Database Table Relationships

## 1. Relationship Notation

- **1:1** — One-to-One
- **1:N** — One-to-Many
- **M:N** — Many-to-Many
- **FK** — Foreign Key

All relationships must be implemented with appropriate foreign-key constraints and Django ORM relationships.

---

## 2. Authentication and User Management

| Parent Table | Child Table | Relationship |
|---|---|---|
| users | user_roles | 1:N |
| roles | user_roles | 1:N |
| roles | role_permissions | 1:N |
| permissions | role_permissions | 1:N |
| users | patients | 1:0..1 |
| users | staff_profiles | 1:0..1 |
| users | user_sessions | 1:N |

The users, roles and permissions tables form many-to-many relationships through user_roles and role_permissions.

---

## 3. Patient Management

| Parent Table | Child Table | Relationship |
|---|---|---|
| patients | patient_addresses | 1:N |
| patients | patient_emergency_contacts | 1:N |
| patients | patient_documents | 1:N |
| users | patient_documents | 1:N |

A patient can have multiple addresses, emergency contacts and uploaded documents.

A patient account is optional.

---

## 4. Doctor and Staff Management

| Parent Table | Child Table | Relationship |
|---|---|---|
| departments | staff_profiles | 1:N |
| specializations | staff_profiles | 1:N |
| staff_profiles | doctor_schedules | 1:N |
| staff_profiles | doctor_leaves | 1:N |

A department can contain multiple staff members.

A staff member may have multiple schedules and leave records.

---

## 5. Appointment and Queue Management

| Parent Table | Child Table | Relationship |
|---|---|---|
| patients | appointments | 1:N |
| staff_profiles | appointments | 1:N |
| users | appointments | 1:N |
| appointments | appointment_status_history | 1:N |
| departments | queues | 1:N |
| queues | queue_entries | 1:N |
| patients | queue_entries | 1:N |
| appointments | queue_entries | 1:0..N |

A patient can book multiple appointments.

A doctor can handle multiple appointments, provided their time slots do not overlap.

Each queue entry belongs to one queue and one patient. An appointment may have queue-entry history if required.

---

## 6. Electronic Medical Records

| Parent Table | Child Table | Relationship |
|---|---|---|
| patients | medical_records | 1:N |
| staff_profiles | medical_records | 1:N |
| appointments | medical_records | 1:0..N |
| medical_records | diagnoses | 1:N |
| medical_records | prescriptions | 1:N |
| prescriptions | prescription_items | 1:N |
| medicines | prescription_items | 1:N |
| medical_records | vital_signs | 1:N |
| medical_records | medical_record_attachments | 1:N |
| users | vital_signs | 1:N |

A patient can have multiple medical records.

A medical record may contain multiple diagnoses, prescriptions, vital-sign entries and attachments.

A prescription can contain multiple medicines.

---

## 7. Laboratory Management

| Parent Table | Child Table | Relationship |
|---|---|---|
| patients | lab_orders | 1:N |
| medical_records | lab_orders | 1:N |
| staff_profiles | lab_orders | 1:N |
| lab_orders | lab_order_items | 1:N |
| lab_tests | lab_order_items | 1:N |
| lab_order_items | lab_samples | 1:N |
| lab_order_items | lab_results | 1:N |
| lab_order_items | lab_reports | 1:N |
| staff_profiles | lab_samples | 1:N |
| staff_profiles | lab_results | 1:N |

A laboratory order can contain multiple tests.

Each test order item can have sample records, result records and report records. The final implementation must enforce appropriate rules for result verification and report generation.

---

## 8. Pharmacy and Inventory Management

| Parent Table | Child Table | Relationship |
|---|---|---|
| medicine_categories | medicines | 1:N |
| medicines | medicine_batches | 1:N |
| suppliers | medicine_batches | 1:N |
| suppliers | purchase_orders | 1:N |
| purchase_orders | purchase_order_items | 1:N |
| medicines | purchase_order_items | 1:N |
| medicine_batches | stock_transactions | 1:N |
| patients | medicine_dispensing | 1:N |
| prescriptions | medicine_dispensing | 1:N |
| staff_profiles | medicine_dispensing | 1:N |
| medicine_dispensing | medicine_dispensing_items | 1:N |
| medicine_batches | medicine_dispensing_items | 1:N |

A medicine can have multiple batches.

Each batch maintains its own expiry date and available stock.

A dispensing transaction can include multiple medicines from different batches.

---

## 9. Billing and Payment Management

| Parent Table | Child Table | Relationship |
|---|---|---|
| patients | invoices | 1:N |
| users | invoices | 1:N |
| invoices | invoice_items | 1:N |
| invoices | payments | 1:N |
| payments | refunds | 1:N |
| payments | payment_transactions | 1:N |
| users | payments | 1:N |
| users | refunds | 1:N |

An invoice can contain multiple invoice items and multiple payments.

A payment may have multiple gateway transaction attempts and refund records.

Financial records must maintain a complete transaction history.

---

## 10. Inpatient and Bed Management

| Parent Table | Child Table | Relationship |
|---|---|---|
| departments | wards | 1:N |
| wards | rooms | 1:N |
| rooms | beds | 1:N |
| patients | admissions | 1:N |
| staff_profiles | admissions | 1:N |
| users | admissions | 1:N |
| admissions | bed_allocations | 1:N |
| beds | bed_allocations | 1:N |
| admissions | discharge_summaries | 1:0..1 |

A ward contains multiple rooms.

A room contains multiple beds.

A patient can have multiple admissions over time.

A bed can have multiple historical allocations, but must not have overlapping active allocations.

---

## 11. Notification and Communication

| Parent Table | Child Table | Relationship |
|---|---|---|
| users | notifications | 1:N |
| users | notification_preferences | 1:N |
| users | message_logs | 1:N |

A user can receive multiple notifications and configure multiple notification preferences.

---

## 12. Administration and Analytics

| Parent Table | Child Table | Relationship |
|---|---|---|
| users | audit_logs | 1:N |
| users | system_settings | 1:N |

Dashboard metrics are reporting records and do not need a direct foreign-key relationship to every operational table.

---

## 13. Important Relationship Rules

1. All foreign keys must reference valid parent records.
2. Unique constraints must prevent duplicate user-role and role-permission assignments.
3. Deletion rules must protect historical medical, billing and audit records.
4. Patient and staff records must not be automatically deleted when their user account is deactivated.
5. Appointment records must preserve their status history.
6. Laboratory results must remain connected to the correct laboratory order item.
7. Prescription items must preserve the medicine details originally prescribed.
8. Inventory transactions must preserve batch-level stock movement history.
9. Payment and refund history must remain auditable.
10. Bed allocation history must remain available after discharge.
11. Sensitive medical records must only be accessible to authorised roles.
12. All important financial and clinical operations must be transactional.

---

## 14. Database Design Status

- Entity inventory: Prepared.
- Initial table schema: Prepared.
- Table relationships: Prepared.
- ER diagram: Pending.
- Constraint and index review: Pending.
- Final schema validation: Pending.

**Note:** This relationship document is the initial logical design. Cardinality, optionality and deletion behaviour will be verified before Django models and migrations are implemented.