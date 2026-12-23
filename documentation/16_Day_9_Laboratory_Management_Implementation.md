# Day 9 – Laboratory Management Implementation

## 1. Overview

Day 9 focused on developing the Laboratory Management module for MediCore, an Integrated Smart Hospital Management System.

The module manages laboratory test catalogues, laboratory orders, sample collection, sample processing, laboratory results, result verification, and patient laboratory reports.

The implementation uses Django, Django REST Framework, Django ORM, and MySQL.

## 2. Objectives

- Develop and manage laboratory test categories.
- Create and maintain a laboratory test catalogue.
- Allow authorized doctors and administrators to create laboratory orders.
- Manage sample collection and processing.
- Record laboratory test results.
- Implement result verification and approval.
- Provide authorized access to laboratory reports.
- Create a laboratory dashboard with operational statistics.
- Apply role-based access control.

## 3. Models Implemented

Eight database models were implemented.

### 3.1 LabCategory

Stores laboratory test categories.

Fields:
- name
- description
- is_active
- created_at
- updated_at

### 3.2 LabTest

Stores information about available laboratory tests.

Fields:
- category
- name
- code
- description
- price
- sample_type
- reference_range
- is_active
- created_at
- updated_at

Supported sample types include blood, urine, stool, swab, tissue, and other.

### 3.3 LabOrder

Stores laboratory orders created for patients.

Fields:
- order_number
- patient
- doctor
- medical_record
- ordered_by
- status
- clinical_notes
- ordered_at
- updated_at

Each order receives a unique automatically generated laboratory order number.

### 3.4 LabOrderItem

Stores individual tests included in a laboratory order.

Fields:
- lab_order
- lab_test
- price_at_order
- status
- created_at
- updated_at

A laboratory test cannot be added more than once to the same order.

### 3.5 LabSample

Stores sample collection and processing information.

Fields:
- sample_id
- order_item
- sample_type
- status
- collected_by
- collected_at
- received_at
- rejection_reason
- notes
- created_at
- updated_at

Each sample receives a unique sample ID.

### 3.6 LabSampleHistory

Maintains a history of laboratory sample status changes.

Fields:
- sample
- previous_status
- new_status
- changed_by
- notes
- changed_at

### 3.7 LabResult

Stores laboratory test results.

Fields:
- sample
- result_value
- unit
- reference_range
- flag
- technician_comments
- entered_by
- entered_at
- updated_at

Result flags include NORMAL, LOW, HIGH, CRITICAL, and ABNORMAL.

### 3.8 LabResultVerification

Stores laboratory result verification information.

Fields:
- result
- status
- reviewed_by
- review_notes
- reviewed_at
- created_at

Verification statuses include PENDING, VERIFIED, and REJECTED.

## 4. Serializers

The following serializers were implemented:

1. LabCategorySerializer
2. LabTestSerializer
3. LabOrderItemSerializer
4. LabOrderSerializer
5. LabSampleSerializer
6. LabSampleHistorySerializer
7. LabResultSerializer
8. LabResultVerificationSerializer

Serializer validations include:

- Required laboratory category and test information.
- Nonnegative test prices.
- Unique test codes.
- Active patient and doctor validation.
- Medical record and patient relationship validation.
- Prevention of inactive tests being ordered.
- Sample rejection reason validation.
- Prevention of result edits after verification.

## 5. Role-Based Access Control

The Laboratory Management module uses Django authentication and role-based permissions.

| Role | Access |
|---|---|
| Super Administrator | Full laboratory management |
| Doctor | Create laboratory orders and access authorized results |
| Laboratory Technician | Process samples and enter results |
| Nurse | Collect laboratory samples |
| Receptionist | View laboratory order information |
| Patient | View their own released laboratory reports |

Access is controlled using custom permission classes and role-based checks.

## 6. API Endpoints

The laboratory API uses the base URL:

`/api/laboratory/`

| Method | Endpoint | Purpose |
|---|---|---|
| GET, POST | `/categories/` | List and create categories |
| GET, PUT, PATCH, DELETE | `/categories/<id>/` | Retrieve and manage a category |
| GET, POST | `/tests/` | List and create laboratory tests |
| GET, PUT, PATCH, DELETE | `/tests/<id>/` | Retrieve and manage a test |
| GET, POST | `/orders/` | List and create laboratory orders |
| GET, PATCH | `/orders/<id>/` | Retrieve and update an order |
| GET | `/orders/<id>/items/` | Retrieve order items |
| POST | `/order-items/<id>/collect-sample/` | Collect a sample |
| GET | `/samples/` | List accessible samples |
| PATCH | `/samples/<id>/status/` | Update sample status |
| GET | `/samples/<id>/history/` | View sample history |
| GET, POST | `/samples/<id>/results/` | Retrieve and enter results |
| GET | `/results/` | List accessible results |
| GET | `/results/<id>/` | Retrieve a result |
| POST | `/results/<id>/verify/` | Verify or reject a result |
| GET | `/patient-reports/` | Retrieve the patient's released reports |
| GET | `/dashboard/` | Retrieve laboratory dashboard statistics |

## 7. Laboratory Workflow

The laboratory workflow follows these stages:

1. An authorized doctor or administrator creates a laboratory order.
2. One or more laboratory tests are added to the order.
3. An authorized nurse, technician, or administrator collects the sample.
4. The laboratory technician receives and processes the sample.
5. The technician enters the laboratory result.
6. An authorized administrator or doctor verifies or rejects the result.
7. Once verified, the sample and corresponding order item are marked completed.
8. The patient can access their released laboratory report.

Sample status transitions include:

- PENDING
- COLLECTED
- RECEIVED
- PROCESSING
- REJECTED
- COMPLETED

Sample status changes are recorded in the laboratory sample history.

## 8. Result Verification

Laboratory results require an authorized verification process.

- Results are entered by authorized laboratory personnel.
- Doctors can verify results for their own patients' orders.
- Administrators can verify laboratory results.
- Rejected results require review notes.
- Verified results cannot be edited through the implemented result creation workflow.
- Patients can access only their own completed and verified laboratory results.

The system records verification status, reviewer, review notes, and review timestamp.

## 9. Laboratory Dashboard

The laboratory dashboard provides operational statistics, including:

- Total laboratory orders.
- Pending laboratory orders.
- Samples awaiting processing.
- Completed laboratory tests.
- Rejected samples.
- Laboratory result statistics.

Dashboard access is restricted to authorized administrators and laboratory technicians.

## 10. Database Design and Integrity

Database integrity is maintained using Django ORM relationships and database constraints.

Important implementation decisions:

- UUID-based laboratory order numbers.
- UUID-based sample identifiers.
- Foreign key relationships between orders, patients, doctors, and medical records.
- Unique laboratory test codes.
- Unique test entries within an order.
- One-to-one relationships between order items and samples.
- One-to-one relationships between samples and results.
- Protected deletion for important historical laboratory records.
- Nonnegative laboratory test prices.
- Database indexes for frequently queried fields.

Transactions and row-level locking are used in critical order and sample operations to reduce inconsistent updates.

## 11. Manual API Testing

The following manual API operations were tested using Postman:

1. Created a laboratory category successfully.
2. Created a laboratory test successfully.
3. Retrieved the laboratory test catalogue successfully.
4. Retrieved patient information successfully.
5. Retrieved doctor information successfully.
6. Created a laboratory order successfully.

The laboratory order was created with a patient, doctor, test item, and clinical notes.

The API returned the generated order number and order information successfully.

## 12. Automated Testing

Automated tests were implemented in:

`backend/apps/laboratory/tests.py`

The test cases cover:

1. Laboratory category listing.
2. Laboratory test listing.
3. Laboratory order creation.
4. Laboratory sample collection.
5. Sample processing, result entry, and result verification.

Test command:

`python manage.py test apps.laboratory`

Test output:

- Tests discovered: 5
- Tests executed: 5
- Tests passed: 5
- Tests failed: 0
- Django system-check issues: 0

**Result: All 5 laboratory automated tests passed successfully.**

## 13. Files Created or Updated

The following files were created or updated:

- `backend/apps/laboratory/models.py`
- `backend/apps/laboratory/admin.py`
- `backend/apps/laboratory/serializers.py`
- `backend/apps/laboratory/permissions.py`
- `backend/apps/laboratory/views.py`
- `backend/apps/laboratory/urls.py`
- `backend/apps/laboratory/tests.py`
- `backend/config/urls.py`
- `backend/apps/laboratory/migrations/`

Database migrations were generated and successfully applied.

## 14. Security and Future Improvements

Potential improvements for future development include:

- More comprehensive object-level access restrictions.
- Private file storage and laboratory attachment validation.
- Stronger result correction and verification workflows.
- More comprehensive clinical reference-range validation.
- Expanded audit logging for sensitive laboratory data.
- Additional automated tests for unauthorized access and invalid status transitions.
- More detailed dashboard analytics.

Laboratory results are recorded and verified by authorized professionals. The system does not independently diagnose patients or prescribe treatment.

## 15. Day 9 Conclusion

The Laboratory Management module was implemented successfully as part of the MediCore Hospital Management System.

The module supports laboratory categories, test catalogues, laboratory orders, sample collection, sample processing, result entry, verification, patient reports, and dashboard statistics.

The implementation includes eight database models, serializers, custom permissions, API endpoints, database constraints, and automated tests.

All five laboratory automated tests passed successfully.

**Day 9 Status: Laboratory Management implementation completed.**