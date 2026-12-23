
# MediCore – Detailed Functional Requirements

## 1. Introduction

This document defines the detailed functional requirements of the ten major modules of MediCore.

Each module will contain specific operations, workflows, validations and expected system behaviour.

## 2. Patient Management Module

### 2.1 Patient Registration
- Register new patients.
- Generate a unique patient identification number.
- Capture personal and contact information.
- Record date of birth and demographic information.
- Store emergency contact details.
- Validate mandatory registration fields.

### 2.2 Patient Profiles
- View complete patient profiles.
- Update permitted personal information.
- Maintain patient contact information.
- Record allergies.
- Maintain medical history.

### 2.3 Patient Search
- Search using patient ID.
- Search using patient name.
- Search using phone number.
- Filter and paginate patient records.

### 2.4 Patient Record Management
- View patient appointment history.
- View consultation history according to permissions.
- View laboratory history.
- View billing history according to permissions.

## 3. Doctor and Staff Management Module

### 3.1 Doctor Management
- Register doctors.
- Maintain doctor profiles.
- Assign departments.
- Maintain specialisations.
- Manage doctor availability.
- View doctor appointment schedules.

### 3.2 Staff Management
- Register hospital employees.
- Assign staff roles.
- Maintain employee details.
- Update employment information.
- Manage staff leave records.

### 3.3 Department Management
- Create departments.
- Update department information.
- Assign doctors and staff.
- View department details.

### 3.4 Schedule Management
- Create doctor working schedules.
- Configure available time slots.
- Manage holidays and leave.
- Prevent overlapping schedules.

## 4. Appointment and Queue Management Module

### 4.1 Appointment Booking
- Book appointments for registered patients.
- Select doctors and departments.
- Display available appointment slots.
- Validate appointment availability.
- Generate appointment confirmation.

### 4.2 Appointment Management
- Reschedule appointments.
- Cancel appointments.
- Update appointment status.
- Maintain appointment history.

### 4.3 Queue Management
- Generate patient queue tokens.
- Display waiting patients.
- Update queue status.
- Track patient waiting time.
- Mark patients as completed or absent.

### 4.4 Advanced Scheduling
- Prevent double booking.
- Handle simultaneous booking requests safely.
- Support configurable appointment durations.
- Display doctor availability.

## 5. Electronic Medical Records Module

### 5.1 Consultation Management
- Create consultation records.
- Record consultation date and doctor.
- Maintain clinical notes.
- View previous consultations.

### 5.2 Vital Signs
- Record blood pressure.
- Record body temperature.
- Record pulse rate.
- Record respiratory rate.
- Record oxygen saturation.
- Record height and weight.

### 5.3 Diagnosis Management
- Record diagnoses.
- Maintain diagnosis history.
- Link diagnoses to consultations.

### 5.4 Prescription Management
- Create digital prescriptions.
- Add medicines and dosage instructions.
- Record frequency and duration.
- View previous prescriptions.
- Maintain prescription status.

Clinical records must be created or modified only by appropriately authorised healthcare personnel.

## 6. Laboratory Management Module

### 6.1 Test Catalogue
- Add laboratory tests.
- Update test information.
- Maintain test categories.
- Configure test charges.

### 6.2 Test Requests
- Create laboratory requests.
- Link requests to patients and consultations.
- Add multiple tests to a request.
- Track request status.

### 6.3 Sample Management
- Register sample collection.
- Generate sample identifiers.
- Track sample status.
- Record collection information.

### 6.4 Result Management
- Enter laboratory results.
- Upload supporting reports.
- Submit results for verification.
- Record verified results.
- Make verified reports available to authorised users.

## 7. Pharmacy and Inventory Management Module

### 7.1 Medicine Management
- Add medicines.
- Maintain medicine categories.
- Record medicine names and descriptions.
- Maintain dosage forms and strengths.

### 7.2 Batch Management
- Register medicine batches.
- Record manufacturing and expiry dates.
- Maintain batch quantities.
- Track batch availability.

### 7.3 Inventory Management
- Record stock purchases.
- Update stock quantities.
- Record dispensing transactions.
- Monitor low-stock levels.
- Generate inventory reports.

### 7.4 Prescription Dispensing
- Retrieve authorised prescriptions.
- Validate medicine availability.
- Prevent dispensing expired medicines.
- Deduct stock from appropriate batches.
- Maintain dispensing history.

### 7.5 Supplier Management
- Register suppliers.
- Maintain supplier details.
- Create purchase orders.
- Track purchase records.

## 8. Billing and Payment Management Module

### 8.1 Invoice Management
- Generate patient invoices.
- Add consultation charges.
- Add laboratory charges.
- Add medicine charges.
- Calculate invoice totals.
- Maintain invoice status.

### 8.2 Payment Management
- Record payments.
- Support configurable payment methods.
- Track partial and full payments.
- Generate payment receipts.
- Maintain payment history.

### 8.3 Refund Management
- Record authorised refunds.
- Maintain refund reasons.
- Track refund status.

### 8.4 Financial Reports
- Generate daily revenue reports.
- Generate monthly revenue reports.
- View outstanding balances.
- Analyse service-wise revenue.

## 9. Inpatient and Bed Management Module

### 9.1 Ward Management
- Create hospital wards.
- Maintain ward categories.
- Assign rooms to wards.

### 9.2 Bed Management
- Register beds.
- Track bed availability.
- Allocate beds to admitted patients.
- Transfer patients between beds.
- Prevent allocation of occupied beds.

### 9.3 Admission Management
- Register inpatient admissions.
- Record admission details.
- Link admissions to patients and authorised doctors.
- Maintain admission status.

### 9.4 Discharge Management
- Record discharge information.
- Generate discharge summaries.
- Release allocated beds.
- Maintain admission and discharge history.

## 10. Notification and Communication Module

### 10.1 Appointment Notifications
- Generate appointment confirmations.
- Notify users about rescheduling.
- Notify users about cancellations.
- Send appointment reminders.

### 10.2 Laboratory Notifications
- Notify authorised users when reports are verified.
- Notify patients when reports are available.

### 10.3 Billing Notifications
- Notify patients about generated invoices.
- Notify users about payment updates.

### 10.4 System Notifications
- Generate low-stock alerts.
- Generate relevant administrative notifications.
- Maintain notification history.
- Track read and unread status.

### 10.5 Real-Time Updates
- Implement WebSocket communication.
- Update relevant dashboards in real time.
- Restrict notification access to authorised recipients.

## 11. Admin Dashboard and Analytics Module

### 11.1 Hospital Overview
- Display total registered patients.
- Display total doctors and staff.
- Display appointment statistics.
- Display inpatient statistics.

### 11.2 Appointment Analytics
- Analyse daily and monthly appointments.
- Track completed and cancelled appointments.
- Analyse waiting queues.

### 11.3 Financial Analytics
- Display revenue summaries.
- Analyse billing information.
- Track outstanding balances.

### 11.4 Pharmacy Analytics
- Display medicine stock information.
- Identify low-stock medicines.
- Identify medicines approaching expiry.

### 11.5 Inpatient Analytics
- Display available beds.
- Display occupied beds.
- Calculate bed occupancy statistics.

### 11.6 Audit Monitoring
- Track important user activities.
- Record administrative operations.
- Maintain timestamps and responsible user information.

## 12. Cross-Module Integration Requirements

The modules must communicate through controlled backend workflows.

1. Patient registration shall make patient information available to authorised hospital modules.
2. Appointment booking shall use doctor schedules and patient information.
3. Completed consultations shall support prescription and laboratory request creation.
4. Laboratory requests shall be linked to patient consultations.
5. Verified laboratory results shall be available to authorised users.
6. Prescriptions shall connect with pharmacy dispensing.
7. Dispensing and hospital services shall connect with billing.
8. Admissions shall connect with bed allocation and billing.
9. Important operations shall generate relevant notifications.
10. Dashboard analytics shall retrieve data from the relevant modules.

## 13. Business Rules

- Every patient shall have a unique patient ID.
- Appointment slots shall not allow conflicting bookings.
- Only authorised doctors shall create clinical diagnoses and prescriptions.
- Laboratory results shall follow a defined verification workflow.
- Expired medicines shall not be dispensed.
- Inventory quantities shall not become negative.
- An occupied bed shall not be allocated to another patient.
- Payments shall be recorded against valid financial records.
- Refunds shall require appropriate authorisation.
- Sensitive operations shall be logged.
- Access to patient information shall be restricted by role and legitimate purpose.

## 14. Expected Outcome

All ten modules shall operate as interconnected components of one hospital management application.

The system shall support complete administrative and operational workflows while enforcing data integrity, security and appropriate access restrictions.
