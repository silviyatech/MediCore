# MediCore — Detailed Database Table Schema

## 1. Database Configuration

| Property | Value |
|---|---|
| Database | medicore_db |
| DBMS | MySQL 8+ |
| Storage Engine | InnoDB |
| Character Set | utf8mb4 |
| Collation | utf8mb4_unicode_ci |
| Primary Key Strategy | BIGINT AUTO_INCREMENT |
| Date and Time | DATETIME |
| Monetary Values | DECIMAL(12,2) |

All tables will use InnoDB to support foreign keys and transactions.

---

## 2. Authentication and User Management

### 2.1 users

| Column | Data Type | Constraints |
|---|---|---|
| id | BIGINT | PK, AUTO_INCREMENT |
| email | VARCHAR(254) | UNIQUE, NOT NULL |
| password | VARCHAR(255) | NOT NULL |
| first_name | VARCHAR(100) | NOT NULL |
| last_name | VARCHAR(100) | NOT NULL |
| phone | VARCHAR(20) | NULL |
| is_active | BOOLEAN | DEFAULT TRUE |
| is_staff | BOOLEAN | DEFAULT FALSE |
| is_superuser | BOOLEAN | DEFAULT FALSE |
| last_login | DATETIME | NULL |
| created_at | DATETIME | NOT NULL |
| updated_at | DATETIME | NOT NULL |

Note: This table will be implemented through Django's custom user model. Passwords will only be stored as secure password hashes.

### 2.2 roles

| Column | Data Type | Constraints |
|---|---|---|
| id | BIGINT | PK |
| name | VARCHAR(50) | UNIQUE, NOT NULL |
| description | VARCHAR(255) | NULL |
| created_at | DATETIME | NOT NULL |

### 2.3 user_roles

| Column | Data Type | Constraints |
|---|---|---|
| id | BIGINT | PK |
| user_id | BIGINT | FK → users.id |
| role_id | BIGINT | FK → roles.id |
| assigned_at | DATETIME | NOT NULL |

Unique constraint: (user_id, role_id).

### 2.4 permissions

| Column | Data Type | Constraints |
|---|---|---|
| id | BIGINT | PK |
| code | VARCHAR(100) | UNIQUE, NOT NULL |
| description | VARCHAR(255) | NULL |

### 2.5 role_permissions

| Column | Data Type | Constraints |
|---|---|---|
| id | BIGINT | PK |
| role_id | BIGINT | FK → roles.id |
| permission_id | BIGINT | FK → permissions.id |

Unique constraint: (role_id, permission_id).

### 2.6 user_sessions

Session and refresh-token security will primarily use Django authentication/JWT mechanisms. Any additional session tracking must avoid storing raw JWTs or refresh tokens.

| Column | Data Type | Constraints |
|---|---|---|
| id | BIGINT | PK |
| user_id | BIGINT | FK → users.id |
| token_identifier | VARCHAR(255) | UNIQUE |
| created_at | DATETIME | NOT NULL |
| expires_at | DATETIME | NOT NULL |
| revoked_at | DATETIME | NULL |

---

## 3. Patient Management

### 3.1 patients

| Column | Data Type | Constraints |
|---|---|---|
| id | BIGINT | PK |
| patient_number | VARCHAR(30) | UNIQUE, NOT NULL |
| user_id | BIGINT | FK → users.id, NULL, UNIQUE |
| date_of_birth | DATE | NOT NULL |
| gender | VARCHAR(20) | NOT NULL |
| blood_group | VARCHAR(5) | NULL |
| phone | VARCHAR(20) | NOT NULL |
| email | VARCHAR(254) | NULL |
| emergency_contact_name | VARCHAR(150) | NULL |
| emergency_contact_phone | VARCHAR(20) | NULL |
| address | TEXT | NULL |
| is_active | BOOLEAN | DEFAULT TRUE |
| created_at | DATETIME | NOT NULL |
| updated_at | DATETIME | NOT NULL |

A patient can be registered by reception without requiring a patient login account.

### 3.2 patient_addresses

| Column | Data Type | Constraints |
|---|---|---|
| id | BIGINT | PK |
| patient_id | BIGINT | FK → patients.id |
| address_type | VARCHAR(30) | NOT NULL |
| address_line | TEXT | NOT NULL |
| city | VARCHAR(100) | NOT NULL |
| state | VARCHAR(100) | NOT NULL |
| postal_code | VARCHAR(15) | NOT NULL |
| country | VARCHAR(100)