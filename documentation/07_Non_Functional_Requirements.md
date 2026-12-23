
# MediCore – Non-Functional Requirements

## 1. Introduction

Non-functional requirements define the quality attributes, performance expectations, security standards and operational characteristics of MediCore.

These requirements ensure that the application is secure, reliable, maintainable, scalable and user-friendly.

## 2. Security Requirements

### 2.1 Authentication
- The system shall implement secure JWT authentication.
- Passwords shall be stored using Django's secure password hashing.
- Access tokens shall have configurable expiration.
- Refresh tokens shall be handled securely.
- Authentication failures shall be handled safely.

### 2.2 Authorisation
- The system shall implement Role-Based Access Control.
- Every protected backend endpoint shall enforce appropriate permissions.
- Object-level permissions shall protect individual patient records.
- Users shall not access another patient's restricted information.
- Privileged administrative operations shall require appropriate authorisation.

### 2.3 Data Protection
- HTTPS shall be enforced in production.
- Sensitive configuration shall be stored in environment variables or a secure secret manager.
- Uploaded files shall be validated and access-controlled.
- Sensitive information shall not be unnecessarily exposed in API responses or application logs.
- Database backups shall be protected.

### 2.4 Application Security
- Input validation shall be implemented.
- Django ORM shall be used for normal database access.
- Unsafe SQL execution shall be avoided.
- CSRF, XSS and other relevant web security risks shall be addressed.
- Dependencies shall be reviewed and updated.
- Security-sensitive activities shall be audited.

## 3. Performance Requirements

- Common API operations should target a response time of under 2 seconds under defined normal test conditions.
- Dashboard summaries should target a response time of under 3 seconds under defined test conditions.
- Database indexes shall be created for frequently queried fields.
- Large datasets shall use pagination.
- Unnecessary database queries shall be minimised.
- Suitable background tasks shall be processed asynchronously.
- Performance shall be measured using repeatable test conditions.

## 4. Reliability Requirements

- Critical database operations shall use transactions.
- Failed operations shall not leave partially updated records.
- The system shall handle invalid input and unexpected errors gracefully.
- Important financial and inventory operations shall maintain consistency.
- Database backup and recovery procedures shall be documented.
- The system shall provide meaningful error messages without exposing sensitive technical details.

## 5. Scalability Requirements

- The application shall use a modular architecture.
- Additional hospital departments shall be supported in the future.
- The database shall support increasing patient and transaction volumes.
- Background tasks shall be processed through a task queue.
- APIs shall be designed to avoid unnecessary data transfer.
- The system shall support future infrastructure expansion.

## 6. Usability Requirements

- The application shall provide a responsive interface.
- Dashboards shall be customised according to user roles.
- Forms shall provide clear validation messages.
- Navigation shall be consistent across modules.
- Important actions shall provide confirmation or feedback.
- Tables shall support search, filtering and pagination where appropriate.
- The interface shall be usable on desktop, tablet and mobile devices.

## 7. Maintainability Requirements

- The backend shall follow a modular Django application structure.
- The frontend shall use reusable React components.
- Business logic shall be separated from presentation logic.
- Common validation and permission logic shall be reusable.
- Code shall follow consistent naming conventions.
- Technical documentation shall be maintained.
- Automated tests shall cover critical business workflows.

## 8. Compatibility Requirements

- The application shall support current versions of major web browsers.
- The frontend shall adapt to common screen sizes.
- The application shall communicate through documented APIs.
- The system shall support deployment in a suitable cloud environment.

## 9. Data Integrity Requirements

- Primary keys shall uniquely identify database records.
- Foreign keys shall maintain valid relationships.
- Unique constraints shall prevent duplicate identifiers.
- Suitable check constraints shall validate important values.
- Transactions shall protect critical multi-step operations.
- Inventory quantities shall not become negative.
- Financial calculations shall use appropriate decimal data types.
- Audit records shall retain important operation details.

## 10. Availability and Recovery Requirements

- The deployed application should target 99% monthly availability during the demonstration period, excluding planned maintenance and third-party outages.
- Backup procedures shall be documented.
- Database restoration shall be tested.
- Critical service failures shall be logged.
- Recovery procedures shall be documented.

## 11. Auditability Requirements

- Important user activities shall be recorded.
- Audit records shall identify the responsible user.
- Timestamps shall be stored consistently.
- Sensitive record access shall be audited where appropriate.
- Audit records shall be protected from unauthorised modification.
- Administrative actions shall be traceable.

## 12. Privacy Requirements

- Only necessary personal information shall be collected.
- Patient information shall be restricted according to permissions.
- Clinical and financial information shall have appropriate access controls.
- Demonstration environments shall use synthetic patient data.
- Data retention and deletion procedures shall be documented.
- Applicable Indian privacy and data protection requirements shall be considered.

## 13. Testing and Verification

The non-functional requirements shall be verified through:

- API performance testing.
- Database query analysis.
- Authentication and authorisation testing.
- Security testing.
- Responsive UI testing.
- Backup and recovery testing.
- Concurrent transaction testing.
- Integration testing.

## 14. Expected Outcome

MediCore shall provide a secure, reliable, maintainable and responsive application with measurable performance targets and consistent data management.
