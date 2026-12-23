# Day 4 – Authentication and User Management

## Objective
Implement a secure authentication and user management foundation for MediCore using Django REST Framework and JWT.

## Technologies
- Python
- Django
- Django REST Framework
- MySQL
- Simple JWT
- Django Groups and Permissions
- Postman
- Automated API Testing

## Implemented Features
1. Custom Django User model with unique email authentication.
2. Patient registration with password hashing.
3. Email-based login using JWT.
4. Access token and refresh token generation.
5. Protected user profile API.
6. Token refresh functionality with rotation.
7. Logout functionality with refresh-token blacklisting.
8. Custom User administration in Django Admin.
9. Eight hospital roles using Django Groups.
10. Automatic Patient group assignment during public registration.

## API Endpoints

| Endpoint | Method | Purpose |
|---|---|---|
| /api/auth/register/ | POST | Patient registration |
| /api/auth/login/ | POST | Email login |
| /api/auth/token/refresh/ | POST | Refresh JWT |
| /api/auth/profile/ | GET | User profile |
| /api/auth/logout/ | POST | Logout |

## Hospital Roles
1. Super Administrator
2. Receptionist
3. Doctor
4. Nurse
5. Laboratory Technician
6. Pharmacist
7. Accountant
8. Patient

## Automated Testing

Total tests: 6

Passed: 6

Failed: 0

Test coverage:
- Patient registration
- Duplicate email rejection
- Email login
- Invalid login rejection
- Authenticated profile access
- Unauthenticated profile rejection

## Outcome
The authentication foundation was implemented and tested successfully. MediCore now supports email-based JWT authentication, patient registration, protected profile access, token refresh, logout and role-group assignment.

**Status: Day 4 Completed.**