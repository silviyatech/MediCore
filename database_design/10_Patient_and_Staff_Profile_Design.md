# Patient and Staff Profile Design

## 1. Purpose

This document defines the database structure and relationships for patient and staff profiles in MediCore.

The system separates authentication information from personal, professional and hospital-specific profile information.

## 2. User Account Structure

The `users` table will be the central authentication table.

It will be implemented using Django's custom user model based on `AbstractUser`.

### Important Fields

| Field | Description |
|---|---|
| id | Primary key |
| email | Unique login email |
| password | Hashed password |
| first_name | First name |
| last_name | Last name |
| phone_number | Contact number |
| is_active | Account activation status |
| is_staff | Django staff status |
| is_superuser | Superuser status |
| date_joined | Account creation date |

Email will be the unique login identifier.

Passwords must always be stored as secure password hashes through Django authentication.

## 3. Patient Profile Design

The `patients` table stores hospital-specific patient information.

### Important Fields

| Field | Description |
|---|---|
| id | Primary key |
| user_id | Optional foreign key to users |
| patient_number | Unique hospital patient number |
| date_of_birth | Date of birth |
| gender | Gender |
| blood_group | Blood group |
| address | Residential address |
| emergency_contact_name | Emergency contact name |
| emergency_contact_phone | Emergency contact number |
| registration_date | Patient registration date |
| is_active | Patient record status |
| created_at | Creation timestamp |
| updated_at | Last update timestamp |

### Patient Account Relationship

- A patient may have a user account.
- A patient can exist without an online account.
- One user account can be linked to at most one patient profile.
- A patient profile can have only one linked user account.
- The `user_id` field is nullable and unique.
- Receptionists can register patients without creating login credentials.
- Patients can access their own permitted records after authentication.

## 4. Staff Profile Design

The `staff` table stores information about hospital employees.

### Important Fields

| Field | Description |
|---|---|
| id | Primary key |
| user_id | Foreign key to users |
| employee_number | Unique employee number |
| department_id | Foreign key to departments |
| designation | Job designation |
| employment_type | Employment category |
| joining_date | Date of joining |
| qualification | Professional qualification |
| is_active | Employment status |
| created_at | Creation timestamp |
| updated_at | Last update timestamp |

###