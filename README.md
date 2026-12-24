# TaskFlow

TaskFlow is a full-stack task management application for organizing work by status, priority, and due date. Users sign in to a private workspace; the React dashboard reads and writes owner-scoped tasks through an Express API backed by MongoDB Atlas.

## Features

- Whole-collection overview metrics for total, pending, completed, priority, and overdue tasks.
- Create, edit, and delete tasks with title, description, status, priority, and due date.
- Server-side search across task titles and descriptions, status/priority filters, and bounded paginated task reads.
- Responsive dashboard, loading and retry states, validation feedback, and API error handling.
- Email registration and login with bcrypt-hashed passwords and MongoDB-backed HttpOnly sessions.
- Per-user task ownership, CSRF protection for cookie-authenticated mutations, and shared Redis/Valkey-backed production authentication throttling.
- MongoDB persistence through Mongoose. The frontend does not use mock tasks as its data source.

## Technology

React 19, Vite 8, React Router, Axios, Lucide React, Node.js, Express 5, MongoDB, Mongoose, Redis/Valkey, and CSS. Tests use Node's test runner, Vitest, Playwright, and axe-core. The build was verified with Node.js 24.19.0.

## Architecture

The frontend uses a credentialed Axios API module and reusable authentication, navigation, metrics, task-list, and task-form components. Task search/status/priority filters run on the server before pagination; dashboard metrics use a separate owner-scoped aggregation over the full collection. The backend follows MVC boundaries: routes apply authentication/CSRF middleware, controllers validate requests and call owner-scoped Mongoose models, and centralized middleware formats errors. The server connects to MongoDB before it begins listening; sessions use MongoDB, and production authentication throttling requires a shared TLS Redis/Valkey store.

```text
TaskFlow/
|-- .gitignore
|-- README.md
|-- ASSESSMENT.md
|-- docs/
|   `-- API.md
|-- submission/
|   |-- PROJECT-REPORT.md
|   |-- ABSTRACT.md
|   |-- TESTING-AND-SECURITY.md
|   |-- VIVA-QUESTIONS.md
|   `-- PRESENTATION.pptx
|-- backend/
|   |-- config/db.js
|   |-- controllers/authController.js
|   |-- controllers/taskController.js
|   |-- middleware/authRateLimit.js
|   |-- middleware/csrfProtection.js
|   |-- middleware/errorHandler.js
|   |-- middleware/requireAuth.js
|   |-- models/User.js
|   |-- models/Task.js
|   |-- routes/authRoutes.js
|   |-- routes/taskRoutes.js
|   |-- test/tasks.test.js
|   |-- test/authRateLimit.test.js
|   |-- test/mongoSessions.test.js
|   |-- .env.example
|   `-- server.js
`-- frontend/
    |-- src/api/tasks.js
    |-- src/components/
    |-- src/utils/taskDates.js
    |-- e2e/taskflow.spec.js
    |-- playwright.config.js
    |-- .env.example
    `-- src/main.jsx
```

## Requirements

- Node.js 24.19.0 was used for the verified build; use a Node.js release supported by the installed Vite version.
- npm.
- A running MongoDB Atlas cluster, a database user, and an IP allowed in Atlas Network Access for live persistence.
- Production: a Redis/Valkey service reachable over TLS, an independent rate-limit key secret, and the exact trusted proxy CIDRs.

## Environment setup

The backend reads `backend/.env` explicitly, independent of the current working directory. Start with the safe example:

```powershell
Copy-Item backend/.env.example backend/.env
```

Set these values in `backend/.env`:

```dotenv
PORT=5000
CLIENT_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
SESSION_SECRET=<at-least-32-random-bytes>
SESSION_COOKIE_SAME_SITE=lax
MONGODB_URI=<your-private-atlas-connection-string>
REDIS_URL=rediss://<username>:<password>@<redis-host>:<port>
RATE_LIMIT_KEY_SECRET=<independent-random-secret-at-least-32-bytes>
TRUSTED_PROXY_CIDRS=<exact-proxy-ip-addresses-or-cidrs>
```

Obtain the URI from Atlas **Cluster0 → Connect → Drivers → Node.js**. Replace the username, password, cluster host, and database placeholders. URL-encode special characters in the password. Never commit or share `backend/.env`; the repository ignore rules exclude it. Do not put database credentials in frontend variables.

Generate a session secret locally and put it only in `backend/.env`:

```powershell
node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"
```

In production, `SESSION_SECRET` and `RATE_LIMIT_KEY_SECRET` must each be at least 32 bytes and must be different independent secrets; `CLIENT_ORIGINS` must contain exact HTTPS frontend origins; `REDIS_URL` must use `rediss://`; `MONGODB_URI` must use `mongodb+srv://` or explicitly enable validated TLS; and `TRUSTED_PROXY_CIDRS` must identify only the real proxy addresses/ranges. MongoDB TLS-disabling and invalid-certificate options are rejected. Startup fails closed if required configuration or Redis is unavailable. Shared auth limits are 10 attempts per IP per 15 minutes, 10 login attempts per normalized account per 15 minutes, and 3 registrations per normalized account per hour. `SESSION_COOKIE_SAME_SITE=lax` is recommended for same-site deployments; cross-site deployments require HTTPS and `none`, plus an exact CORS origin. Cookies are HttpOnly and Secure in production. Unsafe cookie-authenticated requests require the current CSRF token from `GET /api/auth/csrf` in the `X-CSRF-Token` header. Local development uses a process-local auth limiter; it is not suitable for multi-instance deployment.

For local development, the frontend API default points to `http://localhost:5000/api/tasks`. In production, the default is the same-origin `/api/tasks` endpoint; route that path to the backend or set `VITE_TASKS_API_URL` to the backend's public task API URL at build time. Copy `frontend/.env.example` to `frontend/.env` to override the local default. Vite variables are public client configuration and must never contain secrets.

Atlas also requires the cluster to be resumed, a database user to exist, and the backend's egress IP to be allowed under **Security → Network Access**. Keep the allowed IP list narrow; do not use `0.0.0.0/0`.

### Accounts and existing tasks

Create an account from the TaskFlow sign-in screen; the account is automatically signed in after registration. Passwords are hashed with bcrypt and are never returned by the API. Task endpoints require a valid session and return or mutate only that user's tasks.

Tasks that existed before owner scoping and have no `owner` value are deliberately not visible through the authenticated API. No automatic migration or reassignment is performed. If retention is required, first take and verify a restorable backup; generate a read-only inventory of ownerless task IDs and counts; build a reviewed, explicit task-ID-to-account-ID mapping from authoritative records (never infer owners from email, task text, or creation dates); and run a dry-run that checks every task/user reference, duplicate mapping, and expected record count. Have the mapping and dry-run report approved before applying only the explicit owner updates. Verify before/after counts and sample the intended owners, keep the backup through a defined rollback window, and stop if any record is ambiguous. No migration is included or run by this project.

## Run locally

Install each package set once:

```powershell
Set-Location F:\TaskFlow\backend
npm install

Set-Location F:\TaskFlow\frontend
npm install
```

Start the backend in one terminal after configuring `backend/.env`:

```powershell
Set-Location F:\TaskFlow\backend
npm run dev
```

A successful startup logs `MongoDB connected.` and then the API listening port. If the URI is absent or invalid, startup exits without serving requests.

Start the frontend in another terminal:

```powershell
Set-Location F:\TaskFlow\frontend
npm run dev
```

Open the Vite URL (normally `http://localhost:5173`). The browser must use an origin listed in `CLIENT_ORIGINS`. The default list allows localhost and 127.0.0.1 on port 5173.

## API

See [docs/API.md](docs/API.md) for routes, request fields, response envelopes, and status codes. The API base URL is `http://localhost:5000`; task routes use `/api/tasks`.

The college submission deliverables are indexed in [submission/README.md](submission/README.md).

## Testing

```powershell
npm --prefix backend test
npm --prefix frontend test
npm --prefix frontend run test:e2e
npm --prefix frontend run lint
npm --prefix frontend run build
npm --prefix backend audit
npm --prefix frontend audit
git diff --check
```

Backend unit tests isolate task/user behavior; a separate in-memory MongoDB integration test verifies session persistence across recreated app/store instances and real owner-scoped pagination/statistics without Atlas. Redis integration tests require `REDIS_TEST_URL` pointing to an isolated disposable Redis/Valkey service; without it, that suite reports that it did not run. Playwright and axe-core exercise authentication, task CRUD, search/filter, pagination beyond 100 tasks, accessible dialog behavior, and responsive widths against a local mocked API, not a live database. These checks do not prove Atlas connectivity, production Redis/TLS/proxy configuration, or deployed cookie behavior.

Verification on 2026-12-24: backend test results, frontend unit tests, Playwright/accessibility tests, lint, production build, and dependency audits are recorded in [ASSESSMENT.md](ASSESSMENT.md). The MongoDB session integration uses an isolated in-memory server; real Redis integration requires an isolated Redis service and is not reported as passed when unavailable. Production MongoDB configuration rejects plaintext and insecure TLS options. The backend's development-only `nodemon` version was pinned to a release without the reported `minimatch` advisories. No live Atlas or production Redis checks are claimed. The independent security review found no other confirmed issues; duplicate registration still returns a distinct `409`, which is a low-severity account-enumeration risk. Deployment and hosted configuration remain unverified until real hosting/database credentials are authorized and available.

## Screenshots

### Desktop Dashboard
![TaskFlow Dashboard](docs/screenshots/dashboard.png)

### All Tasks
![TaskFlow All Tasks](docs/screenshots/all-tasks.png)

### Create Task Modal
![TaskFlow Create Task Modal](docs/screenshots/create-task-modal.png)

### Search & Filters
![TaskFlow Search and Filters](docs/screenshots/search-and-filters.png)

### Mobile Responsive View
![TaskFlow Mobile Responsive](docs/screenshots/mobile-responsive.png)

## Assessment activity evidence

The Code0 activity requirement and three user-reported activity entries are recorded in [ASSESSMENT.md](ASSESSMENT.md). Native CodeZero evidence was not recovered, so those activities are not independently verified.

## Future enhancements

- Add deployment-specific monitoring and operational health checks.
- If legacy data must be retained, perform a separately approved backup-first explicit owner mapping; never auto-assign.
