# Day 10 – Pharmacy and Inventory Management Implementation

## 1. Overview

Day 10 focused on developing the Pharmacy and Inventory Management module of MediCore, an Integrated Smart Hospital Management System.

The module manages medicine catalogues, suppliers, purchase orders, stock receiving, batch-wise inventory, medicine dispensing, stock movements, and pharmacy alerts.

The implementation uses Django REST Framework and MySQL.

## 2. Objectives

- Manage medicine categories and medicine information.
- Manage medicine suppliers.
- Create and manage purchase orders.
- Receive purchased medicines into inventory.
- Track medicine batches and expiry dates.
- Implement FEFO-based medicine dispensing.
- Maintain stock movement history.
- Provide inventory summaries and pharmacy dashboard information.
- Apply role-based access control.
- Implement automated API tests.

## 3. Technology Stack

- Python 3.14
- Django 6.1.4
- Django REST Framework
- MySQL 8.4
- Django ORM
- JWT Authentication
- Django Groups and Permissions
- Django Automated Testing Framework

## 4. Database Models Implemented

The Pharmacy module contains ten models.

### 4.1 MedicineCategory

Stores medicine categories.

Fields:
- name
- description
- is_active
- created_at
- updated_at

### 4.2 Medicine

Stores medicine catalogue information.

Fields:
- category
- name
- generic_name
- medicine_code
- manufacturer
- dosage_form
- strength
- unit
- description
- reorder_level
- is_active
- created_at
- updated_at

### 4.3 Supplier

Stores supplier information.

Fields:
- name
- contact_person
- email
- phone
- address
- tax_registration_number
- is_active
- created_at
- updated_at

### 4.4 PurchaseOrder

Stores medicine purchase orders.

Fields:
- purchase_number
- supplier
- status
- order_date
- expected_delivery_date
- notes
- created_by
- created_at
- updated_at

### 4.5 PurchaseOrderItem

Stores individual medicines included in purchase orders.

Fields:
- purchase_order
- medicine
- quantity_ordered
- quantity_received
- unit_cost

### 4.6 MedicineBatch

Maintains batch-wise medicine inventory.

Fields:
- batch_number
- medicine
- purchase_order_item
- manufacturer_batch_number
- manufacture_date
- expiry_date
- quantity_received
- quantity_available
- purchase_price
- selling_price
- status
- received_at

### 4.7 StockMovement

Maintains a history of inventory changes.

Fields:
- medicine
- batch
- movement_type
- quantity
- previous_quantity
- new_quantity
- reference
- notes
- performed_by
- created_at

Movement types include:
- PURCHASE
- DISPENSE
- RETURN
- ADJUSTMENT
- EXPIRED
- DAMAGED

### 4.8 MedicineDispense

Stores medicine dispensing transactions.

Fields:
- dispense_number
- patient
- prescription
- dispensed_by
- status
- notes
- dispensed_at
- created_at

### 4.9 MedicineDispenseItem

Stores individual medicines included in dispensing transactions.

Fields:
- dispense
- medicine
- batch
- quantity
- unit_price

### 4.10 PharmacyStockAlert

Maintains pharmacy inventory alerts.

Fields:
- medicine
- batch
- alert_type
- message
- is_resolved
- created_at
- updated_at

Alert types include:
- LOW_STOCK
- OUT_OF_STOCK
- EXPIRING_SOON
- EXPIRED

## 5. Backend Implementation

The following backend components were implemented:

### 5.1 Models

Created all ten pharmacy database models with appropriate relationships, constraints, indexes, and status choices.

### 5.2 Serializers

Implemented serializers for:
- Medicine categories
- Medicines
- Suppliers
- Purchase orders
- Purchase order items
- Medicine batches
- Stock movements
- Medicine dispensing
- Medicine dispensing items
- Pharmacy stock alerts

Added validation for medicine information, supplier details, purchase quantities, batch expiry dates, and dispensing information.

### 5.3 Permissions

Implemented role-based pharmacy permissions using Django Groups.

Roles include:
- Super Administrator
- Pharmacist
- Doctor
- Nurse
- Receptionist
- Accountant
- Patient

Pharmacy management operations are restricted to authorized pharmacy staff and administrators.

### 5.4 API Views

Implemented API views for:
- Medicine category management
- Medicine catalogue management
- Supplier management
- Purchase order management
- Purchase stock receiving
- Batch inventory management
- Inventory summaries
- Medicine dispensing
- Stock movement history
- Pharmacy stock alerts
- Pharmacy dashboard

### 5.5 API URLs

All pharmacy endpoints are registered under:

`/api/pharmacy/`

Main endpoints:

| Endpoint | Purpose |
|---|---|
| `/categories/` | Medicine categories |
| `/medicines/` | Medicine catalogue |
| `/suppliers/` | Supplier management |
| `/purchases/` | Purchase orders |
| `/batches/` | Medicine batches |
| `/inventory/` | Inventory summary |
| `/dispenses/` | Medicine dispensing |
| `/stock-movements/` | Stock movement history |
| `/alerts/` | Pharmacy alerts |
| `/dashboard/` | Pharmacy dashboard |

## 6. Inventory Management

### 6.1 Batch-Wise Stock Tracking

Medicine inventory is maintained separately for each batch.

Each batch records:
- Manufacturer batch number
- Manufacture date
- Expiry date
- Received quantity
- Available quantity
- Purchase price
- Selling price

This supports expiry monitoring and accurate inventory tracking.

### 6.2 FEFO Stock Deduction

Implemented the First Expiry, First Out (FEFO) method.

When dispensing medicines, batches are selected in ascending expiry-date order.

The system:
1. Finds eligible active batches.
2. Excludes expired and empty batches.
3. Locks the selected batches using database row locking.
4. Checks whether sufficient stock is available for all requested medicines.
5. Deducts stock from the earliest-expiring batches first.
6. Records corresponding stock movements.

### 6.3 Atomic Stock Deduction

Medicine dispensing uses Django database transactions.

All requested stock quantities are validated before deductions begin.

This prevents partial stock deductions when one of the requested medicines has insufficient inventory.

### 6.4 Stock Movement Tracking

Every implemented purchase receipt and dispensing operation records stock movements.

Each movement maintains previous quantity, changed quantity, new quantity, movement type, reference, and performing user.

## 7. Medicine Dispensing

The dispensing workflow supports:
- Active patient validation
- Prescription ownership validation
- Active prescription validation
- Medicine catalogue validation
- Positive quantity validation
- Duplicate medicine prevention
- Batch availability validation
- FEFO stock deduction
- Dispensing transaction records
- Stock movement audit records

When a prescription is linked, the implementation also checks medicine-name matching and remaining prescribed quantities.

## 8. Pharmacy Dashboard

Implemented a pharmacy dashboard API to provide inventory-related information, including medicine stock summaries and inventory alerts.

## 9. Automated Testing

Created automated tests in:

`backend/apps/pharmacy/tests.py`

The test suite contains nine tests covering:

1. Pharmacist can list medicine categories.
2. Pharmacist can list medicines.
3. Pharmacist can view inventory.
4. Pharmacist can view the pharmacy dashboard.
5. Patient cannot create medicines.
6. Medicine batches can be created.
7. Stock movements record correct quantities.
8. FEFO dispensing selects the earliest-expiring batch first.
9. Insufficient stock does not partially deduct inventory.

### Test Execution

Command:

`python manage.py test apps.pharmacy`

Result:

- Total tests: 9
- Passed: 9
- Failed: 0
- Errors: 0

Status: PASSED

## 10. API Testing

The following operations were manually tested during implementation:

- Medicine category creation
- Medicine creation
- Medicine listing
- Patient and doctor retrieval
- Purchase order creation
- Pharmacy API access

## 11. Important Design Decisions

- Django ORM is used for database operations.
- Foreign-key relationships maintain data consistency.
- Medicine batches are tracked independently.
- FEFO is used for stock deduction.
- Database transactions protect dispensing operations.
- Row-level locking helps prevent concurrent stock overselling.
- Stock movements provide an audit trail.
- Role-based permissions restrict pharmacy operations.
- Synthetic patient and medicine data are used during development.

## 12. Future Improvements

Potential enhancements include:

- Automated low-stock alert generation.
- Automated expiry notifications.
- Medicine returns and damaged-stock workflows.
- Manual inventory adjustment approval.
- Barcode-based medicine identification.
- Advanced supplier analytics.
- Stronger concurrent dispensing tests.
- Additional prescription and dispensing audit controls.

## 13. Conclusion

Day 10 successfully implemented the core Pharmacy and Inventory Management module of MediCore.

The module provides medicine catalogue management, supplier management, purchase orders, batch-wise inventory, FEFO dispensing, stock movement tracking, pharmacy APIs, and automated tests.

The nine pharmacy automated tests passed successfully.

This module establishes the foundation for integrating pharmacy operations with the Electronic Medical Records, Billing, and other hospital management modules.

**Day 10 Status: Core implementation and initial automated testing completed.**