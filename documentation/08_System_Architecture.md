
# MediCore – System Architecture

## 1. Introduction

MediCore will follow a modular monolithic architecture.

The application will have a React frontend, Django backend, MySQL database and supporting services for background processing and real-time communication.

Each business module will be developed independently within the Django backend while sharing common authentication, permissions and database infrastructure.

## 2. Architecture Overview

The system will consist of the following layers:

1. Presentation Layer
2. API Layer
3. Business Logic Layer
4. Data Access Layer
5. Database Layer
6. Background Processing Layer
7. Real-Time Communication Layer

## 3. High-Level Architecture

```text
                 USERS
                   |
                   v
        REACT + TYPESCRIPT
          Presentation Layer
                   |
          HTTPS / REST APIs
                   |
                   v
       DJANGO REST FRAMEWORK
              API Layer
                   |
                   v
           DJANGO BACKEND
            Business Logic
                   |
       +-----------+-----------+
       |           |           |
       v           v           v
   AUTH & RBAC   10 MODULES   AUDIT
       |           |           |
       +-----------+-----------+
                   |
                   v
              DJANGO ORM
              Data Access
                   |
                   v
              MYSQL 8+
             Main Database

       Supporting Services
       -------------------

       REDIS + CELERY
       Background Tasks

       DJANGO CHANNELS
       WebSocket Updates

       FILE STORAGE
       Reports and Documents
```

## 4. Frontend Architecture

Technology: React + TypeScript

The frontend will provide role-specific interfaces for all eight user roles.

Responsibilities:

- Display dashboards.
- Manage forms and user interactions.
- Communicate with backend REST APIs.
- Handle authentication state.
- Display notifications.
- Support responsive layouts.
- Validate user input before submission.

### Frontend Structure

```text
frontend/
|
├── public/
|
└── src/
    |
    ├── assets/
    |
    ├── components/
    |
    ├── pages/
    |
    ├── layouts/
    |
    ├── services/
    |
    ├── hooks/
    |
    ├── context/
    |
    ├── types/
    |
    ├── utils/
    |
    └── routes/
```

## 5. Backend Architecture

Technology: Python + Django + Django REST Framework

The backend will contain separate Django applications for different hospital functions.

### Backend Structure

```text
backend/
|
├── config/
|
├── apps/
|   |
|   ├── accounts/
|   ├── patients/
|   ├── staff/
|   ├── appointments/
|   ├── medical_records/
|   ├── laboratory/
|   ├── pharmacy/
|   ├── billing/
|   ├── inpatient/
|   ├── notifications/
|   └── analytics/
|
├── common/
|
├── audit/
|
├── media/
|
├── manage.py
|
└── requirements.txt
```

### Backend Responsibilities

- Process API requests.
- Enforce authentication and permissions.
- Execute business logic.
- Validate data.
- Manage database transactions.
- Generate reports.
- Process notifications.
- Maintain audit logs.

## 6. Database Architecture

Technology: MySQL 8+

MySQL will act as the primary relational database.

It will maintain information about:

- Users and roles.
- Patients and medical history.
- Doctors and staff.
- Appointments and consultations.
- Laboratory tests and results.
- Medicines and inventory.
- Invoices and payments.
- Admissions and beds.
- Notifications and audit logs.

### Database Design Principles

- Use primary and foreign keys.
- Maintain referential integrity.
- Apply unique and check constraints.
- Use appropriate indexes.
- Use transactions for critical operations.
- Apply normalisation where appropriate.
- Use decimal data types for financial values.

Django ORM and migrations will be the primary mechanism for database access and schema management.

## 7. Authentication Architecture

MediCore will use JWT authentication.

Authentication workflow:

1. User submits login credentials.
2. Django verifies the credentials.
3. The backend issues an access token and refresh token.
4. The frontend uses the access token for protected API requests.
5. Django validates the token.
6. The backend checks role and object-level permissions.
7. Authorised requests are processed.

Sensitive tokens shall be stored and transmitted using appropriate security measures.

## 8. Background Processing Architecture

Technology: Redis + Celery

Celery will handle tasks that should not block normal API requests.

Examples:

- Appointment reminders.
- Email notifications.
- Scheduled expiry alerts.
- Low-stock notifications.
- Report generation.
- Periodic administrative summaries.

Redis will act as the message broker for Celery.

## 9. Real-Time Communication Architecture

Technology: Django Channels + WebSockets

Real-time communication will support:

- Appointment queue updates.
- Dashboard notifications.
- Relevant laboratory status updates.
- Administrative alerts.

WebSocket connections shall use authenticated users and appropriate access restrictions.

## 10. File and Document Management

The application will support controlled storage of:

- Laboratory reports.
- Patient documents.
- Discharge summaries.
- Generated invoices.
- Other authorised hospital documents.

Uploaded files shall have validation, restricted access and appropriate storage configuration.

## 11. Security Architecture

The system will implement:

- JWT authentication.
- Role-based access control.
- Object-level permission checks.
- HTTPS in production.
- Secure password hashing.
- Input validation.
- Protected file access.
- Audit logging.
- Secure environment configuration.

## 12. Deployment Architecture

The application will be deployed using a suitable cloud hosting environment.

Deployment components:

- React frontend hosting.
- Django backend hosting.
- Managed MySQL database.
- Redis service.
- Background Celery worker.
- Configured file storage.
- HTTPS and environment configuration.

## 13. Architecture Design Principles

1. Modularity – Each hospital module has a defined responsibility.
2. Reusability – Common services and components are shared.
3. Security – Access is controlled at the backend.
4. Scalability – Modules and infrastructure can be expanded.
5. Maintainability – Code is organised and documented.
6. Reliability – Critical operations use safe transactions.
7. Data Integrity – Database constraints protect relationships.

## 14. Expected Outcome

The architecture will provide a structured foundation for developing MediCore as a complete integrated hospital management application.

The modular design will support independent development and testing of hospital functions while maintaining consistent communication and shared data across the system.
