
# MediCore – Software Requirements Specification (SRS)

## 1. Introduction

### 1.1 Purpose

This Software Requirements Specification (SRS) defines the functional and non-functional requirements of MediCore, an Integrated Smart Hospital Management System.

It describes the system's features, user roles, operational requirements, technical requirements and expected behaviour.

### 1.2 Scope

MediCore is a centralised web-based hospital management application that integrates ten major functional modules.

The system will allow authorised hospital personnel and patients to access relevant services through role-specific interfaces.

### 1.3 Intended Audience

- Project developers
- Project supervisors
- Hospital administrators
- Academic evaluators
- Software testers
- End users

## 2. Overall System Description

### 2.1 Product Perspective

MediCore will operate as a modular full-stack web application.

The React frontend will communicate with the Django backend through REST APIs. The backend will manage business logic, authentication, permissions and database operations.

MySQL will store application data. Redis and Celery will support background processing, while Django Channels will support real-time communication.

### 2.2 Product Functions

The system will provide:

1. Patient registration and management.
2. Doctor and staff management.
3. Appointment and queue management.
4. Electronic medical records.
5. Laboratory management.
6. Pharmacy and inventory management.
7. Billing and payment management.
8. Inpatient and bed management.
9. Notification and communication.
10. Admin dashboard and analytics.

### 2.3 User Classes

The system supports eight user roles:

- Super Administrator
- Receptionist
- Doctor
- Nurse
- Laboratory Technician
- Pharmacist
- Accountant
- Patient

Each role will have defined permissions and restricted access to relevant information.

## 3. Functional Requirements

### FR-01: Authentication and User Management

- The system shall allow authorised users to log in securely.
- The system shall support user registration where permitted.
- The system shall implement JWT authentication.
- The system shall support role-based access control.
- The system shall allow authorised administrators to manage user accounts.
- The system shall support secure logout and token refresh.

### FR-02: Patient Management

- The system shall register new patients.
- The system shall generate unique patient IDs.
- The system shall maintain patient profiles.
- The system shall store emergency contacts and allergies.
- The system shall maintain patient medical history.
- The system shall support patient search and record retrieval.

### FR-03: Doctor and Staff Management

- The system shall maintain doctor and staff profiles.
- The system shall manage departments and specialisations.
- The system shall maintain doctor schedules.
- The system shall manage staff roles and permissions.
- The system shall support staff leave management.

### FR-04: Appointment and Queue Management

- The system shall allow authorised users to book appointments.
- The system shall display doctor availability.
- The system shall support appointment cancellation and rescheduling.
- The system shall prevent conflicting bookings.
- The system shall generate queue tokens.
- The system shall track appointment status.

### FR-05: Electronic Medical Records

- The system shall maintain digital consultation records.
- The system shall record patient vital signs.
- The system shall store diagnoses and clinical notes.
- The system shall support digital prescriptions.
- The system shall maintain consultation history.
- The system shall restrict access to authorised medical personnel.

### FR-06: Laboratory Management

- The system shall maintain a laboratory test catalogue.
- The system shall allow authorised users to create test requests.
- The system shall track sample collection.
- The system shall allow laboratory technicians to enter results.
- The system shall support result verification.
- The system shall generate laboratory reports.

### FR-07: Pharmacy and Inventory Management

- The system shall maintain medicine information.
- The system shall manage suppliers and purchase records.
- The system shall track medicine batches and expiry dates.
- The system shall update inventory after dispensing.
- The system shall generate low-stock alerts.
- The system shall prevent dispensing of expired or unavailable stock.

### FR-08: Billing and Payment Management

- The system shall generate invoices.
- The system shall calculate applicable service charges.
- The system shall record payment transactions.
- The system shall track outstanding balances.
- The system shall support authorised refunds.
- The system shall generate billing reports.

### FR-09: Inpatient and Bed Management

- The system shall manage wards, rooms and beds.
- The system shall register patient admissions.
- The system shall allocate available beds.
- The system shall support bed transfers.
- The system shall track bed occupancy.
- The system shall maintain discharge records.

### FR-10: Notification and Communication

- The system shall generate appointment notifications.
- The system shall notify authorised users about laboratory results.
- The system shall generate billing notifications.
- The system shall support real-time application updates.
- The system shall support scheduled background notifications.

### FR-11: Admin Dashboard and Analytics

- The system shall display hospital operational statistics.
- The system shall provide patient and appointment analytics.
- The system shall display revenue summaries.
- The system shall provide doctor workload information.
- The system shall display inventory and bed occupancy statistics.
- The system shall maintain administrative activity logs.

## 4. Non-Functional Requirements

### 4.1 Security

- Passwords shall be securely hashed.
- APIs shall enforce authentication and authorisation.
- Sensitive information shall be accessible only to authorised users.
- The application shall use HTTPS in deployment.
- Important operations shall be recorded in audit logs.

### 4.2 Performance

- Common application operations should respond within an agreed performance target under normal test conditions.
- Database queries shall be optimised using suitable indexes.
- Pagination shall be implemented for large datasets.
- Background tasks shall handle suitable time-consuming operations.

### 4.3 Reliability

- Database transactions shall maintain data consistency.
- The application shall handle invalid requests and failures safely.
- Critical operations shall avoid partial updates.
- Backup and recovery procedures shall be documented.

### 4.4 Scalability

- The application shall use modular architecture.
- The backend shall support future module expansion.
- Database queries and APIs shall be designed for increasing data volumes.

### 4.5 Usability

- The interface shall be responsive.
- Each user role shall have a relevant dashboard.
- Forms shall provide meaningful validation messages.
- Navigation shall be consistent and understandable.

### 4.6 Maintainability

- Code shall follow a modular structure.
- Reusable components and services shall be implemented.
- API documentation shall be maintained.
- Automated tests shall cover important business operations.

### 4.7 Compatibility

- The application shall support modern web browsers.
- The frontend shall support desktop, tablet and mobile screen sizes.

## 5. Hardware Requirements

### Development Environment

- Computer or laptop.
- Minimum 8 GB RAM recommended.
- Modern multi-core processor.
- Sufficient storage for project files and development tools.
- Stable internet connection.

## 6. Software Requirements

- Windows, Linux or macOS.
- Visual Studio Code.
- Python.
- Node.js and npm.
- Django and Django REST Framework.
- MySQL Server 8+.
- Redis.
- Git and GitHub.
- Modern web browser.

## 7. Database Requirements

- MySQL shall be used as the primary relational database.
- Tables shall use appropriate primary and foreign keys.
- Database constraints shall maintain data integrity.
- Suitable indexes shall improve query performance.
- Transactions shall protect critical operations.
- Sensitive information shall receive appropriate protection.
- Database backups shall be supported.

## 8. System Constraints

- Users must authenticate before accessing protected features.
- Users can perform only operations allowed by their assigned permissions.
- Clinical records must be handled with appropriate access restrictions.
- Critical financial and inventory operations must maintain data consistency.
- The system shall initially use synthetic demonstration data.

## 9. Assumptions and Dependencies

- The hospital has access to computers or supported mobile devices.
- Users have basic knowledge of web applications.
- The application has access to a configured MySQL database.
- Redis is available for the configured background and real-time services.
- Internet connectivity is available for the deployed application.
- External payment, SMS or email services will require appropriate provider integration.

## 10. Acceptance Criteria

The project will be considered functionally complete when:

1. All ten major modules are implemented.
2. All eight user roles have appropriate access restrictions.
3. Major workflows operate correctly.
4. Appointment conflicts are prevented.
5. Pharmacy inventory updates correctly.
6. Billing calculations and payment records work correctly.
7. Inpatient bed allocation works correctly.
8. Notifications function as designed.
9. Dashboard analytics display consistent information.
10. Important workflows pass integration and security tests.
11. The application is deployed and documented.
