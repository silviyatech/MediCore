# MediCore — Database Entity List

## Database Information

- **Database Name:** medicore_db
- **Database Engine:** MySQL 8+
- **Storage Engine:** InnoDB
- **Character Set:** utf8mb4
- **Architecture:** Relational Database

## 1. Authentication and User Management

1. users
2. roles
3. user_roles
4. permissions
5. role_permissions
6. user_sessions

## 2. Patient Management

7. patients
8. patient_addresses
9. patient_emergency_contacts
10. patient_documents

## 3. Doctor and Staff Management

11. staff_profiles
12. departments
13. specializations
14. doctor_schedules
15. doctor_leaves

## 4. Appointment and Queue Management

16. appointments
17. appointment_status_history
18. queues
19. queue_entries

## 5. Electronic Medical Records

20. medical_records
21. diagnoses
22. prescriptions
23. prescription_items
24. vital_signs
25. medical_record_attachments

## 6. Laboratory Management

26. lab_tests
27. lab_orders
28. lab_order_items
29. lab_samples
30. lab_results
31. lab_reports

## 7. Pharmacy and Inventory Management

32. medicines
33. medicine_categories
34. medicine_batches
35. suppliers
36. purchase_orders
37. purchase_order_items
38. stock_transactions
39. medicine_dispensing
40. medicine_dispensing_items

## 8. Billing and Payment Management

41. invoices
42. invoice_items
43. payments
44. refunds
45. payment_transactions

## 9. Inpatient and Bed Management

46. wards
47. rooms
48. beds
49. admissions
50. bed_allocations
51. discharge_summaries

## 10. Notification and Communication

52. notifications
53. notification_preferences
54. message_logs

## 11. Administration and Analytics

55. audit_logs
56. system_settings
57. dashboard_metrics

## Total

**57 proposed database entities**

Note: This is the initial entity inventory. Some entities may be combined, expanded or adjusted during detailed schema design. The final database structure will be confirmed after relationship and business-rule analysis.