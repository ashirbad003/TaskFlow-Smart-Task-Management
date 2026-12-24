<div align="center">

# TaskFlow

### Smart Task Management, Simplified.

A full-stack MERN task management workspace with session-based authentication, Redis-backed rate limiting, owner-scoped task CRUD, server-side search and pagination, and a responsive Light/Dark SaaS interface.

[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=000)](https://react.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-24.19-339933?style=for-the-badge&logo=nodedotjs&logoColor=fff)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-5-000000?style=for-the-badge&logo=express&logoColor=fff)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?style=for-the-badge&logo=mongodb&logoColor=fff)](https://www.mongodb.com/)
[![Redis](https://img.shields.io/badge/Redis-Upstash-DC382D?style=for-the-badge&logo=redis&logoColor=fff)](https://redis.io/)

**[Live Demo](https://task-flow-smart-task-management-chi.vercel.app)** · **[GitHub Repository](https://github.com/ashirbad003/TaskFlow-Smart-Task-Management)** · **[API Docs](API_DOCUMENTATION.md)** · **[Testing Report](TESTING.md)**

</div>

---

## Project Preview

<table>
  <tr>
    <td align="center" width="50%">
      <img src="screenshots/dashboard.png" alt="TaskFlow Dashboard" />
      <br /><sub><b>Dashboard Overview</b> — Metrics, completion ring & recent tasks</sub>
    </td>
    <td align="center" width="50%">
      <img src="screenshots/all-tasks.png" alt="TaskFlow All Tasks" />
      <br /><sub><b>All Tasks</b> — Owner-scoped task list with status & priority badges</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="screenshots/create-task-modal.png" alt="TaskFlow Create Task Modal" />
      <br /><sub><b>Create & Edit Modal</b> — Validated task form with due date</sub>
    </td>
    <td align="center" width="50%">
      <img src="screenshots/search-and-filters.png" alt="TaskFlow Search and Filters" />
      <br /><sub><b>Search & Filters</b> — Server-side search, status & priority filtering</sub>
    </td>
  </tr>
</table>

---

## About TaskFlow

- **What it solves**: Replaces scattered to-do lists with a secure, authenticated workspace where every task is validated, scoped to its owner, and tracked by status, priority, and due date.
- **Why it was built**: To demonstrate production-grade MERN engineering—combining `HttpOnly` session persistence, CSRF protection, Redis rate limiting, and WCAG 2.1 AA accessibility.
- **Who benefits**: Individual developers, students, and small teams who want a fast, distraction-free task tracker across desktop and mobile.

---

## Features

| Category | Implemented Capabilities |
| --- | --- |
| **Authentication & Security** | Registration, login, logout, `bcrypt` password hashing, `HttpOnly` MongoDB sessions, CSRF tokens, trusted-origin checks, and Redis-backed rate limiting |
| **Task Management** | Create, read, update, and delete owner-scoped tasks with `title`, `description`, `status`, `priority`, and `dueDate` |
| **Search & Filtering** | Server-side search, status/priority filters, bounded pagination (`Load more tasks`), and overdue task detection |
| **Dashboard Experience** | Animated summary counters, completion ring, priority breakdown chart, and productivity banner |
| **Light & Dark Themes** | Dedicated Light (soft lavender) and Dark (deep navy/neon) themes persisted in `localStorage` (`taskflow-theme`) with `prefers-reduced-motion` support |
| **Responsive Interface** | Tested across `320px`, `375px`, `390px`, `768px`, and `1280px` viewports with zero horizontal overflow |

---

## Technology Stack

- **Frontend**: React 19, Vite 8, React Router 7, Axios, Lucide React, CSS
- **Backend**: Node.js, Express 5, Mongoose 9, `express-session`, `connect-mongo`, `bcrypt`, `cors`, `express-rate-limit`, `rate-limit-redis`, `redis`
- **Database & Cache**: MongoDB Atlas, Upstash Redis (`rediss://`)
- **Testing & QA**: Node.js `node --test`, Vitest, Testing Library, Playwright, `@axe-core/playwright`, ESLint
- **Deployment**: Vercel (Frontend), Render Free Web Service (Backend)

---

## Architecture

```mermaid
flowchart LR
    A["React 19 Frontend\n(Vercel)"] -->|"HTTPS + Cookies + CSRF\nAxios (/api/auth, /api/tasks)"| B["Express 5 API\n(Render)"]
    B -->|"Mongoose 9 + connect-mongo"| C[("MongoDB Atlas\nTasks, Users & Sessions")]
    B -->|"rate-limit-redis (TLS)"| D[("Upstash Redis\nAuth Rate Limiting")]
```

---

## Project Structure

```text
TaskFlow/
├── backend/
│   ├── config/          # MongoDB connection & production URI validation
│   ├── controllers/     # Auth & Task request handlers
│   ├── middleware/      # Auth, CSRF, rate limiting, error handling
│   ├── models/          # Mongoose User & Task schemas
│   ├── routes/          # /api/auth and /api/tasks routes
│   ├── test/            # Backend unit & Redis integration tests
│   ├── server.js        # Express app & startup sequence
│   └── .env.example
├── frontend/
│   ├── e2e/             # Playwright E2E & accessibility specs
│   ├── src/
│   │   ├── api/         # Axios client, CSRF, auth & task APIs
│   │   ├── components/  # UI components, 3D SVG illustrations, ThemeToggle
│   │   └── utils/       # Date & overdue helpers
│   ├── vercel.json      # Vercel SPA rewrite
│   └── .env.example
├── screenshots/         # Genuine application screenshots
├── render.yaml          # Render Free Web Service blueprint
├── README.md
├── TESTING.md
├── AI_USAGE.md
├── API_DOCUMENTATION.md
├── PROJECT_REPORT.md
└── ASSESSMENT.md
```

---

## Installation & Setup

### 1. Clone the repository
```powershell
git clone https://github.com/ashirbad003/TaskFlow-Smart-Task-Management.git
Set-Location TaskFlow
```

### 2. Backend setup
```powershell
Set-Location backend
npm install
Copy-Item .env.example .env
```
Configure `backend/.env` (never commit `.env`):
- `PORT=5000`
- `MONGODB_URI=<your-mongodb-atlas-uri>`
- `CLIENT_ORIGINS=http://localhost:5173,http://127.0.0.1:5173`
- `SESSION_SECRET=<32+-byte-random-secret>`
- `RATE_LIMIT_KEY_SECRET=<32+-byte-independent-random-secret>`
- Production-only: `NODE_ENV=production`, `REDIS_URL=<upstash-rediss-uri>`, `TRUSTED_PROXY_CIDRS=10.0.0.0/8,172.16.0.0/12,127.0.0.0/8`, `SESSION_COOKIE_SAME_SITE=none`

Run backend:
```powershell
npm run dev
```

### 3. Frontend setup
```powershell
Set-Location ..\frontend
npm install
Copy-Item .env.example .env
```
Optional `frontend/.env` for non-default API URL:
- `VITE_TASKS_API_URL=http://localhost:5000/api/tasks`

Run frontend:
```powershell
npm run dev
```

---

## Mobile Responsive View

<div align="center">
  <img src="screenshots/mobile-responsive.png" alt="TaskFlow Mobile Responsive" width="320" />
</div>

---

## API Overview

See [API_DOCUMENTATION.md](API_DOCUMENTATION.md) for complete request/response schemas and status codes.
- `GET /` — Health check
- `/api/auth/*` — `GET /csrf`, `POST /register`, `POST /login`, `POST /logout`, `GET /me`
- `/api/tasks/*` — `GET /`, `GET /stats`, `GET /:id`, `POST /`, `PUT /:id`, `DELETE /:id`

---

## Testing & Quality

| Suite | Command | Result |
| --- | --- | --- |
| **Backend + Live Redis** | `npm --prefix backend test` | **27/27 PASS** (with `REDIS_TEST_URL`) |
| **Frontend Unit Tests** | `npm --prefix frontend test -- --run` | **6/6 PASS** |
| **Frontend Lint & Build** | `npm --prefix frontend run lint` & `build` | **PASS** (`0` errors) |
| **Playwright E2E & WCAG AA** | `npx playwright test` | **4/4 PASS** |
| **Security Audits** | `npm audit` (backend & frontend) | **0 vulnerabilities** |

See [TESTING.md](TESTING.md) for full details.

---

## AI-Assisted Development

Developed in **Visual Studio Code** with **CodeZero** assistance for code review, debugging, UI/UX refinements, and test verification. CodeZero is not claimed to be the official Code0 extension; see [AI_USAGE.md](AI_USAGE.md) and [ASSESSMENT.md](ASSESSMENT.md).

---

## Documentation

- [TESTING.md](TESTING.md) — Complete test results and verification logs
- [AI_USAGE.md](AI_USAGE.md) — AI-assisted development disclosure
- [API_DOCUMENTATION.md](API_DOCUMENTATION.md) — REST API endpoints and error formats
- [PROJECT_REPORT.md](PROJECT_REPORT.md) — Technical project report
- [ASSESSMENT.md](ASSESSMENT.md) — Internship assessment activity log

---

## Known Limitations

- Render Free Web Services spin down after inactivity, causing 30–50+ second cold starts (mitigated in `frontend/src/api/tasks.js` with a `60000ms` timeout and an in-app **Try again** button).
- Full live end-to-end production flow on Vercel + Render should be verified in the browser after each deployment.

---

<div align="center">

Built with dedication as a MERN Stack development project.

**Developer: Ashirbad Pattnaik**

</div>
