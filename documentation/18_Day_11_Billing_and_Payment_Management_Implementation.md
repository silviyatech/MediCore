# Day 11 – Billing and Payment Management Implementation

## 1. Overview

The Billing and Payment Management module was developed as part of the MediCore Integrated Smart Hospital Management System.

The module manages hospital service pricing, patient invoices, invoice items, payment recording, refund requests, payment transaction history and billing analytics.

Its main objective is to provide a structured billing workflow while maintaining accurate financial records and preventing invalid payment and refund operations.

## 2. Technologies Used

- Python
- Django
- Django REST Framework
- MySQL
- Django ORM
- JWT Authentication
- Django REST Framework Serializers
- Django REST Framework Permissions
- Django Automated Testing

## 3. Models Implemented

Six database models were implemented.

### 3.1 ServicePrice

Stores the prices of different hospital services.

**Fields:**
- Name
- Code
- Charge type
- Description
- Unit price
- Tax rate
- Active status
- Created and updated timestamps

**Charge types:**
- Consultation
- Laboratory
- Pharmacy
- Procedure
- Bed
- Other

### 3.2 Invoice

Stores the billing information associated with a patient.

**Fields:**
- Invoice number
- Patient
- Appointment
- Issued by
- Invoice date
- Due date
- Subtotal
- Discount amount
- Tax amount
- Total amount
- Paid amount
- Balance due
- Invoice status
- Notes
- Created and updated timestamps

**Invoice statuses:**
- Draft
- Issued
- Partially Paid
- Paid
- Cancelled
- Refunded

Invoice numbers are generated automatically.

### 3.3 InvoiceItem

Stores individual services and charges included in an invoice.

**Fields:**
- Invoice
- Service price
- Charge type
- Description
- Quantity
- Unit price
- Discount amount
- Tax rate
- Line total
- Created timestamp

The line total is calculated automatically using the quantity, unit price, discount and applicable tax.

### 3.4 Payment

Stores patient payment records.

**Fields:**
- Payment number
- Invoice
- Amount
- Payment method
- Payment status
- Transaction reference
- Idempotency key
- Received by
- Paid timestamp
- Notes
- Created timestamp

**Payment methods:**
- Cash
- Card
- UPI
- Online
- Insurance
- Other

**Payment statuses:**
- Pending
- Success
- Failed
- Partially Refunded
- Refunded

### 3.5 Refund

Stores refund requests associated with payments.

**Fields:**
- Refund number
- Payment
- Amount
- Reason
- Refund status
- Requested by
- Processed by
- Refund reference
- Processed timestamp
- Created timestamp

**Refund statuses:**
- Pending
- Approved
- Rejected
- Processed

Refund validation prevents requests from exceeding the refundable payment amount, including amounts already reserved by other pending or approved refund requests.

### 3.6 PaymentTransaction

Maintains the transaction history associated with payments.

**Fields:**
- Payment
- Transaction type
- Provider
- Provider reference
- Amount
- Response code
- Message
- Created timestamp

**Transaction types:**
- Initiated
- Authorized
- Captured
- Failed
- Refunded

Transaction history is maintained as read-only through the serializer.

## 4. Admin Configuration

All six models were registered in Django Admin.

The following inline configurations were implemented:

- Invoice items inside invoices.
- Payments inside invoices.
- Refunds inside payments.

This allows authorized administrators to inspect related billing records conveniently.

## 5. Serializers Implemented

The following serializers were developed:

1. ServicePriceSerializer
2. InvoiceItemSerializer
3. InvoiceSerializer
4. PaymentSerializer
5. RefundSerializer
6. PaymentTransactionSerializer

### Validation Rules

- Service codes are converted to uppercase.
- Service names cannot be empty.
- Discounts cannot exceed the gross invoice item amount.
- Tax rates must be between 0 and 100.
- Inactive service prices cannot be selected.
- Invoice due dates cannot be earlier than invoice dates.
- Inactive patients cannot receive new invoices.
- An appointment must belong to the selected patient.
- Only draft invoices can be edited.
- Payments must be greater than zero.
- Payments cannot be made against draft, cancelled or refunded invoices.
- Payments cannot exceed the outstanding invoice balance.
- Existing payment records cannot be edited.
- Only successful or partially refunded payments can be refunded.
- Refund amounts cannot exceed the remaining refundable amount.
- Payment transaction history cannot be edited through the serializer.

## 6. Permissions and Role-Based Access Control

The billing module uses Django authentication and role-based permissions.

The following permission classes were implemented:

- CanViewBilling
- CanManageInvoices
- CanManageServicePrices
- CanManagePayments
- CanManageRefunds
- CanViewPaymentTransactions
- IsReadOnlyOrBillingStaff

### Role Access

| Role | Billing Access |
|---|---|
| Super Administrator | Full billing management |
| Accountant | Manage invoices, payments and refunds |
| Receptionist | Manage invoices and record payments |
| Doctor | View permitted billing information |
| Patient | View permitted personal billing information |
| Nurse | No general billing management access |
| Laboratory Technician | No general billing management access |
| Pharmacist | No general billing management access |

All protected API endpoints require authentication.

## 7. API Endpoints Implemented

Base URL:

`/api/billing/`

### 7.1 Service Price APIs

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/service-prices/` | List service prices |
| POST | `/service-prices/` | Create service price |
| GET | `/service-prices/<id>/` | Retrieve service price |
| PUT/PATCH | `/service-prices/<id>/` | Update service price |
| DELETE | `/service-prices/<id>/` | Delete service price |

### 7.2 Invoice APIs

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/invoices/` | List invoices |
| POST | `/invoices/` | Create invoice |
| GET | `/invoices/<id>/` | Retrieve invoice |
| PUT/PATCH | `/invoices/<id>/` | Update draft invoice |
| DELETE | `/invoices/<id>/` | Delete invoice where permitted |
| POST | `/invoices/<id>/issue/` | Issue invoice |

### 7.3 Invoice Item APIs

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/invoice-items/` | List invoice items |
| POST | `/invoice-items/` | Add invoice item |
| GET | `/invoice-items/<id>/` | Retrieve invoice item |
| PUT/PATCH | `/invoice-items/<id>/` | Update invoice item |
| DELETE | `/invoice-items/<id>/` | Delete invoice item |

Invoice totals are recalculated when invoice items are modified.

### 7.4 Payment APIs

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/payments/` | List permitted payments |
| POST | `/payments/` | Record payment |
| GET | `/payments/<id>/` | Retrieve payment |
| GET | `/payment-transactions/` | View transaction history |

### 7.5 Refund APIs

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/refunds/` | List refunds |
| POST | `/refunds/` | Create refund request |
| GET | `/refunds/<id>/` | Retrieve refund |
| POST | `/refunds/<id>/process/` | Process refund |

### 7.6 Billing Dashboard API

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/dashboard/` | Retrieve billing dashboard statistics |

## 8. Invoice Management Workflow

The invoice workflow follows these steps:

1. An authorized billing user creates an invoice for a patient.
2. Services and charges are added as invoice items.
3. Each invoice item calculates its line total.
4. The system recalculates subtotal, discounts, taxes and total amount.
5. The invoice is validated.
6. An authorized user issues the invoice.
7. The invoice becomes available for payment recording.

Only draft invoices can be modified.

## 9. Payment Management Workflow

The payment workflow follows these steps:

1. An authorized billing user selects an issued invoice.
2. The system checks the outstanding balance.
3. The payment amount and method are validated.
4. The invoice is locked during payment processing.
5. The payment is recorded with a successful status.
6. The invoice paid amount is increased.
7. The outstanding balance is recalculated.
8. The invoice status is updated to partially paid or paid.
9. A payment transaction history record is created.

Payment processing uses database transactions to maintain consistency.

An idempotency key is supported to help prevent duplicate payment recording when a request is retried.

## 10. Refund Management Workflow

The refund workflow follows these steps:

1. An authorized accountant or administrator creates a refund request.
2. The payment is checked for refundable status.
3. The requested refund amount is validated.
4. Existing reserved refunds are considered.
5. An authorized billing user processes the refund.
6. The payment refund status is updated.
7. The invoice paid amount and outstanding balance are recalculated.
8. Refund transaction history is maintained.

Refund processing uses database transactions and row locking.

**Important:** The current implementation records and processes refunds within MediCore. It does not transfer money through an actual bank or payment gateway.

## 11. Billing Dashboard

The billing dashboard provides aggregated financial information.

Implemented statistics include:

- Total invoice count.
- Invoice counts by status.
- Invoice amount summaries.
- Successful payment collections.
- Processed refund totals.
- Net collections.
- Recent payment records.
- Recent invoice records.

Dashboard information is restricted to authorized billing roles.

## 12. Database Integrity and Business Rules

The following safeguards were implemented:

- Foreign-key relationships protect important billing records.
- Decimal fields are used for financial amounts.
- Positive amount validation prevents zero or negative payments.
- Invoice item discounts cannot exceed gross amounts.
- Invoice totals are recalculated from invoice items.
- Payments cannot exceed outstanding balances.
- Refunds cannot exceed refundable payment amounts.
- Existing payment records cannot be edited through the payment serializer.
- Transaction history is read-only through its serializer.
- Database transactions and row locks are used in payment and refund workflows.

## 13. Automated Testing

A Django automated test suite was created for the billing application.

The planned test coverage includes:

1. Service price listing.
2. Invoice item calculations.
3. Invoice total recalculation.
4. Invoice issuing.
5. Empty invoice rejection.
6. Partial payment.
7. Full payment.
8. Overpayment rejection.
9. Payment transaction creation.
10. Patient payment restrictions.
11. Billing dashboard access.

**Latest recorded test execution:**

Command:

`python manage.py test apps.billing`

Result:

- Tests discovered: 2
- Tests passed: 2
- Tests failed: 0
- Django system check: No issues

Additional planned tests have not yet been verified by the test runner.

## 14. Known Limitations and Future Improvements

The following improvements remain for future development:

- Expand automated test coverage to all billing workflows.
- Integrate a real payment gateway.
- Implement actual online payment verification and webhook handling.
- Strengthen idempotency handling under concurrent requests.
- Improve refund approval and rejection workflows.
- Add invoice PDF generation and downloadable receipts.
- Add tax configuration and jurisdiction-specific tax handling.
- Add billing reports with date filters.
- Add payment reconciliation.
- Add audit logging for sensitive billing operations.
- Improve concurrency testing for payments and refunds.

## 15. Security Considerations

- JWT authentication protects API access.
- Role-based permissions restrict billing operations.
- Patient billing information is access-controlled.
- Financial values are validated before processing.
- Payment and refund updates use database transactions.
- Sensitive transaction records are not directly editable through their serializer.

Before real-world hospital deployment, the module requires security testing, financial reconciliation, audit review and integration testing.

## 16. Conclusion

The Billing and Payment Management module was implemented successfully as part of MediCore.

It provides service pricing, invoice creation, invoice item calculations, payment recording, refund management, transaction history and billing dashboard statistics.

The module establishes the core billing workflow and provides a foundation for future payment gateway integration, financial reporting and advanced hospital billing operations.