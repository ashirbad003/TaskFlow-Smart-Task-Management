# TaskFlow Smart Task Management System

## Project information

**Project type:** MERN-stack task management web application
**Repository:** `ashirbad003/TaskFlow-Smart-Task-Management`
**Implementation:** React, Express.js, Node.js, MongoDB, and Redis/Valkey integration
**Verification record:** 2026-12-24

## Abstract

TaskFlow is a web-based task management system that helps an individual organize work by status, priority, and due date. The React client uses a credentialed API module to communicate with an Express REST API. MongoDB stores account, task, and session data. The application provides secure account registration and login, owner-scoped task operations, search and filters, server-side pagination, and full-collection dashboard statistics. Testing covers backend routes and session persistence, frontend behavior, and browser workflows with accessibility checks. The local verification results and unrun external-service checks are documented separately; no production deployment is claimed.

## Problem statement

Personal task lists become difficult to maintain when tasks lack consistent status, priority, deadlines, and search. A simple browser-only list also does not provide durable, account-specific data or server-enforced access boundaries. TaskFlow addresses these needs with a persistent, authenticated workspace where the server validates requests, scopes records to their owner, and supplies useful summary metrics.

## Objectives

1. Provide account registration, login, session restoration, and logout.
2. Store passwords as bcrypt hashes and keep session identifiers out of browser storage.
3. Allow authenticated users to create, read, update, and delete their own tasks.
4. Support search, status and priority filters, and bounded server-side pagination.
5. Show task statistics across the user's full collection, independent of list filters.
6. Deliver a responsive React interface with accessible forms and navigation.
7. Apply server-side validation, CSRF and CORS controls, rate limiting, secure cookies, and safe production configuration.
8. Verify behavior using unit, integration, and browser tests and document any unavailable external checks honestly.

## Scope and users

The project is a single-user-per-workspace task manager: each registered account sees only its own tasks. It includes account management, task CRUD, filtering, pagination, and dashboard statistics. It does not include shared projects, team permissions, email verification, password reset, notifications, or a production-hosted deployment.

## System architecture

```mermaid
flowchart LR
    Browser[React + Vite browser client]
    API[Express REST API]
    Auth[Auth routes and middleware]
    Tasks[Task routes and controllers]
    Mongo[(MongoDB: users, tasks, sessions)]
    Redis[(Redis/Valkey: shared production rate limits)]
    Browser -->|HTTPS, session cookie, CSRF token| API
    API --> Auth
    API --> Tasks
    Auth --> Mongo
    Tasks --> Mongo
    Auth --> Redis
```

The client sends credentialed requests and keeps its CSRF token in memory. Express applies exact-origin CORS rules, security headers, JSON size limits, session middleware, and CSRF protection before the authentication and task routers. Controllers validate inputs and use owner-scoped Mongoose queries. Sessions are persisted in MongoDB. Production authentication throttles use a shared Redis/Valkey store; local development uses an in-memory limiter and is not suitable for multiple instances.

## Database design

### User collection

| Field | Type | Purpose |
|---|---|---|
| `_id` | ObjectId | Account identifier |
| `email` | String | Normalized unique login email |
| `passwordHash` | String | bcrypt hash; not returned by public API responses |
| `createdAt`, `updatedAt` | Date | Mongoose timestamps |

### Task collection

| Field | Type | Purpose |
|---|---|---|
| `_id` | ObjectId | Task identifier |
| `owner` | ObjectId reference to User | Server-assigned owner used for authorization |
| `title` | String | Required task name, maximum 140 characters |
| `description` | String | Optional detail, maximum 1200 characters |
| `status` | String enum | `Pending`, `In Progress`, or `Completed` |
| `priority` | String enum | `Low`, `Medium`, or `High` |
| `dueDate` | Date or null | Optional deadline |
| `createdAt`, `updatedAt` | Date | Mongoose timestamps |

The logical relationship is one User to many Tasks. Every task list, statistics aggregation, read, update, and delete operation is constrained by the authenticated user's ID. A client cannot supply or overwrite the owner. Records without an owner remain inaccessible and are not reassigned automatically.

### Session collection

The MongoDB session store persists Express session documents in the `sessions` collection with a seven-day TTL. The cookie contains only the opaque session identifier and is HttpOnly; the session payload is stored server-side. The integration test verifies a registered session survives recreating the app and session-store instances against an isolated in-memory MongoDB server.

## Modules

### Frontend

- **Authentication form:** registration and login with validation and API error feedback.
- **Workspace/dashboard:** restores the account session and displays summary metrics and recent tasks.
- **Task list:** displays server-paginated tasks and supports search and status/priority filters.
- **Task form modal:** creates and edits validated task fields.
- **API client:** sends credentials, obtains/refreshes the CSRF token, and normalizes API errors.
- **Responsive layout and accessibility:** mobile-aware navigation and layouts; browser tests include axe checks and keyboard focus restoration.

### Backend

- **Authentication controller/routes:** validates and normalizes accounts, hashes passwords, regenerates sessions on authentication, and removes sessions on logout.
- **Task controller/routes:** validates task payloads and IDs, enforces ownership, paginates filtered results, and aggregates owner-scoped statistics.
- **Authentication/CSRF middleware:** protects authenticated endpoints and cookie-authenticated mutations.
- **Rate-limit middleware:** applies shared IP limits and HMAC-derived account limits; production store failures fail closed.
- **Database configuration:** connects to MongoDB before opening the API listener and validates production MongoDB TLS settings.
- **Error middleware:** returns stable client errors and generic unexpected-error responses.

## Technology stack

| Layer | Technologies |
|---|---|
| Client | React 19, React Router, Axios, Lucide React, Vite, CSS |
| Server | Node.js, Express 5, Mongoose |
| Data and sessions | MongoDB, `connect-mongo` |
| Authentication protection | bcrypt, `express-session`, CSRF middleware, `express-rate-limit`, Redis/Valkey |
| Unit/integration tests | Node test runner, Vitest, Testing Library, MongoDB Memory Server |
| Browser/accessibility tests | Playwright, axe-core |
| Deployment targets (not yet verified) | Vercel, Render, MongoDB Atlas, Upstash |

## Installation and execution

### Requirements

- Node.js compatible with the installed Vite release (Node.js 24.19.0 was used for the recorded build)
- npm
- MongoDB for a locally running backend
- Redis/Valkey only for production shared rate limiting or the real Redis integration tests

### Install packages

From PowerShell:

```powershell
Set-Location F:\TaskFlow\backend
npm install

Set-Location F:\TaskFlow\frontend
npm install
```

Copy the safe example configuration and edit only your local development copy:

```powershell
Copy-Item F:\TaskFlow\backend\.env.example F:\TaskFlow\backend\.env
```

Configure a local MongoDB URI, a long random `SESSION_SECRET`, and `CLIENT_ORIGINS` for the Vite origin. Do not commit `.env` files or put server secrets in Vite variables. Production requires HTTPS origins, independent strong session and rate-limit secrets, TLS Redis, secure MongoDB TLS, and exact trusted proxy CIDRs.

Start the API and frontend in separate terminals:

```powershell
Set-Location F:\TaskFlow\backend
npm run dev
```

```powershell
Set-Location F:\TaskFlow\frontend
npm run dev
```

Open the Vite URL (normally `http://localhost:5173`). The backend connects to MongoDB before accepting API traffic. See the repository's [README](../README.md) and [API documentation](../docs/API.md) for all configuration and route details.

## Testing and verification

Local verification on 2026-12-24:

- Backend: 24 tests passed, including MongoDB session persistence and production MongoDB TLS configuration checks.
- Frontend unit tests: 6 passed.
- Playwright/axe browser tests: 3 passed.
- Frontend ESLint and production build passed.
- Backend and frontend dependency audits: 0 vulnerabilities reported after replacing the vulnerable development-only `nodemon` dependency version.
- The Redis-backed integration suite did not run: `REDIS_TEST_URL` was unset and the Docker daemon / local Redis service was unavailable. It is not counted as passed.
- Production Atlas connectivity, hosted Redis, cloud hosting, and live production browser workflows remain unverified.

See [TESTING-AND-SECURITY.md](TESTING-AND-SECURITY.md) for the exact check boundaries and security findings.

## Security

- bcrypt password hashes; public API responses omit password hashes.
- Regenerated sessions after login/registration; HttpOnly cookies and Secure cookies in production.
- MongoDB-backed sessions; production MongoDB URLs must use TLS and reject TLS/certificate-validation bypass options.
- Exact CORS origin allowlist and Origin plus session-bound CSRF checks on unsafe methods.
- Owner-scoped task queries and server-assigned task ownership.
- Validated task fields, dates, query parameters, and ObjectIds; JSON body limit.
- Shared production authentication rate limits over TLS Redis/Valkey; fail-closed behavior on store errors.
- Production secrets, origins, TLS Redis, and trusted proxy ranges are validated at startup.
- A distinct duplicate-email registration response remains a low-severity account-enumeration risk.

This is an implementation description, not a claim that external production infrastructure has been deployed or verified.

## Screenshots

The screenshots below are copied from the repository evidence and included in this package:

![Desktop dashboard](screenshots/dashboard.png)

![All tasks](screenshots/all-tasks.png)

![Task creation modal](screenshots/create-task-modal.png)

![Search and filters](screenshots/search-and-filters.png)

![Responsive mobile view](screenshots/mobile-responsive.png)

## Future scope

- Deploy and verify the app using controlled Vercel, Render, Atlas, and Upstash accounts.
- Add email verification, account recovery, and stronger account-enumeration resistance.
- Add optional shared workspaces, task assignment, and role-based collaboration.
- Add reminders, calendar integrations, and activity history.
- Add operational monitoring, backup/restore drills, and deployment health checks.
- Add a separately reviewed migration process if legacy ownerless data must be retained.

## Conclusion

TaskFlow provides a complete local full-stack workflow for authenticated, owner-scoped task management. The tested implementation includes persistent sessions, validated CRUD, pagination and statistics, accessibility checks, and multiple defensive controls. Local results are documented separately from Redis integration and production deployment, which remain external prerequisites rather than claimed completions.
