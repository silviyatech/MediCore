# Day 7 – Appointment and Queue Management

**Project:** MediCore – Integrated Smart Hospital Management System  
**Development Day:** 7  
**Status:** Completed  
**Technology:** Python, Django, Django REST Framework, MySQL

---

## 1. Objective

The objective of Day 7 was to develop the Appointment and Queue Management module to manage patient appointments, validate doctor availability, prevent overlapping bookings, and manage daily consultation queues.

## 2. Features Implemented

- Appointment creation, listing, retrieval, cancellation and rescheduling.
- Doctor availability and schedule validation.
- Approved doctor leave validation.
- Prevention of overlapping appointments.
- Appointment status tracking.
- Appointment status history with timestamps and user information.
- Patient check-in and automatic queue number generation.
- Daily doctor-wise queue management.
- Queue actions: Call, Start Consultation, Complete and Skip.
- Appointment search, filtering, ordering and pagination.
- Role-based API permissions.
- Transaction handling and database row locking for important operations.

## 3. Database Models

### Appointment
Stores appointment details, including:
- Unique appointment number.
- Patient and doctor references.
- Appointment date and start/end times.
- Appointment type and status.
- Reason, notes and cancellation reason.
- Created-by user and timestamps.

### AppointmentStatusHistory
Maintains a record of appointment status changes, including:
- Previous status.
- New status.
- Remarks.
- User who made the change.
- Timestamp.

### QueueEntry
Stores daily queue information, including:
- Appointment reference.
- Doctor and queue date.
- Queue number.
- Queue status.
- Check-in, call and consultation timestamps.

## 4. API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET, POST | `/api/appointments/` | List and create appointments |
| GET | `/api/appointments/{id}/` | Retrieve appointment |
| PATCH | `/api/appointments/{id}/cancel/` | Cancel appointment |
| POST | `/api/appointments/{id}/check-in/` | Check in patient |
| PATCH | `/api/appointments/{id}/reschedule/` | Reschedule appointment |
| GET | `/api/appointments/{id}/history/` | View appointment history |
| GET | `/api/appointments/queue/` | View daily queue |
| POST | `/api/appointments/queue/{id}/call/` | Call patient |
| POST | `/api/appointments/queue/{id}/start/` | Start consultation |
| POST | `/api/appointments/queue/{id}/complete/` | Complete consultation |
| POST | `/api/appointments/queue/{id}/skip/` | Skip queue entry |

## 5. Appointment Validation and Business Rules

- Patients must be active.
- Doctors must be available for appointments.
- Appointment dates cannot be in the past.
- Appointment end time must be later than start time.
- Appointments must fit within the doctor's configured schedule.
- Approved doctor leave is considered during booking.
- Overlapping appointments are rejected.
- Cancelled and rescheduled appointments are excluded from active overlap checks.
- Duplicate patient check-ins are prevented.
- Important booking and queue operations use database transactions and row locking.

## 6. Queue Workflow

The queue follows this lifecycle:

**WAITING → CALLED → IN_CONSULTATION → COMPLETED**

A waiting or called entry can also be skipped.

Appointment statuses are updated alongside relevant queue actions, and status changes are recorded in the history table.

## 7. Manual Testing

The following operations were manually tested:

- Appointment creation.
- Duplicate and overlapping appointment rejection.
- Appointment listing and filtering.
- Appointment cancellation.
- Appointment rescheduling.
- Appointment history retrieval.
- Patient check-in.
- Daily queue listing.
- Calling a patient.
- Starting consultation.
- Completing consultation.
- Skipping a queue entry.

All reported manual tests were successful.

## 8. Automated Testing

The appointment module contains 19 automated API tests.

**Appointment test result:** 19/19 passed.

Combined regression testing covered:

| Module | Result |
|---|---|
| Accounts | Passed |
| Patients | Passed |
| Staff | Passed |
| Appointments | Passed |

**Combined regression result: 47/47 tests passed.**

Additional checks:
- Django system check completed successfully.
- Migration check completed successfully with no pending model changes.

## 9. Important Future Improvements

The following items should be addressed during later security and quality improvements:

- Enforce patient ownership when creating appointments.
- Restrict doctors to managing appointments and check-ins within their authorised scope.
- Reject same-day appointments whose start time has already passed.
- Validate appointment start times against the doctor's slot-duration intervals.
- Strengthen concurrency testing for simultaneous appointment bookings.

## 10. Day 7 Conclusion

The Appointment and Queue Management module has been implemented and tested successfully. It supports appointment scheduling, availability validation, cancellation, rescheduling, patient check-in, queue management and appointment history.

The module passed all 19 dedicated tests and the combined regression suite of 47 tests.

**Day 7 – Appointment and Queue Management: COMPLETED.**
