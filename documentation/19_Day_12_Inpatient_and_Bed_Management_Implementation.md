# Day 12 – Inpatient and Bed Management Implementation

## 1. Module Overview

The Inpatient and Bed Management module is responsible for managing patients who require hospital admission, inpatient treatment, room and bed allocation, bed transfers, and discharge procedures.

This module provides structured inpatient workflows while maintaining accurate bed availability, admission status, allocation history, and discharge records.

It is developed as part of **MediCore – Integrated Smart Hospital Management System**.

### Objectives

- Manage hospital wards, rooms, and beds.
- Register and manage inpatient admissions.
- Allocate available beds to admitted patients.
- Release beds when patients are transferred or discharged.
- Transfer patients between beds.
- Generate and maintain discharge summaries.
- Track admission status changes.
- Enforce role-based access control.
- Maintain database consistency through validation and transactions.

## 2. Technology Stack

| Component | Technology |
|---|---|
| Backend | Python |
| Framework | Django 6.1.4 |
| API Framework | Django REST Framework |
| Database | MySQL 8.4.13 |
| Authentication | JWT |
| Authorization | Role-Based Access Control |
| ORM | Django ORM |
| Testing | Django REST Framework APITestCase |

## 3. Application Structure

The module is implemented inside:

`backend/apps/inpatient/`

Main files:

- `models.py` – Database models and relationships.
- `serializers.py` – Serialization and input validation.
- `views.py` – API business logic and workflows.
- `permissions.py` – Role-based access permissions.
- `urls.py` – API endpoint routing.
- `admin.py` – Django Admin registration.
- `tests.py` – Automated API tests.

## 4. Database Models

Eight database models were implemented.

### 4.1 Ward

Represents a hospital ward.

**Important fields:**

- `name`
- `code`
- `ward_type`
- `description`
- `floor_number`
- `is_active`
- `created_at`
- `updated_at`

**Ward types:**

- GENERAL
- PRIVATE
- ICU
- NICU
- PEDIATRIC
- MATERNITY
- EMERGENCY
- SURGICAL
- OTHER

Ward names and codes are unique.

### 4.2 Room

Represents a room belonging to a hospital ward.

**Important fields:**

- `ward`
- `room_number`
- `room_type`
- `capacity`
- `is_active`
- `created_at`
- `updated_at`

**Database constraints:**

- Room number must be unique within a ward.
- Room capacity must be at least one.
- Capacity cannot be reduced below the existing number of beds.

### 4.3 Bed

Represents an individual hospital bed.

**Important fields:**

- `room`
- `bed_number`
- `bed_type`
- `status`
- `daily_charge`
- `is_active`
- `created_at`
- `updated_at`

**Bed statuses:**

- AVAILABLE
- OCCUPIED
- RESERVED
- MAINTENANCE
- INACTIVE

Each bed belongs to a room.

The system validates room and ward availability before allowing bed allocation.

An allocated bed cannot be deactivated or changed to an incompatible status while an active allocation exists.

### 4.4 InpatientAdmission

Stores inpatient admission information.

**Important fields:**

- `admission_number`
- `patient`
- `attending_doctor`
- `appointment`
- `admission_type`
- `admission_status`
- `admission_date`
- `expected_discharge_date`
- `actual_discharge_date`
- `admission_reason`
- `clinical_notes`
- `admitted_by`
- `discharged_by`
- `created_at`
- `updated_at`

**Admission types:**

- EMERGENCY
- PLANNED
- REFERRAL

**Admission statuses:**

- ADMITTED
- UNDER_TREATMENT
- DISCHARGE_PENDING
- DISCHARGED
- CANCELLED

Admission numbers are generated automatically and are unique.

The system validates patient activity, doctor availability, appointment ownership, expected discharge dates, and duplicate active admissions.

### 4.5 BedAllocation

Maintains the relationship between an inpatient admission and an allocated bed.

**Important fields:**

- `admission`
- `bed`
- `allocated_at`
- `released_at`
- `allocation_status`
- `allocated_by`
- `release_notes`

**Allocation statuses:**

- ACTIVE
- RELEASED
- TRANSFERRED
- CANCELLED

The system prevents a bed from being allocated to multiple active admissions.

Allocation and release operations use database transactions and row-level locking to protect against conflicting concurrent operations.

### 4.6 BedTransfer

Stores patient bed transfer requests and their completion status.

**Important fields:**

- `transfer_number`
- `admission`
- `from_bed`
- `to_bed`
- `transfer_status`
- `transfer_reason`
- `requested_by`
- `approved_by`
- `requested_at`
- `completed_at`

**Transfer statuses:**

- PENDING
- COMPLETED
- CANCELLED

The system validates that the source and destination beds are different, the source bed has an active allocation, and the destination bed is available.

Completed transfers update both bed statuses and the associated allocation records.

### 4.7 DischargeSummary

Stores the patient's inpatient discharge information.

**Important fields:**

- `admission`
- `discharge_type`
- `final_diagnosis`
- `treatment_summary`
- `procedures_performed`
- `medications_on_discharge`
- `follow_up_instructions`
- `discharge_notes`
- `discharged_by`
- `created_at`
- `updated_at`

**Discharge types:**

- NORMAL
- REFERRED
- LEFT_AGAINST_ADVICE
- TRANSFERRED
- DEATH

Each admission can have only one discharge summary.

### 4.8 InpatientStatusHistory

Maintains an audit trail of inpatient admission status changes.

**Important fields:**

- `admission`
- `previous_status`
- `new_status`
- `changed_by`
- `notes`
- `changed_at`

Every recorded status transition stores the previous status, new status, responsible user, and timestamp.

## 5. Serializers and Validation

The following serializers were implemented:

- `WardSerializer`
- `RoomSerializer`
- `BedSerializer`
- `InpatientAdmissionSerializer`
- `BedAllocationSerializer`
- `BedTransferSerializer`
- `DischargeSummarySerializer`
- `InpatientStatusHistorySerializer`

### Important Validations

- Ward names and codes must be unique.
- Room capacity must be valid and cannot be lower than the existing bed count.
- Beds can only be allocated in active rooms and wards.
- Active allocations prevent incompatible bed status changes.
- Patients must be active before admission.
- Attending doctors must be available and actively employed.
- Duplicate active admissions are rejected.
- Expected discharge dates cannot precede admission dates.
- Invalid admission status transitions are rejected.
- A bed must be available before allocation.
- A patient must have an active source-bed allocation before transfer.
- Destination beds must be available.
- Duplicate discharge summaries are prevented.

## 6. Role-Based Access Control

Access is controlled through custom permission classes and role-checking helper functions.

The module supports the following roles:

| Role | Main Access |
|---|---|
| Super Administrator | Full inpatient management |
| Receptionist | Admission and bed-management operations according to permissions |
| Doctor | Admission, transfer and discharge-related operations |
| Nurse | Bed allocation and transfer-related operations |
| Patient | Permitted inpatient information viewing |

### Implemented Permission Classes

- `CanViewInpatient`
- `CanManageWardsAndRooms`
- `CanManageBeds`
- `CanManageAdmissions`
- `CanManageBedAllocations`
- `CanManageBedTransfers`
- `CanManageDischarges`
- `IsReadOnlyOrInpatientStaff`

All protected API endpoints require authentication.

## 7. API Endpoints

Base URL:

`/api/inpatient/`

### Ward Management

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/wards/` | List wards |
| POST | `/wards/` | Create ward |
| GET | `/wards/<pk>/` | Retrieve ward |
| PUT/PATCH | `/wards/<pk>/` | Update ward |

### Room Management

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/rooms/` | List rooms |
| POST | `/rooms/` | Create room |
| GET | `/rooms/<pk>/` | Retrieve room |
| PUT/PATCH | `/rooms/<pk>/` | Update room |

### Bed Management

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/beds/` | List beds |
| POST | `/beds/` | Create bed |
| GET | `/beds/<pk>/` | Retrieve bed |
| PUT/PATCH | `/beds/<pk>/` | Update bed |
| GET | `/beds/availability/` | View bed availability |
| GET | `/dashboard/` | View inpatient dashboard |

### Admission Management

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/admissions/` | List admissions |
| POST | `/admissions/` | Create admission |
| GET | `/admissions/<pk>/` | Retrieve admission |
| PUT/PATCH | `/admissions/<pk>/` | Update admission |
| POST | `/admissions/<admission_id>/status/` | Change admission status |
| POST | `/admissions/<admission_id>/discharge/` | Discharge patient |

### Bed Allocation

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/allocations/` | List allocations |
| POST | `/allocations/` | Allocate bed |
| POST | `/allocations/<pk>/release/` | Release allocated bed |

### Bed Transfer

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/transfers/` | List transfers |
| POST | `/transfers/` | Create and process transfer |

### Admission History

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/admissions/<admission_id>/history/` | View admission status history |

## 8. Business Logic and Workflows

### 8.1 Inpatient Admission Workflow

1. An authorized user creates an inpatient admission.
2. The system validates the patient and attending doctor.
3. The system checks for an existing active admission.
4. A unique admission number is generated.
5. The admission is saved with its initial status.
6. An initial status-history record is created.

### 8.2 Bed Allocation Workflow

1. An authorized user selects an admission and available bed.
2. The system locks the admission and bed records.
3. The system validates the admission and bed status.
4. An active bed allocation is created.
5. The bed status changes to OCCUPIED.

### 8.3 Bed Release Workflow

1. The active allocation is retrieved.
2. The related admission and bed records are locked.
3. The allocation is marked as RELEASED.
4. The release timestamp and notes are recorded.
5. The bed status changes to AVAILABLE.

### 8.4 Bed Transfer Workflow

1. An authorized user requests a transfer.
2. The system validates the admission and source allocation.
3. The destination bed is checked for availability.
4. The related records are locked inside a transaction.
5. The source allocation is marked as TRANSFERRED.
6. The source bed becomes AVAILABLE.
7. A new active allocation is created for the destination bed.
8. The destination bed becomes OCCUPIED.
9. The transfer is marked as COMPLETED.

### 8.5 Patient Discharge Workflow

1. An authorized user submits discharge information.
2. The system validates the admission and discharge details.
3. A discharge summary is created.
4. The active bed allocation is released.
5. The bed becomes AVAILABLE.
6. The admission status changes to DISCHARGED.
7. The actual discharge date and responsible user are recorded.
8. A status-history entry is created.

## 9. Database Integrity and Transaction Management

The module uses Django ORM relationships and database constraints to maintain data consistency.

Important relationships include:

- One ward can contain multiple rooms.
- One room can contain multiple beds.
- One patient can have multiple historical admissions.
- One admission can have multiple bed-allocation records over time.
- One admission can have multiple transfer records.
- One admission can have one discharge summary.
- One admission can have multiple status-history records.

### Integrity Measures

- Foreign keys use appropriate deletion protection.
- Unique constraints prevent duplicate ward codes and room/bed numbers within their parent records.
- Check constraints validate room capacity, daily charges, transfer source/destination, admission discharge dates and allocation timestamps.
- Database transactions protect allocation, release, transfer and discharge workflows.
- Row-level locking is used to reduce conflicting concurrent operations.

## 10. Django Admin Integration

All eight models were registered in Django Admin.

Administrative interfaces support the management and inspection of:

- Wards
- Rooms
- Beds
- Inpatient admissions
- Bed allocations
- Bed transfers
- Discharge summaries
- Inpatient status history

ModelAdmin configurations provide useful list displays, filters, search fields and related allocation information.

## 11. Automated Testing

Automated API tests were implemented in:

`backend/apps/inpatient/tests.py`

**Test execution command:**

```powershell
python manage.py test apps.inpatient
```

**Testing result:**

- Total tests: 20
- Passed: 20
- Failed: 0

### Tested Functional Areas

1. Ward creation.
2. Ward listing.
3. Room creation.
4. Room capacity validation.
5. Bed creation.
6. Bed availability.
7. Inpatient dashboard.
8. Admission creation.
9. Initial admission status history.
10. Duplicate active admission prevention.
11. Admission listing.
12. Admission status updates.
13. Invalid status transition rejection.
14. Admission status history retrieval.
15. Bed allocation.
16. Bed release.
17. Duplicate active bed allocation prevention.
18. Patient bed transfer.
19. Patient discharge.
20. Unauthenticated API access rejection.

The automated test suite passed successfully.

## 12. Day 12 Completion Summary

The Inpatient and Bed Management module has been implemented with database models, serializers, validation, API views, permissions, routing, Django Admin integration and automated tests.

The module supports the complete inpatient lifecycle, from admission and bed allocation through transfers and discharge.

### Completed Features

- [x] Ward management
- [x] Room management
- [x] Bed management
- [x] Bed availability tracking
- [x] Inpatient admission management
- [x] Admission status transitions
- [x] Bed allocation
- [x] Bed release
- [x] Bed transfer
- [x] Discharge summary
- [x] Admission status history
- [x] Role-based access control
- [x] Database integrity constraints
- [x] Transaction-based critical workflows
- [x] Django Admin integration
- [x] 20 automated tests passed

**Day 12 Status: COMPLETED**

The MediCore project now includes an implemented inpatient workflow alongside the previously completed authentication, patient, staff, appointment, medical records, laboratory, pharmacy and billing modules.

---

*Project: MediCore – Integrated Smart Hospital Management System*  
*Module: Inpatient and Bed Management*  
*Development Day: 12*  
*Status: Completed*