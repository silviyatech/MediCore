# Day 6 – Doctor and Staff Management Implementation

**Project:** MediCore – Integrated Smart Hospital Management System  
**Development Day:** 6  
**Module:** Doctor and Staff Management  
**Status:** Completed

---

## 1. Objective

The objective of Day 6 was to implement the Doctor and Staff Management module, allowing hospital administrators to manage departments, employee profiles, doctor information, staff schedules, and leave requests.

The module was developed using Django REST Framework and MySQL.

## 2. Functional Components Implemented

### 2.1 Department Management
- Create hospital departments.
- View department records.
- Search and filter departments.
- Store department names, unique codes, descriptions, and active status.

### 2.2 Staff Profile Management
- Create and manage staff profiles.
- Link staff profiles to Django user accounts.
- Assign staff members to departments.
- Generate unique employee identification numbers.
- Store employee contact and employment information.
- Validate email addresses and employee details.

### 2.3 Doctor Profile Management
- Maintain doctor-specific profiles.
- Store medical specialization and qualifications.
- Store unique medical licence numbers.
- Record years of experience.
- Configure consultation fees.
- Manage appointment availability.
- Validate that the linked staff account has the Doctor role.

### 2.4 Staff Schedule Management
- Configure weekly staff schedules.
- Define working days and time ranges.
- Configure appointment slot duration.
- Enable or disable schedule availability.
- Detect and reject overlapping schedules.

### 2.5 Staff Leave Management
- Create staff leave requests.
- Support different leave types.
- Track leave start and end dates.
- Maintain pending, approved, and rejected statuses.
- Record administrator review information and remarks.
- Prevent invalid date ranges and past leave requests.
- Use database transactions when reviewing leave requests.

## 3. Database Models

The following Django models were implemented:

| Model | Purpose |
|---|---|
| Department | Hospital department information |
| Staff | Employee profile information |
| DoctorProfile | Doctor-specific information |
| StaffSchedule | Weekly working schedules |
| StaffLeave | Employee leave records |

## 4. API Development

The following API endpoint groups were implemented:

| Endpoint | Function |
|---|---|
| `/api/staff/departments/` | Department management |
| `/api/staff/` | Staff listing and creation |
| `/api/staff/<id>/` | Staff details |
| `/api/staff/doctors/` | Doctor profile management |
| `/api/staff/schedules/` | Staff schedule management |
| `/api/staff/leaves/` | Staff leave management |
| `/api/staff/leaves/<id>/review/` | Leave approval or rejection |

The APIs support appropriate HTTP methods, validation, authentication, and permission checks.

## 5. Security and Validation

The module incorporates:

- JWT-based authentication.
- Role-based access control using Django Groups.
- Permission restrictions for staff management.
- Doctor role validation for doctor profiles.
- Unique employee and medical licence identifiers.
- Email consistency validation between staff profiles and linked user accounts.
- Schedule overlap validation.
- Leave date validation.
- Transaction-safe leave review operations.

## 6. Automated Testing

Created automated API tests using Django REST Framework's `APITestCase`.

The test suite includes:

1. Department creation.
2. Department listing.
3. Staff creation.
4. Staff listing.
5. Staff detail retrieval.
6. Doctor profile creation.
7. Staff schedule creation.
8. Overlapping schedule rejection.
9. Leave request creation.
10. Leave approval.
11. Patient access restriction.

**Test command:**

```powershell
python manage.py test apps.staff
```

The test suite was updated to assign the appropriate Doctor and Nurse roles to its test accounts.

## 7. Technologies Used

- Python 3.14
- Django
- Django REST Framework
- MySQL 8.4
- Django ORM
- Django Groups and Permissions
- JWT Authentication
- Django Test Framework
- Visual Studio Code

## 8. Day 6 Deliverables

- Department management APIs.
- Staff profile management APIs.
- Doctor profile management APIs.
- Staff schedule management APIs.
- Staff leave management APIs.
- Model validation and database constraints.
- Role-based access restrictions.
- Automated API test suite.

## 9. Outcome

The Doctor and Staff Management module was implemented as part of MediCore's modular hospital management backend.

The module establishes the staff and doctor information required for future appointment booking, patient care, and hospital administration workflows.

**Day 6 Status: COMPLETED**

---

**Next Development Day:** Day 7 – Appointment and Queue Management