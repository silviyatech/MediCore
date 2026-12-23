# MediCore – Final Entity Relationship Diagram

## 1. Purpose

This diagram represents the refined database architecture of MediCore, including authentication, patient management, staff management, appointments, medical records, laboratory, pharmacy, billing and inpatient management.

## 2. Final ER Diagram

```mermaid
erDiagram

    USERS ||--o| PATIENTS : "optional profile"
    USERS ||--o| STAFF : "staff account"

    DEPARTMENTS ||--o{ STAFF : contains
    STAFF ||--o| DOCTOR_PROFILES : "doctor details"

    PATIENTS ||--o{ APPOINTMENTS : books
    DOCTOR_PROFILES ||--o{ APPOINTMENTS : handles
    APPOINTMENTS ||--o| QUEUE_ENTRIES : generates

    PATIENTS ||--o{ MEDICAL_RECORDS : owns
    DOCTOR_PROFILES ||--o{ MEDICAL_RECORDS : authors
    MEDICAL_RECORDS ||--o{ DIAGNOSES : contains
    MEDICAL_RECORDS ||--o{ PRESCRIPTIONS : contains
    PRESCRIPTIONS ||--o{ PRESCRIPTION_ITEMS : contains

    PATIENTS ||--o{ LAB_ORDERS : requests
    LAB_ORDERS ||--|{ LAB_ORDER_ITEMS : contains
    LAB_TESTS ||--o{ LAB_ORDER_ITEMS : defines
    LAB_ORDER_ITEMS ||--o{ LAB_SAMPLES : produces
    LAB_ORDER_ITEMS ||--o{ LAB_RESULTS : produces

    MEDICINE_CATEGORIES ||--o{ MEDICINES : classifies
    MEDICINES ||--o{ MEDICINE_BATCHES : has
    SUPPLIERS ||--o{ MEDICINE_BATCHES : supplies
    MEDICINE_BATCHES ||--o{ STOCK_TRANSACTIONS : records

    PATIENTS ||--o{ MEDICINE_DISPENSING : receives
    PRESCRIPTIONS ||--o{ MEDICINE_DISPENSING : supports
    MEDICINE_DISPENSING ||--|{ MEDICINE_DISPENSING_ITEMS : contains
    MEDICINE_BATCHES ||--o{ MEDICINE_DISPENSING_ITEMS : uses

    PATIENTS ||--o{ INVOICES : receives
    INVOICES ||--|{ INVOICE_ITEMS : contains
    INVOICES ||--o{ PAYMENTS : receives
    PAYMENTS ||--o{ REFUNDS : may_have

    WARDS ||--o{ ROOMS : contains
    ROOMS ||--o{ BEDS : contains
    PATIENTS ||--o{ ADMISSIONS : has
    ADMISSIONS ||--o{ BED_ALLOCATIONS : uses
    BEDS ||--o{ BED_ALLOCATIONS : assigned

    USERS ||--o{ NOTIFICATIONS : receives
    USERS ||--o| NOTIFICATION_PREFERENCES : configures
    USERS ||--o{ AUDIT_LOGS : performs
```

## 3. Relationship Notes

1. A user can optionally have a patient profile or a staff profile.
2. A staff member can optionally have a doctor profile.
3. Departments can contain multiple staff members.
4. Patients can have multiple appointments and medical records.
5. Appointments may generate queue entries.
6. A laboratory order can contain multiple test items.
7. Medicines can have multiple batches.
8. Prescriptions can contain multiple prescription items.
9. Invoices can contain multiple invoice items and payment records.
10. Admissions can have multiple bed allocation history records.

## 4. Important Design Notes

- Django Groups and Permissions will handle role-based access control.
- User authentication relationships are managed by Django.
- The diagram focuses on the principal business relationships.
- Supporting entities such as patient addresses, emergency contacts, staff schedules, leave records and attachments are documented separately.
- Foreign key constraints and deletion behaviour must be defined in Django models.
- Appointment, inventory, payment and bed-allocation workflows require transaction-safe implementation.

## 5. Validation Status

This diagram is the refined working ER design.

Before the first database migration, all entities, relationship cardinalities, nullable fields and constraints must be checked against the final Django models.