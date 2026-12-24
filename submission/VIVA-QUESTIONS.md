# Viva Questions and Answers

### 1. What is TaskFlow?

TaskFlow is a full-stack task management application. Registered users manage private tasks through a React web interface and an Express REST API backed by MongoDB.

### 2. Why did you choose the MERN stack?

The stack uses JavaScript across the client and server, React for component-based UI, Express for HTTP APIs, Node.js for server execution, and MongoDB for document-oriented persistence.

### 3. What is the purpose of the backend?

The backend authenticates users, validates requests, enforces task ownership, applies security middleware, persists data, paginates task results, calculates statistics, and returns consistent API responses.

### 4. How are passwords protected?

Passwords are hashed with bcrypt before storage. Authentication responses expose only public user data and never return the stored hash.

### 5. How does login persistence work?

Express creates a server-side session and sends its opaque identifier in an HttpOnly cookie. The session data is persisted in MongoDB, allowing the session to survive application/store recreation.

### 6. How does TaskFlow prevent users from reading other users' tasks?

The API derives the owner ID from the authenticated session and includes that owner in task queries and mutations. Clients cannot choose or change a task's owner.

### 7. What is CSRF protection in this application?

Every unsafe cookie-authenticated API request must include an allowed Origin and a session-bound CSRF token in `X-CSRF-Token`. The server compares tokens using a timing-safe comparison.

### 8. What role does CORS play?

CORS controls which browser origins may access credentialed responses. It is not authentication; task routes independently require an authenticated session and owner authorization.

### 9. How are search and pagination implemented?

Search and status/priority filters are validated and applied on the server to the authenticated owner's query before pagination. Page size is bounded, and the response includes page counts and the total matching result count.

### 10. Why are dashboard statistics separate from the task list?

The statistics endpoint aggregates the user's full task collection, so summary counts do not change when the user filters the visible list or loads only one page.

### 11. How does the app handle rate limiting across server instances?

Production uses shared Redis/Valkey stores for IP and normalized-account budgets. Account keys are HMAC-derived; if the store fails, authentication fails closed with a generic service-unavailable response.

### 12. Why does production require MongoDB TLS?

Database credentials, user data, tasks, and session documents should not traverse an untrusted network in plaintext. Production accepts TLS-enabled MongoDB URLs and rejects options that disable TLS or certificate validation.

### 13. How are errors handled?

Validation/authentication failures use appropriate client statuses and stable messages. Unexpected server or database errors are returned with a generic message instead of internal details.

### 14. How was accessibility checked?

Playwright tests run axe-core checks on the login screen, dashboard, and task dialog. Browser tests also exercise keyboard focus restoration and several mobile-to-desktop viewport widths.

### 15. What testing was completed?

The recorded local checks include 24 passing backend tests, 6 passing frontend unit tests, 3 passing Playwright/axe tests, lint, production build, and dependency audits reporting zero vulnerabilities.

### 16. Which test remains unavailable?

The real Redis integration suite did not run because no isolated Redis service or `REDIS_TEST_URL` was available. Its results are not counted as passing. MongoDB session persistence was tested separately with an isolated in-memory MongoDB server, not Atlas.

### 17. Is the application deployed?

No production deployment is claimed. Atlas, hosted Redis, Vercel, and Render connectivity and production workflows still need authorized credentials and deployment configuration.

### 18. What are the current limitations and future improvements?

The current system is designed for an individual user's private workspace and does not include team collaboration, reminders, email verification, or password recovery. Future work could add those capabilities and deployment monitoring after production infrastructure is configured and verified.
