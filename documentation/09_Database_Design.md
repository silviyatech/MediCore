
# MediCore – Database Design

## 1. Introduction

MediCore will use MySQL 8+ as its primary relational database management system.

The database will store and manage information related to hospital users, patients, doctors, appointments, medical records, laboratory investigations, pharmacy inventory, billing, inpatient services and system activities.

The database will be designed using relational database principles to maintain data integrity, consistency and efficient data retrieval.

## 2. Database Configuration

- Database Management System: MySQL 8+
- Storage Engine: InnoDB
- Character Set: utf8mb4
- Primary Access Layer: Django ORM
- Schema Management: Django Migrations
- Database Design: Relational Model
- Transaction Support: ACID Transactions

Proposed database name:

`medicore_db`

## 3. Database Design Principles

1. Each table shall have a primary key.
2. Related tables shall use foreign keys.
3. Unique constraints shall prevent duplicate identifiers.
4. Check constraints shall validate important values.
5. Appropriate indexes shall improve query performance.
6. Tables shall follow suitable normalisation principles.
7. Transactions shall protect critical operations.
8. Financial values shall use DECIMAL data types.
9. Date and time fields shall use appropriate database types.
10. Sensitive information shall have appropriate protection.

## 4. Main Database Tables

### 4.1 Authentication and Staff Management

| Table | Purpose |
|---|---|
| users | Stores login and account information |
| roles | Stores application roles |
| permissions | Stores individual permissions |
| user_roles | Connects users with roles |
| role_permissions | Connects roles with permissions |
| departments | Stores hospital departments |
| staff | Stores employee information |
| doctors | Stores doctor-specific information |
| doctor_schedules | Stores doctor availability |
| staff_leaves | Stores staff leave information |

### 4.2 Patient Management

| Table | Purpose |
|---|---|
| patients | Stores patient profiles |
| patient_contacts | Stores patient contact details |
| emergency_contacts | Stores emergency contact information |
| patient_allergies | Stores patient allergy information |
| patient_medical_history | Stores relevant medical history |

### 4.3 Appointment and Medical Records

| Table | Purpose |
|---|---|
| appointments | Stores appointment information |
| queues | Stores queue and token information |
| consultations | Stores consultation records |
| patient_vitals | Stores patient vital signs |
| diagnoses | Stores diagnosis records |
| prescriptions | Stores prescription information |
| prescription_items | Stores individual prescribed medicines |

### 4.4 Laboratory Management

| Table | Purpose |
|---|---|
| lab_tests | Stores laboratory test catalogue |
| lab_orders | Stores laboratory requests |
| lab_order_items | Stores tests included in requests |
| lab_samples | Stores sample collection details |
| lab_results | Stores laboratory results |
| lab_reports | Stores generated laboratory reports |

### 4.5 Pharmacy and Inventory

| Table | Purpose |
|---|---|
| medicine_categories | Stores medicine categories |
| medicines | Stores medicine information |
| suppliers | Stores supplier information |
| medicine_batches | Stores medicine batches and expiry dates |
| inventory_transactions | Records stock movements |
| purchase_orders | Stores purchase orders |
| purchase_items | Stores purchased medicines |

### 4.6 Billing and Payments

| Table | Purpose |
|---|---|
| invoices | Stores patient invoices |
| invoice_items | Stores individual invoice charges |
| payments | Stores payment transactions |
| refunds | Stores refund transactions |

### 4.7 Inpatient and Bed Management

| Table | Purpose |
|---|---|
| wards | Stores ward information |
| rooms | Stores room information |
| beds | Stores bed information |
| admissions | Stores patient admission records |
| bed_allocations | Stores bed allocation history |
| discharge_summaries | Stores discharge information |

### 4.8 Notifications and Administration

| Table | Purpose |
|---|---|
| notifications | Stores user notifications |
| audit_logs | Stores important system activities |
| system_settings | Stores configurable application settings |

## 5. Important Table Fields

The following are proposed core fields. Additional fields will be finalised during detailed schema design.

### 5.1 Users

- id – Primary Key
- email – Unique
- password – Hashed password
- first_name
- last_name
- phone
- is_active
- date_joined

### 5.2 Patients

- id – Primary Key
- user_id – Foreign Key, nullable for staff-created patient records
- patient_number – Unique
- date_of_birth
- gender
- blood_group
- address
- registration_date

### 5.3 Doctors

- id – Primary Key
- user_id – Foreign Key
- department_id – Foreign Key
- registration_number – Unique
- specialization
- consultation_fee
- experience_years
- availability_status

### 5.4 Appointments

- id – Primary Key
- patient_id – Foreign Key
- doctor_id – Foreign Key
- appointment_date
- start_time
- end_time
- token_number
- appointment_status
- created_at

### 5.5 Consultations

- id – Primary Key
- appointment_id – Foreign Key
- patient_id – Foreign Key
- doctor_id – Foreign Key
- consultation_date
- clinical_notes
- follow_up_date

### 5.6 Prescriptions

- id – Primary Key
- consultation_id – Foreign Key
- patient_id – Foreign Key
- doctor_id – Foreign Key
- prescription_date
- instructions
- status

### 5.7 Medicines

- id – Primary Key
- category_id – Foreign Key
- medicine_name
- generic_name
- strength
- dosage_form
- reorder_level
- is_active

### 5.8 Medicine Batches

- id – Primary Key
- medicine_id – Foreign Key
- batch_number
- manufacturing_date
- expiry_date
- quantity_received
- quantity_available
- purchase_price
- selling_price

### 5.9 Invoices

- id – Primary Key
- patient_id – Foreign Key
- invoice_number – Unique
- invoice_date
- subtotal
- discount
- tax
- total_amount
- paid_amount
- balance_amount
- invoice_status

### 5.10 Admissions

- id – Primary Key
- patient_id – Foreign Key
- attending_doctor_id – Foreign Key
- admission_date
- discharge_date
- admission_status

## 6. Database Relationships

### Authentication and Staff
- Users can have multiple roles.
- Roles can have multiple permissions.
- Departments can have multiple doctors.
- Users can have staff or doctor profiles.

### Patient and Appointment
- A patient can have multiple appointments.
- A doctor can have multiple appointments.
- An appointment can have at most one consultation.

### Medical Records
- A consultation can have multiple diagnoses.
- A consultation can have multiple prescriptions.
- A prescription can contain multiple prescription items.
- A consultation can have laboratory orders.

### Laboratory
- A laboratory order can contain multiple tests.
- Laboratory orders can have sample records.
- Individual test items can have corresponding result records.

### Pharmacy
- A medicine can have multiple batches.
- A batch can have multiple inventory transactions.
- A purchase order can contain multiple purchase items.

### Billing
- A patient can have multiple invoices.
- An invoice can contain multiple invoice items.
- An invoice can have multiple payment records.
- A payment may have associated refund records.

### Inpatient
- A patient can have multiple admissions over time.
- An admission can have multiple bed allocations.
- A ward can contain multiple rooms.
- A room can contain multiple beds.

### Notifications and Audit
- A user can receive multiple notifications.
- Important system operations can generate audit records.

## 7. Database Integrity and Constraints

The database will implement:

- Primary key constraints.
- Foreign key constraints.
- Unique constraints.
- Not-null constraints.
- Check constraints.
- Appropriate delete and update rules.

Examples:

- Patient numbers must be unique.
- Doctor registration numbers must be unique.
- Invoice numbers must be unique.
- Medicine batch numbers must be unique within the appropriate medicine context.
- Medicine quantities cannot be negative.
- Invoice totals cannot be negative.
- Appointment end times must be later than start times.

## 8. Database Indexing

Indexes will be considered for frequently queried fields.

Examples:

- users.email
- patients.patient_number
- patients.phone
- appointments.appointment_date
- appointments.doctor_id
- appointments.patient_id
- medicines.medicine_name
- medicine_batches.expiry_date
- invoices.invoice_number
- invoices.invoice_date

Composite indexes will be considered for frequent multi-column searches.

Indexes will be validated using MySQL EXPLAIN.

## 9. Database Transaction Management

Transactions will protect critical business operations.

### Appointment Booking
- Validate doctor availability.
- Check the requested time slot.
- Prevent conflicting bookings.
- Save the appointment.
- Commit the transaction only when all required operations succeed.

### Medicine Dispensing
- Validate the prescription.
- Identify suitable unexpired batches.
- Check available quantities.
- Deduct stock.
- Record inventory transactions.
- Commit all changes together.

### Billing and Payment
- Validate the invoice.
- Record the payment.
- Update payment balances.
- Update invoice status.
- Commit the transaction.

### Bed Allocation
- Check bed availability.
- Allocate the bed.
- Update bed occupancy.
- Maintain allocation history.
- Prevent concurrent conflicting allocations.

## 10. Advanced MySQL Features

MediCore will demonstrate appropriate use of:

- Stored procedures.
- Stored functions.
- Database triggers.
- Views.
- Transactions.
- Indexes.
- Query optimisation.
- Foreign key constraints.
- Check constraints.

Django ORM and application services will remain the primary location for business logic. Database procedures and triggers will be introduced selectively to avoid duplicate or conflicting business rules.

## 11. Data Security

- Restrict access through application permissions.
- Protect database credentials.
- Use parameterised database operations.
- Avoid exposing sensitive data unnecessarily.
- Maintain audit records.
- Use protected backups.
- Use synthetic demonstration data during development.

## 12. Expected Outcome

The database will provide a structured relational foundation for all ten MediCore modules.

It will maintain consistent relationships, support complex hospital workflows and demonstrate practical MySQL database design, transactions, constraints, indexing and optimisation.
