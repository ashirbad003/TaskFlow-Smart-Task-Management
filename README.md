# TaskFlow – Smart Task Management

TaskFlow is a full-stack MERN (MongoDB, Express, React, Node.js) task management application with session-based authentication, Redis-backed rate limiting, owner-scoped task CRUD, search, filtering, pagination, and a responsive Light/Dark SaaS UI.

- **GitHub Repository**: https://github.com/ashirbad003/TaskFlow-Smart-Task-Management
- **Live Frontend (Vercel)**: https://task-flow-smart-task-management-chi.vercel.app
- **Live Backend (Render)**: https://taskflow-backend-sz3e.onrender.com

## Problem Statement & Solution

**Problem**: Teams and individuals need a secure, responsive workspace to track tasks by status, priority, and due date without exposing data across user accounts or suffering from unvalidated inputs.

**Solution**: TaskFlow pairs a React 19 + Vite frontend with an Express 5 MVC backend backed by MongoDB Atlas for persistent tasks/sessions and Upstash Redis for atomic authentication rate limiting.

## Features

- **Authentication & Sessions**: User registration, login, logout, `bcrypt` password hashing, `HttpOnly` session cookies stored in MongoDB, and CSRF + trusted-origin protection.
- **Task CRUD**: Create, read, update, and delete owner-scoped tasks with `title`, `description`, `status` (`Pending`, `In Progress`, `Completed`), `priority` (`Low`, `Medium`, `High`), and `dueDate`.
- **Search, Filter & Pagination**: Server-side search, status/priority filtering, and bounded pagination (`Load more tasks`), plus overdue task detection.
- **Dashboard & Analytics**: Animated summary cards, completion ring, priority breakdown chart, and productivity banner.
- **Light & Dark Mode**: Dedicated Light (soft lavender) and Dark (deep navy/neon) themes persisted in `localStorage` (`taskflow-theme`), respecting `prefers-reduced-motion`.

## Technologies & Dependencies

- **Frontend**: React 19, Vite 8, React Router 7, Axios, Lucide React, CSS
- **Backend**: Node.js, Express 5, Mongoose 9, `express-session`, `connect-mongo`, `bcrypt`, `cors`, `express-rate-limit`, `rate-limit-redis`, `redis`
- **Testing**: Node.js `node --test` (backend), Vitest + Testing Library (frontend), Playwright + `@axe-core/playwright` (E2E & WCAG AA)

## Architecture & Folder Structure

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
├── docs/screenshots/    # Captured application screenshots
├── screenshots/         # Assessment screenshots directory
├── render.yaml          # Render Free Web Service blueprint
├── README.md
├── TESTING.md
├── AI_USAGE.md
├── API_DOCUMENTATION.md
└── PROJECT_REPORT.md
```

## Setup & Installation

### Requirements
- Node.js (verified on Node.js 24.19.0) and npm
- MongoDB Atlas cluster (or local MongoDB for development)
- Redis (Upstash `rediss://...` for production; local Docker `redis:7-alpine` for Redis integration tests)

### Backend Setup
```powershell
Set-Location F:\TaskFlow\backend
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

### Frontend Setup
```powershell
Set-Location F:\TaskFlow\frontend
npm install
Copy-Item .env.example .env
```
Configure `frontend/.env` if targeting a non-default API:
- `VITE_TASKS_API_URL=http://localhost:5000/api/tasks`

Run frontend:
```powershell
npm run dev
```

## API Overview

See [API_DOCUMENTATION.md](API_DOCUMENTATION.md) for full request/response details.
- `GET /` — Health check
- `/api/auth/*` — `GET /csrf`, `POST /register`, `POST /login`, `POST /logout`, `GET /me`
- `/api/tasks/*` — `GET /`, `GET /stats`, `GET /:id`, `POST /`, `PUT /:id`, `DELETE /:id`

## Testing

See [TESTING.md](TESTING.md) for full results.
```powershell
npm --prefix backend test
npm --prefix frontend run lint
npm --prefix frontend test -- --run
npm --prefix frontend run build
```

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

## Deployment

- **Frontend**: Deployed on Vercel (`frontend/vercel.json` handles SPA routing; `VITE_TASKS_API_URL` points to `https://taskflow-backend-sz3e.onrender.com/api/tasks`).
- **Backend**: Deployed on Render Free Web Service (`render.yaml` with `plan: free` and `healthCheckPath: /`).

## Known Limitations & AI Development Experience

- Render Free Web Services spin down after inactivity, causing 30–50+ second cold starts (mitigated in `frontend/src/api/tasks.js` with a `60000ms` timeout and an in-app **Try again** button).
- Developed in **Visual Studio Code** with **CodeZero** assistance for code review, debugging, UI/UX refinements, and test verification; see [AI_USAGE.md](AI_USAGE.md) and [ASSESSMENT.md](ASSESSMENT.md).
