# MediCore — Entity Relationship Diagram

## 1. Overview

This document represents the logical database structure of MediCore using Mermaid ER notation.

The diagram covers the core relationships between authentication, patients, staff, appointments, medical records, laboratory, pharmacy, billing and inpatient management.

## 2. Core ER Diagram

```mermaid
erDiagram

    USERS ||--o{ USER_ROLES : assigned
    ROLES ||--o{ USER_ROLES : contains
    ROLES ||--o{ ROLE_PERMISSIONS : grants
    PERMISSIONS ||--o{ ROLE_PERMISSIONS : defines

    USERS ||--o| PATIENTS : patient_account
    USERS ||--o| STAFF_PROFILES : staff_account

    DEPARTMENTS ||--o{ STAFF_PROFILES : employs
    SPECIALIZATIONS ||--o{ STAFF_PROFILES : classifies
    STAFF_PROFILES ||--o{ DOCTOR_SCHEDULES : follows
    STAFF_PROFILES ||--o{ DOCTOR_LEAVES : takes

    PATIENTS ||--o{ PATIENT_ADDRESSES : has
    PATIENTS ||--o{ PATIENT_EMERGENCY_CONTACTS : has
    PATIENTS ||--o{ PATIENT_DOCUMENTS : owns

    PATIENTS ||--o{ APPOINTMENTS : books
    STAFF_PROFILES ||--o{ APPOINTMENTS : handles
    USERS ||--o{ APPOINTMENTS : books_for
    APPOINTMENTS ||--o{ APPOINTMENT_STATUS_HISTORY : records

    DEPARTMENTS ||--o{ QUEUES : manages
    QUEUES ||--o{ QUEUE_ENTRIES : contains
    PATIENTS ||--o{ QUEUE_ENTRIES : joins

    PATIENTS ||--o{ MEDICAL_RECORDS : owns
    STAFF_PROFILES ||--o{ MEDICAL_RECORDS : creates
    APPOINTMENTS o|--o{ MEDICAL_RECORDS : may_generate

    MEDICAL_RECORDS ||--o{ DIAGNOSES : contains
    MEDICAL_RECORDS ||--o{ PRESCRIPTIONS : generates
    PRESCRIPTIONS ||--o{ PRESCRIPTION_ITEMS : contains
    MEDICINES ||--o{ PRESCRIPTION_ITEMS : prescribed_as
    MEDICAL_RECORDS ||--o{ VITAL_SIGNS : records
    MEDICAL_RECORDS ||--o{ MEDICAL_RECORD_ATTACHMENTS : stores

    PATIENTS ||--o{ LAB_ORDERS : receives
    MEDICAL_RECORDS ||--o{ LAB_ORDERS : requests
    STAFF_PROFILES ||--o{ LAB_ORDERS : orders
    LAB_ORDERS ||--|{ LAB_ORDER_ITEMS : contains
    LAB_TESTS ||--o{ LAB_ORDER_ITEMS : identifies
    LAB_ORDER_ITEMS ||--o{ LAB_SAMPLES : has
    LAB_ORDER_ITEMS ||--o{ LAB_RESULTS : produces
    LAB_ORDER_ITEMS ||--o{ LAB_REPORTS : generates

    MEDICINE_CATEGORIES ||--o{ MEDICINES : classifies
    MEDICINES ||--o{ MEDICINE_BATCHES : has
    SUPPLIERS ||--o{ MEDICINE_BATCHES : supplies
    SUPPLIERS ||--o{ PURCHASE_ORDERS : receives
    PURCHASE_ORDERS ||--|{ PURCHASE_ORDER_ITEMS : contains
    MEDICINES ||--o{ PURCHASE_ORDER_ITEMS : ordered
    MEDICINE_BATCHES ||--o{ STOCK_TRANSACTIONS : records

    PATIENTS ||--o{ MEDICINE_DISPENSING : receives
    PRESCRIPTIONS ||--o{ MEDICINE_DISPENSING : fulfils
    MEDICINE_DISPENSING ||--|{ MEDICINE_DISPENSING_ITEMS : contains
    MEDICINE_BATCHES ||--o{ MEDICINE_DISPENSING_ITEMS : supplies

    PATIENTS ||--o{ INVOICES : receives
    INVOICES ||--|{ INVOICE_ITEMS : contains
    INVOICES ||--o{ PAYMENTS : receives
    PAYMENTS ||--o{ REFUNDS : has
    PAYMENTS ||--o{ PAYMENT_TRANSACTIONS : records

    DEPARTMENTS ||--o{ WARDS : manages
    WARDS ||--o{ ROOMS : contains
    ROOMS ||--o{ BEDS : contains
    PATIENTS ||--o{ ADMISSIONS : has
    STAFF_PROFILES ||--o{ ADMISSIONS : attends
    ADMISSIONS ||--o{ BED_ALLOCATIONS : receives
    BEDS ||--o{ BED_ALLOCATIONS : assigned

    ADMISSIONS ||--o| DISCHARGE_SUMMARIES : produces

    USERS ||--o{ NOTIFICATIONS : receives
    USERS ||--o{ NOTIFICATION_PREFERENCES : configures
    USERS ||--o{ MESSAGE_LOGS : has
    USERS ||--o{ AUDIT_LOGS : generates
    USERS ||--o{ USER_SESSIONS : owns
    USERS ||--o{ SYSTEM_SETTINGS : updates
```

## 3. Diagram Notes

1. One patient can have multiple appointments and medical records.
2. One doctor can handle multiple appointments.
3. One medical record can contain multiple diagnoses and prescriptions.
4. One laboratory order can contain multiple test items.
5. One medicine can have multiple batches.
6. One invoice can have multiple payments.
7. One admission can have multiple historical bed allocations.
8. One user can receive multiple notifications.
9. A user may optionally be linked to a patient or staff profile.
10. Bed and appointment allocation rules require transaction-safe enforcement.

## 4. Validation Status

This is the initial logical ER diagram. It must be checked against the final Django models, actual foreign keys, optional relationships and database constraints before implementation.

**Status:** Initial ER diagram prepared.