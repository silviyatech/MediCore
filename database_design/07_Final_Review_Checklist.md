# MediCore — Final Database Design Review

## 1. Project Database Information

| Property | Decision |
|---|---|
| Project | MediCore |
| Database | medicore_db |
| DBMS | MySQL 8+ |
| Storage Engine | InnoDB |
| Character Set | utf8mb4 |
| Backend | Python + Django + DRF |
| Schema Management | Django ORM and Migrations |

## 2. Database Design Documents

| No. | Document | Status |
|---|---|---|
| 1 | 01_Entity_List.md | Prepared |
| 2 | 02_Table_Schema.md | Prepared |
| 3 | 03_Table_Relationships.md | Prepared |
| 4 | 04_ER_Diagram.md | Prepared |
| 5 | 05_Constraints_and_Indexes.md | Prepared |
| 6 | 06_Transactions_and_Business_Rules.md | Prepared |
| 7 | 07_Final_Review_Checklist.md | Prepared |

## 3. Required Design Refinements

### 3.1 Authentication

- Use a custom Django user model from the beginning, before the first migration.
- Choose one primary role and permission system.
- If custom roles and permissions are retained, integrate them carefully with Django permissions.
- Treat additional user session tracking as optional.
- Never store raw authentication tokens.

### 3.2 Patient Management

- Remove duplicated emergency-contact fields from the patients table if patient_emergency_contacts is used as the main contact record.
- Keep patient login accounts optional.
- Preserve historical patient information.

### 3.3 Staff Management

- Use one staff profile linked to each staff user.
- Allow specializations to be optional for staff who are not doctors.
- Validate doctor-specific scheduling rules.

### 3.4 Appointment Management

- Implement concurrency-safe appointment booking.
- Prevent overlapping confirmed appointments.
- Validate doctor schedules and approved leave.
- Preserve appointment status history.

### 3.5 Medical Records

- Restrict medical record access by role and patient relationship.
- Preserve original prescription details.
- Maintain audit history for clinical changes.
- Do not allow unauthorised modification of verified records.

### 3.6 Laboratory

- Link every result to its corresponding laboratory order item.
- Preserve sample collection and result verification history.
- Generate final reports only after required verification.

### 3.7 Pharmacy

- Maintain stock at medicine-batch level.
- Record every stock movement.
- Use transactional stock deduction.
- Prevent dispensing expired medicines.
- Preserve medicine details on prescriptions.

### 3.8 Billing

- Preserve invoice item descriptions and prices as snapshots.
- Prevent duplicate payment processing.
- Keep payment attempts, successful payments and refunds distinguishable.
- Handle external payment-provider operations outside long-running database transactions.
- Reconcile payment results safely.

### 3.9 Inpatient Management

- Prevent overlapping active allocations for the same bed.
- Preserve historical bed allocation records.
- Use database transactions and appropriate row locking.

### 3.10 Analytics

- Use operational tables as the source of truth.
- Add cached or precomputed dashboard metrics only when needed.
- Verify analytics against actual database records.

## 4. Global Database Validation Checklist

- [ ] Every table has a primary key.
- [ ] Foreign keys reference valid tables and columns.
- [ ] Unique constraints are defined.
- [ ] Required fields are NOT NULL.
- [ ] Monetary values use DECIMAL.
- [ ] Appropriate indexes are planned.
- [ ] Deletion behaviour protects historical data.
- [ ] Sensitive records have access restrictions.
- [ ] Important operations use database transactions.
- [ ] Concurrency scenarios have test cases.
- [ ] Audit records preserve important changes.
- [ ] Django migrations will be the primary schema-management mechanism.

## 5. Implementation Readiness

The database design is an initial logical and physical design proposal.

Before implementation:

1. Resolve the refinements listed above.
2. Finalise the custom user and permission model.
3. Verify all foreign-key relationships.
4. Confirm optional and mandatory relationships.
5. Review MySQL-specific constraints.
6. Validate transaction and concurrency strategies.
7. Create Django models and generate migrations.
8. Test the resulting database schema.

## 6. Final Design Status

**Database planning and documentation: Completed.**

**Django model implementation: Pending.**

**Database migration and testing: Pending.**

This document represents the review baseline for the MediCore database design. The schema may be refined during implementation when justified by business rules and testing.