# TaskFlow – Technical Project Report

## 1. Abstract
TaskFlow is a full-stack MERN (MongoDB, Express, React, Node.js) task management system designed for secure, responsive, and organized personal productivity. It provides authenticated workspaces, owner-scoped task CRUD, server-side search/filtering/pagination, real-time analytics, and Light/Dark themes.

## 2. Introduction & Problem Statement
Managing daily tasks across multiple priorities and deadlines requires a fast, reliable interface backed by persistent storage. Many starter task apps lack proper authentication, input validation, rate limiting, or cross-origin session security. TaskFlow addresses these gaps with a production-hardened Express API and a modern React 19 interface.

## 3. Objectives & Proposed Solution
- **Objectives**: Build a clean MVC backend, secure session authentication, MongoDB Atlas persistence, Redis-backed rate limiting, and a responsive, accessible React UI.
- **Proposed Solution**: Use Express 5 + Mongoose 9 for REST APIs and MongoDB sessions (`connect-mongo`), `rate-limit-redis` + Upstash Redis for atomic rate limiting, and React 19 + Vite + Axios for the client.

## 4. System Architecture & Module Descriptions
- **Frontend (`frontend/src/`)**: `App.jsx` manages routing (`/` and `/tasks`), authentication state, and theme persistence (`localStorage`). `api/tasks.js` configures Axios with `withCredentials: true`, CSRF token injection, and a `60000ms` timeout for Render cold starts.
- **Backend (`backend/`)**: `server.js` configures CORS, `trust proxy`, `express-session`, CSRF protection, and mounts `/api/auth` and `/api/tasks`. Controllers (`taskController.js`, `authController.js`) enforce input validation and owner-scoped queries.

## 5. Database Design
- **User Model**: `email` (unique, normalized), `passwordHash` (`bcrypt`), timestamps.
- **Task Model**: `user` (ObjectId ref), `title` (required), `description`, `status` (`Pending` | `In Progress` | `Completed`), `priority` (`Low` | `Medium` | `High`), `dueDate`, timestamps.
- **Sessions Collection**: Managed by `connect-mongo` in MongoDB Atlas.

## 6. Testing & Verification
- Backend suite: `27/27` tests passing (including `5/5` live Redis integration tests).
- Frontend suite: `6/6` Vitest tests, `eslint`, `vite build`, and `4/4` Playwright E2E + WCAG 2.1 AA checks passing.
- Security audits: `0` vulnerabilities in both `backend` and `frontend`.

## 7. Limitations & Future Improvements
- **Limitations**: Render Free Web Service cold starts (30–50s); Code0 VS Code Extension evidence requires manual completion in `ASSESSMENT.md`.
- **Future Improvements**: Task categories/tags, email reminders for due dates, and team collaboration workspaces.

## 8. Conclusion
TaskFlow demonstrates a complete, security-conscious MERN application ready for internship assessment and live cloud deployment.
