# Testing & Verification Report

This document records the actual automated tests executed for **TaskFlow**.

## 1. Backend Test Suite (`npm --prefix backend test`)
- **Latest Verified Run (with `REDIS_TEST_URL=redis://127.0.0.1:6379`)**: **27/27 PASS** (`0` failed, `0` skipped)
  - **Redis-backed rate limiting (5/5 PASS)**:
    - Atomic concurrent requests sharing IP and account budgets across app instances
    - Normalized account keys hashed with HMAC-SHA256 and expiring with configured window
    - Registration per-account budget
    - Fail-closed `503` on Redis store failure without leaking internal errors
    - Shared IP budget across login and registration routes
  - **Authentication, Sessions & Security**:
    - Registration validation, `bcrypt` password hashing, `HttpOnly` session cookies
    - Login rejection of invalid credentials, public-only user payload
    - MongoDB session persistence across app/store recreation
    - Stale session destruction & cookie clearing
    - CSRF token & trusted-origin enforcement on cookie mutations
    - Production MongoDB URI TLS + certificate validation
  - **Task CRUD, Validation & Error Handling**:
    - `GET /` health check & CORS origin enforcement
    - `GET /api/tasks` pagination, search, and status/priority filtering
    - `GET /api/tasks/stats` owner-scoped metrics
    - `GET /api/tasks/:id`, `POST /api/tasks`, `PUT /api/tasks/:id`, `DELETE /api/tasks/:id`
    - Strict ObjectId, date, field-length, and malformed/oversized JSON validation

## 2. Frontend Unit Tests (`npm --prefix frontend test -- --run`)
- **Latest Verified Run**: **6/6 PASS** (`src/api/tasks.test.js` — 3 tests; `src/App.test.jsx` — 3 tests)
  - Covers Axios API client error handling, pagination appending without duplicates, server-side search/filter reset to page 1, and unavailable statistics alert handling.

## 3. Frontend Lint & Production Build
- `npm --prefix frontend run lint`: **PASS** (`eslint .` exited with `0` errors)
- `npm --prefix frontend run build`: **PASS** (`vite build` succeeded cleanly)

## 4. Playwright E2E & Accessibility (`npx playwright test`)
- **Latest Verified Run**: **4/4 PASS** (`frontend/e2e/taskflow.spec.js`)
  - `registers, manages, filters, and paginates a task workspace` (includes WCAG 2.1 AA `axe` checks) — **PASS**
  - `logs in, restores the session, and logs out` — **PASS**
  - `follows the system theme and persists an explicit theme choice` (includes Dark Mode WCAG 2.1 AA `axe` check & reload persistence) — **PASS**
  - `keeps the task workspace usable at supported viewport widths` (`320px`, `375px`, `390px`, `768px`, `1280px`) — **PASS**

## 5. Security Audits
- `npm --prefix backend audit`: **0 vulnerabilities**
- `npm --prefix frontend audit`: **0 vulnerabilities**

## 6. Production Verification Status
- **Render Backend**: `GET https://taskflow-backend-sz3e.onrender.com/` → `200`; `GET /api/auth/me` (with Vercel `Origin`) → `401` with matching `Access-Control-Allow-Origin`.
- **Full Live End-to-End Production Flow**: Requires manual verification in the browser on `https://task-flow-smart-task-management-chi.vercel.app` after deploying commit `b395725` (`60000ms` cold-start timeout).
