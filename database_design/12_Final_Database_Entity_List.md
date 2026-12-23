# MediCore – Refined Database Entity List

## 1. Purpose

This document consolidates the proposed database entities for all ten MediCore functional modules.

The list reflects the refined authentication and profile architecture. It is a working baseline that will be validated against the final table schemas and relationships.

## 2. Authentication and Access Management

1. users
2. groups (Django-managed)
3. permissions (Django-managed)

Django will manage group membership and permission relationships. These will not be recreated as custom application tables.

## 3. Patient Management

4. patients
5. patient_addresses
6. patient_emergency_contacts

## 4. Doctor and Staff Management

7. staff
8. departments
9. doctor_profiles
10. staff_schedules
11. staff_leaves

## 5. Appointment and Queue Management

12. appointments
13. appointment_status_history
14. queue_entries

## 6. Electronic Medical Records

15. medical_records
16. diagnoses
17. prescriptions
18. prescription_items
19. medical_record_attachments

## 7. Laboratory Management

20. lab_tests
21. lab_orders
22. lab_order_items
23. lab_samples
24. lab_results

## 8. Pharmacy and Inventory Management

25. medicine_categories
26. medicines
27. suppliers
28. medicine_batches
29. stock_transactions
30. medicine_dispensing
31. medicine_dispensing_items

## 9. Billing and Payment Management

32. invoices
33. invoice_items
34. payments
35. refunds

## 10. Inpatient and Bed Management

36. wards
37. rooms
38. beds
39. admissions
40. bed_allocations

## 11. Notification and Communication

41. notifications
42. notification_preferences

## 12. Administration and Analytics

43. audit_logs
44. system_settings

## 13. Supporting and Future Entities

The following entities may be introduced if the detailed workflows require them:

- insurance_providers
- patient_insurance_policies
- medical_record_access_logs
- prescription_dispensing_records
- payment_gateway_transactions
- report_exports
- notification_delivery_logs

These are not automatically part of the initial implementation. Their necessity will be evaluated during detailed schema design.

## 14. Entity Design Principles

1. Every entity must have a clearly defined purpose.
2. Every table must have a primary key.
3. Foreign keys must represent valid relationships.
4. Unique constraints must prevent duplicate business identifiers.
5. Financial records must preserve transaction history.
6. Clinical records must preserve appropriate author and patient references.
7. Sensitive operations must be auditable.
8. Django-managed authentication tables must not be duplicated.
9. Supporting tables must be introduced only when justified by a workflow.
10. All entities must be reviewed before creating the first migration.

## 15. Final Review Status

This is the consolidated working entity list, not a permanently fixed table count.

The final count will be established after reviewing all module-specific schemas, relationships, constraints and business workflows.