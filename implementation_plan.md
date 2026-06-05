# HAQMS Recruitment Assignment Implementation Plan

This implementation plan details the strategy to identify, resolve, and optimize the architectural bugs and security vulnerabilities present in the HAQMS hospital management application.

## User Review Required

> [!WARNING]
> Since PostgreSQL and Docker are not currently running or configured on your system, we need to decide on a database setup approach so we can test the changes locally. Please review the **Open Questions** section.

## Open Questions

> [!IMPORTANT]
> **Database & Docker Setup:**
> How would you like to handle the PostgreSQL database setup?
> 1. **Local Postgres Installation:** If you already have PostgreSQL installed on your machine but in a custom location, please provide the port/credentials, and I will update `backend/.env`.
> 2. **Docker Installation:** You can install Docker Desktop, and I can then spin up the database container automatically using `docker-compose up -d`.
> 3. **Proceed Offline (Static Code Fixes):** I can write and implement all code fixes (backend, schema, and frontend) directly in the codebase first, and help you set up/test them later once you have database access ready.

---

## Proposed Changes

We will systematically solve all 5 challenges outlined in the assignment criteria.

### 1. Security Audit (Backend & Middleware)

#### [MODIFY] [auth.js (middleware)](file:///c:/Users/SOBIT/Documents/asignment/backend/src/middleware/auth.js)
* **Bypassed Authorization**: Enforce the admin verification inside `authorizeAdminOnlyLegacy` by uncommenting and executing the role verification block (`req.user.role !== 'ADMIN'`).
* **Leaky Token Signature & Verification**:
  * Remove `{ ignoreExpiration: true }` from `jwt.verify` to ensure expired JWTs are correctly rejected.
  * Sanitize error logs and response details so that secret mismatches are not leaked to clients.

#### [MODIFY] [auth.js (route)](file:///c:/Users/SOBIT/Documents/asignment/backend/src/routes/auth.js)
* **Credential Logging**: Remove raw payload and password logging statements in both `/register` and `/login` routes.
* **Hashed Password Leaks**: Sanitize the response payload of `/register` to exclude the hashed password of the newly registered user.
* **Token Expiry**: Restrict token life from `365d` to a secure duration of `24h`.

#### [MODIFY] [doctors.js (route)](file:///c:/Users/SOBIT/Documents/asignment/backend/src/routes/doctors.js)
* **SQL Injection**: Refactor the search input from raw query interpolation (`prisma.$queryRawUnsafe`) to standard Prisma Client query mapping (`prisma.doctor.findMany`), which parameterizes queries automatically.

---

### 2. Backend Performance & Concurrency

#### [MODIFY] [appointments.js (route)](file:///c:/Users/SOBIT/Documents/asignment/backend/src/routes/appointments.js)
* **N+1 Database Queries**: Refactor `GET /api/appointments` to use Prisma's `include` API, fetching the associated `patient` and `doctor` tables in a single SQL join rather than fetching them in a loop.

#### [MODIFY] [doctors.js (route)](file:///c:/Users/SOBIT/Documents/asignment/backend/src/routes/doctors.js)
* **Event-Loop Blocking**: Use `Promise.all` to query parallel database counts and aggregates simultaneously in `GET /api/doctors/stats`, avoiding sequential execution stalls.

#### [MODIFY] [reports.js (route)](file:///c:/Users/SOBIT/Documents/asignment/backend/src/routes/reports.js)
* **Slow Aggregation Dashboard**: Optimize `GET /api/reports/doctor-stats` from $O(N)$ nested loops to exactly 3 database queries. Fetch doctors, execute a `groupBy` query on `Appointment` for counts by status, and execute a `groupBy` query on `QueueToken` for today's queue size. Remove the artificial 80ms delay.

#### [MODIFY] [queue.js (route)](file:///c:/Users/SOBIT/Documents/asignment/backend/src/routes/queue.js)
* **Check-in Token Race Condition**: Wrap queue token creation inside an interactive Prisma `$transaction`. Run a row lock query (`SELECT id FROM "Doctor" WHERE id = ${doctorId} FOR UPDATE`) to serialize token generation per physician. Remove the artificial sleep.

---

### 3. Database & Schema Optimization

#### [MODIFY] [schema.prisma](file:///c:/Users/SOBIT/Documents/asignment/backend/prisma/schema.prisma)
* **Double-Booking Vulnerability**: Define `@@unique([doctorId, appointmentDate])` on the `Appointment` model.
* **Missing Indexes**: Add indexes to speed up lookup/filter queries:
  * `Doctor`: `@@index([department])`, `@@index([specialization])`
  * `Appointment`: `@@index([doctorId, status])`, `@@index([patientId])`
  * `QueueToken`: `@@index([doctorId, createdAt])`, `@@index([status])`

#### [MODIFY] [patients.js (route)](file:///c:/Users/SOBIT/Documents/asignment/backend/src/routes/patients.js)
* **Paging Optimization**: Replace in-memory filtering and pagination with direct Prisma `take` and `skip` pagination options at the database layer.

---

### 4. Frontend Memory & React Optimization

#### [MODIFY] [page.js (queue)](file:///c:/Users/SOBIT/Documents/asignment/frontend/src/app/queue/page.js)
* **Severe Memory Leak**: Return `() => clearInterval(intervalId)` inside the live monitor `useEffect` block to clean up the polling interval when the component is unmounted.

#### [MODIFY] [page.js (dashboard)](file:///c:/Users/SOBIT/Documents/asignment/frontend/src/app/dashboard/page.js)
* **Unnecessary Re-renders (Debouncing)**: Add a local `searchInput` state and hook up a 500ms debounce `useEffect` before setting `patientSearch` to save network bandwidth and avoid triggering list fetches on every single keypress.
* **Missing imports**: Import `Link` from `next/link` which was missing from the file and would trigger a runtime reference error.
* **NULL Value Application Crash**: Apply optional chaining `selectedPatientHistory.medicalHistory?.toUpperCase()` or a fallback string to prevent rendering crashes on blank patient histories.

---

### 5. Incomplete Feature Delivery

#### [NEW] [page.js (history-records)](file:///c:/Users/SOBIT/Documents/asignment/frontend/src/app/patients/%5Bid%5D/history-records/page.js)
* Build the missing page (`/patients/[id]/history-records`) to fetch the patient clinical records from `/api/patients/:id` and render them in a sleek, glassmorphic layout.

---

## Verification Plan

### Automated/Local Tests
* Ensure Node.js servers compile and run with `npm run dev`.
* Run DB schema migrations: `npx prisma migrate dev` or `npx prisma db push`.
* Verify endpoint operations using standard manual API requests or console testing.

### Manual Verification
* Log in as `admin@haqms.com` (Admin), `reception1@haqms.com` (Receptionist), and `doctor1@haqms.com` (Doctor) and verify flows.
* Mount and unmount `/queue` page repeatedly and verify that only a single active poll interval is running.
* Open a patient with null medical history (e.g. Clark Kent) on Doctor panel and verify it loads without crashing.
