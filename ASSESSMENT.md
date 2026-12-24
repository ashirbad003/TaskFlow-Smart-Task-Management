# Internship Assessment Evidence

## CodeZero activity requirement

The project brief requires 3–5 documented CodeZero activities. The user confirms that the three reviews below were performed in CodeZero with GitHub Copilot on **2026-12-23**. Their review outputs are present earlier in this CodeZero conversation. No stable native session IDs, export references, or CodeZero screenshots were surfaced during this documentation pass, so none are claimed here.

The CodeZero work list returned no work items; this is not a session-history listing. CodeZero Help identifies the **Earlier** session rail as the place to reopen prior chats, but that UI was not available to inspect through the tools used here. The `docs/code0-evidence/screenshots/` directory contains only `.gitkeep`.

## Activity 1 — Backend Code Review

- **Date / tool:** 2026-12-23, CodeZero with GitHub Copilot (user-confirmed).
- **Scope:** `backend/controllers/taskController.js`, `backend/models/Task.js`, `backend/routes/taskRoutes.js`, `backend/middleware/errorHandler.js`, and `backend/server.js`.
- **Key findings:** No authentication or authorization protects the task routes if the API is network-accessible; task listing is unbounded and lacks pagination/index support; `PUT` accepts partial updates; JavaScript date parsing accepts some impossible calendar dates. The review also acknowledged the clear MVC separation, input allowlist and field validation, ObjectId checks, centralized error handling, and startup-after-database-connect behavior.
- **Evidence reference:** Activity 1 review output in the current CodeZero conversation. No stable native session ID, export, or screenshot reference recovered.

## Activity 2 — Frontend API and Form Review

- **Date / tool:** 2026-12-23, CodeZero with GitHub Copilot (user-confirmed).
- **Scope:** `frontend/src/api/tasks.js`, `frontend/src/components/TaskFormModal.jsx`, `frontend/src/App.jsx`, `frontend/src/components/TaskList.jsx`, and `frontend/src/utils/taskDates.js`.
- **Key findings:** The dialog lacks keyboard focus containment/restoration; malformed list responses can be shown as an empty list; concurrent deletes are tracked with one ID; form fields stay editable during a save; network error guidance hardcodes localhost despite a configurable API URL; impossible date-only values are normalized. The review also acknowledged Axios configuration, API error mapping, form constraints, loading/error states, and local-calendar date handling.
- **Evidence reference:** Activity 2 review output in the current CodeZero conversation. No stable native session ID, export, or screenshot reference recovered.

## Activity 3 — Backend Test Coverage Review

- **Date / tool:** 2026-12-23, CodeZero with GitHub Copilot (user-confirmed).
- **Scope:** `backend/test/tasks.test.js`, `backend/controllers/taskController.js`, `backend/middleware/errorHandler.js`, `backend/server.js`, and `backend/package.json`.
- **Key findings:** Tests mock every Task model method, so actual Mongoose validation and database behavior are not exercised; validation and ObjectId negative cases are narrow; some error-handler branches are untested; and the CORS test assumes the default origin configuration. The review acknowledged isolated HTTP-level testing, coverage of common CRUD/status/error paths, and sanitization of unexpected 500 errors. **The test suite was not executed** as part of this review.
- **Evidence reference:** Activity 3 review output in the current CodeZero conversation. No stable native session ID, export, or screenshot reference recovered.

## Evidence retrieval status

The CodeZero tools available during this pass did not expose prior chat transcripts, native session IDs, transcript export, or screenshot capture. The supported Help identifies the **Earlier** session rail as the UI location for prior chats, but that UI could not be operated through the available tools. The work-list query returned no work items; it is not a session-history result.

No evidence files were created. These requested screenshot paths are unavailable: `docs/code0-evidence/activity-1-backend-review.png`, `docs/code0-evidence/activity-2-frontend-review.png`, and `docs/code0-evidence/activity-3-test-coverage-review.png`. The evidence `screenshots/` directory contains only `.gitkeep`. The review outputs remain visible in this conversation but no export or stable native reference was recovered. Existing blocker records and application screenshots are not substitutes.

## Final implementation and verification — 2026-12-24

The approved working-tree scope now includes bcrypt account authentication, MongoDB-backed HTTP sessions, owner-scoped task APIs, CSRF/Origin enforcement, bounded server-side task filtering/pagination, and owner-scoped full-collection status/priority/overdue aggregates. Production authentication throttling uses shared Redis/Valkey stores with a shared IP budget and HMAC-derived account keys; it fails closed on store errors and requires TLS Redis, independent secrets, exact trusted proxy CIDRs, and exact HTTPS origins. The frontend consumes server pagination and full-collection metrics and has isolated auth/task workflows, accessibility, and responsive browser coverage.

Verification on 2026-12-24:

- Backend: **24 tests passed**. The in-memory MongoDB integration verified session persistence across recreated app/store instances and actual owner-scoped pagination/statistics. Production MongoDB URI validation has focused coverage for secure SRV/TLS URLs and rejected TLS disablement/certificate bypass. The real Redis/Valkey integration suite reported it did not run because `REDIS_TEST_URL` was not configured and no local Redis test service was available.
- Frontend unit tests: **6 passed**.
- Playwright/axe browser tests: **3 passed**, covering registration/login/logout/session restoration, create/edit/delete, filters, load-more beyond 100 tasks including retry, accessibility checks, keyboard focus restoration, and widths 320/375/390/768/1280.
- Frontend lint and production build passed; `git diff --check` passed.
- Frontend and backend dependency audits: **0 vulnerabilities** after pinning the development-only `nodemon` dependency to a release that does not pull the vulnerable `minimatch` version.
- Independent security review confirmed production MongoDB TLS was not enforced. Production now rejects plaintext MongoDB URLs and TLS/certificate-validation bypass options; development and test configurations continue to accept local MongoDB URLs. No other confirmed findings were reported. Duplicate registration still returns a distinct `409`, a low-severity account-enumeration risk.

The MongoDB integration uses only a fresh local in-memory server; browser tests use a mocked API. No Atlas/production database, live Redis service, or deployed environment was accessed, and no real database records were changed. Actual `.env` files and secrets were not modified or included in test output. The Redis integration, although implemented with coverage for cross-instance budgets, concurrency, expiry, registration limits, and fail-closed behavior, remains unrun without `REDIS_TEST_URL` and an isolated service; it is not counted as passed. Ownerless legacy tasks remain inaccessible and unchanged; a backup-first, read-only inventory, reviewed explicit mapping, dry-run, approval, and verification procedure is documented. Staging and production configuration and behavior remain unverified; this assessment does not claim deployment readiness.
