# TaskHub — Service Marketplace Platform

[![Java 21](https://img.shields.io/badge/Java-21-orange.svg)](https://www.oracle.com/java/)
[![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.4.3-brightgreen.svg)](https://spring.io/projects/spring-boot)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-blue.svg)](https://www.postgresql.org/)
[![React](https://img.shields.io/badge/React-18-cyan.svg)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-blue.svg)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.4-38bdf8.svg)](https://tailwindcss.com/)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ed.svg)](https://www.docker.com/)

TaskHub is a production-style full-stack digital service marketplace connecting **Customers**, **Workers**, and **Administrators**. Customers can browse services, place orders, upload requirements, review deliverables, request revisions, and complete online card payments. Workers manage skills, service pricing, and deliver completed work. Administrators govern worker verification, service categories, order assignments, and financial refunds.

---

## Architecture Overview

TaskHub is built using a decoupled, layered microservice-ready architecture:

```text
                        ┌─────────────────────────────────────┐
                        │      React 18 + TypeScript SPA      │
                        │    (Tailwind CSS + Axios + Router)  │
                        └──────────────────┬──────────────────┘
                                           │ HTTP / JSON
                                           │ (Bearer JWT)
                                           ▼
┌──────────────────────────────────────────────────────────────────────────────────┐
│                             Spring Boot 3.4.3 Backend                            │
│                                                                                  │
│   Controller Layer   ──►  Service Layer       ──►  Repository Layer (JPA)        │
│   - AuthController        - AuthService            - UserRepository              │
│   - OrderController       - OrderService           - OrderRepository             │
│   - WorkerController      - WorkerService          - WorkerProfileRepository     │
│   - PaymentController     - PaymentService         - PaymentRepository           │
│   - FileController        - FileStorageService     - OrderFileRepository         │
│   - ReviewController      - ReviewService          - ReviewRepository            │
│                                                                                  │
│   Security & Filter Chain                                                        │
│   - JwtAuthenticationFilter (HMAC-SHA256 Stateless Token Verification)           │
│   - Role-Based Access Control (CUSTOMER, WORKER, ADMIN)                          │
│   - Method-Level Security (@PreAuthorize)                                        │
│                                                                                  │
│   Storage & Integrations                                                         │
│   - Pluggable StorageService (Local Disk / Cloud S3 ready)                       │
│   - SandboxPaymentGateway (Simulated payment authorizations & instant refunds)   │
└──────────────────────────────────────────┬───────────────────────────────────────┘
                                           │ SQL (Hibernate / JDBC)
                                           ▼
                        ┌─────────────────────────────────────┐
                        │        PostgreSQL 16 Database       │
                        │  (10 Relational Tables + Auditing)  │
                        └─────────────────────────────────────┘
```

---

## Order Lifecycle State Machine

```text
Customer Places Order
          │
          ▼
     [ PENDING ] ──────► (Customer or Admin can CANCEL)
          │
          ▼ (Admin assigns worker)
    [ ASSIGNED ] ──────► (Worker can DECLINE ──► reverts to PENDING)
          │
          ▼ (Worker ACCEPTS)
    [ ACCEPTED ]
          │
          ▼ (Worker starts working)
   [ IN_PROGRESS ]
          │
          ▼ (Worker uploads deliverables & submits)
   [ SUBMITTED ] ◄────────────────────────────────────┐
          │                                           │
          ├──► (Customer requests revision)           │ (Worker resubmits)
          │         │                                 │
          │         ▼                                 │
          │  [ REVISION_REQUESTED ] ──────────────────┘
          │
          ▼ (Customer approves work)
   [ COMPLETED ] ──► (Customer submits Rating & Review)
```

---

## Database Relational Model

| Entity Table | Primary Key | Key Foreign Keys | Purpose |
| :--- | :--- | :--- | :--- |
| `users` | `id` (BIGINT) | None | Accounts, BCrypt passwords, and Roles (`CUSTOMER, WORKER, ADMIN`) |
| `worker_profiles` | `id` (BIGINT) | `user_id` (1-to-1) | Bio, rating, qualifications, availability, and verification status |
| `worker_skills` | Collection | `worker_profile_id` | Element collection of skill tags |
| `categories` | `id` (BIGINT) | None | Service categories (Design, Academic, Development) |
| `services` | `id` (BIGINT) | `category_id` (N-to-1) | Base catalog offerings with turnaround days and base prices |
| `worker_services` | `id` (BIGINT) | `worker_profile_id`, `service_id` | Services offered by specific workers with custom rates |
| `orders` | `id` (BIGINT) | `customer_id`, `worker_id`, `service_id` | Order details, locked price, and lifecycle status |
| `order_status_history`| `id` (BIGINT)| `order_id`, `changed_by_user_id` | Immutable audit log of every state transition |
| `order_files` | `id` (BIGINT) | `order_id`, `uploaded_by_user_id` | Requirement attachments and completed work deliverables |
| `revisions` | `id` (BIGINT) | `order_id`, `requested_by_user_id` | Iterative revision requests and resolution timestamps |
| `payments` | `id` (BIGINT) | `order_id` (1-to-1), `customer_id` | Gateway transaction records and refund tracking |
| `reviews` | `id` (BIGINT) | `order_id` (1-to-1), `customer_id`, `worker_profile_id` | 1-5 star ratings and client testimonials |

---

## Technology Stack

### Backend
- **Java 21 & Spring Boot 3.4.3**
- **Spring Security 6 & JJWT 0.12.6** (Stateless authentication)
- **Spring Data JPA & Hibernate** (Relational ORM & dynamic Specifications)
- **PostgreSQL 16** (Relational storage with indexes & constraints)
- **Springdoc OpenAPI 3 / Swagger UI** (Interactive API documentation)
- **JUnit 5 & Mockito** (Unit & business logic testing)
- **Lombok** (Boilerplate reduction)

### Frontend
- **React 18 & TypeScript 5.7**
- **Tailwind CSS 3.4** (Responsive modern styling)
- **React Router 7** (HTML5 pushState client routing)
- **Axios** (Centralized API client with JWT interceptors)
- **Lucide Icons** (Clean iconography)
- **Vite 6** (Blazing-fast build tool & dev proxy)

### DevOps & Containerization
- **Docker & Docker Compose**
- **Multi-stage Dockerfiles** (Eclipse Temurin JRE 21 & Nginx Alpine)
- **Reverse Proxy** (Nginx routing `/api` to Spring Boot)

---

## Quick Start with Docker (Recommended)

Run the entire full-stack platform (PostgreSQL + Spring Boot Backend + React Frontend) with a single command:

```bash
docker-compose up --build
```

- **React Frontend:** `http://localhost:5173`
- **Spring Boot Backend:** `http://localhost:8080`
- **Interactive Swagger UI:** `http://localhost:8080/swagger-ui.html`
- **PostgreSQL Database:** `localhost:5432` (`taskhub_db`)

---

## Local Development Setup

### 1. Database Setup
Create the database in PostgreSQL:
```sql
CREATE DATABASE taskhub_db;
```

### 2. Backend Setup
```bash
cd taskhub-backend
# Run application
./mvnw spring-boot:run
```
*(On Windows: `.\mvnw.cmd spring-boot:run`)*

### 3. Frontend Setup
```bash
cd taskhub-frontend
npm install
npm run dev
```
Open [http://localhost:5173](http://localhost:5173).

---

## Demo Credentials (Auto-Seeded)

The system automatically initializes default accounts for testing:

| Role | Email | Password | Pre-configured Capabilities |
| :--- | :--- | :--- | :--- |
| **System Admin** | `admin@taskhub.com` | `Admin@123` | Full console, worker approvals, category & service management, refund processor |
| **Customer Demo** | `alice@example.com` | `Password@123` | Browse catalog, create orders, complete card checkout, upload requirements, review work |
| **Worker Demo** | `david@example.com` | `Password@123` | View assigned orders, submit deliverables, update skills, set custom service pricing |

---

## REST API Documentation

Interactive Swagger documentation is available at:
```text
http://localhost:8080/swagger-ui.html
```

### Key Endpoints:
- `POST /api/auth/register` — Register new Customer or Worker
- `POST /api/auth/login` — Authenticate and receive JWT
- `GET /api/categories` — Browse active categories
- `GET /api/services` — Filter & paginate services (`keyword`, `categoryId`, `minPrice`, `maxPrice`)
- `POST /api/orders` — Customer places order
- `GET /api/orders/{id}` — Order details, status timeline, and deliverables
- `PUT /api/orders/{id}/assign` — Admin assigns worker
- `PUT /api/orders/{id}/accept` — Worker accepts assignment
- `PUT /api/orders/{id}/submit` — Worker submits completed work
- `PUT /api/orders/{id}/approve` — Customer approves work (transitions to `COMPLETED`)
- `POST /api/orders/{id}/files` — Upload requirement files or deliverables
- `POST /api/orders/{id}/revisions` — Customer requests iteration/revision
- `POST /api/payments/checkout` — Process order card checkout
- `POST /api/reviews` — Customer submits rating (1-5) and review

---

## Running Backend Tests

Run unit and integration tests with Maven:
```bash
cd taskhub-backend
./mvnw test
```
The test suite validates:
- Password hashing with BCrypt and duplicate email rejections.
- Role-based authorization rules (e.g. blocking self-registration as Admin).
- Valid and invalid order status transitions.
- Atomic worker reputation calculations upon review submission.
