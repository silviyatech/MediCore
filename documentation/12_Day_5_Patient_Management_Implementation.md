# Day 5 – Patient Management Module Implementation

## 1. Objective
To develop a comprehensive Patient Management Module for MediCore, supporting patient registration, profile management, address management, emergency contacts, search, filtering and secure access.

## 2. Technologies Used
- Python 3.14
- Django
- Django REST Framework
- MySQL 8.4
- JWT Authentication
- Django Filters
- Postman
- Django Automated API Testing

## 3. Database Models Implemented

### Patient
- Unique patient number generation
- Personal and contact information
- Date of birth and gender
- Blood group
- Marital status and occupation
- Active/inactive status
- Optional user account association

### Patient Address
- Address type
- Address lines
- City, state and postal code
- Country
- Primary address indicator

### Emergency Contact
- Contact name
- Relationship
- Phone number
- Email address
- Primary contact indicator

## 4. API Features Implemented
- Patient registration
- Patient listing
- Individual patient retrieval
- Patient profile updates
- Patient soft deactivation
- Address creation, retrieval, updating and deletion
- Emergency contact creation, retrieval, updating and deletion
- Patient search
- Gender and blood group filtering
- Result ordering
- Pagination

## 5. Security Implementation
- JWT authentication
- Role-based patient-management permissions
- Super Administrator access
- Receptionist access
- Patient accounts restricted from administrative patient-management APIs
- Read-only patient association in address and emergency-contact serializers

## 6. Data Validation
- Future date-of-birth prevention
- Phone number validation
- Postal code validation
- Unique patient number generation
- Automatic patient association for addresses and emergency contacts

## 7. Testing Performed

### Manual Testing
All major patient-management API workflows were tested using Postman.

Verified:
- Patient creation and retrieval
- Patient profile updates
- Address management
- Emergency contact management
- Search and filtering
- Sorting
- Soft deactivation
- Role-based access restrictions

### Automated Testing
Created 11 automated API test cases.

**Result: 11/11 tests passed.**

## 8. Final Outcome
Successfully implemented the Patient Management Module with Django REST Framework and MySQL. The module supports patient profile management, related address and emergency-contact records, API-based search and filtering, soft deactivation, JWT authentication and role-based access control.

This module establishes the foundation for MediCore's appointment, medical records, laboratory and other hospital-management workflows.
