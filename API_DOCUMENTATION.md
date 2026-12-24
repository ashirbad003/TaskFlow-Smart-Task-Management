# TaskFlow API Documentation

Base URL (local): `http://localhost:5000`
Base URL (production): `https://taskflow-backend-sz3e.onrender.com`

## Health Check
- `GET /` → `200 OK`
  ```json
  { "success": true, "message": "TaskFlow API is running!" }
  ```

## Authentication (`/api/auth`)
All cookie-based mutations (`POST`, `PUT`, `DELETE`) require a valid `Origin` in `CLIENT_ORIGINS` and an `X-CSRF-Token` header obtained from `GET /api/auth/csrf`.

- `GET /api/auth/csrf` — Returns `{ "success": true, "data": { "token": "<csrf-token>" } }`.
- `POST /api/auth/register` — Registers a user (`{ "email", "password" }`), hashes password with `bcrypt`, starts an `HttpOnly` session, returns `201 Created` with public user data.
- `POST /api/auth/login` — Authenticates credentials, starts an `HttpOnly` session, returns `200 OK`.
- `POST /api/auth/logout` — Destroys session and clears cookie, returns `200 OK`.
- `GET /api/auth/me` — Returns current authenticated user (`200 OK`) or `401 Unauthorized`.

## Tasks (`/api/tasks`)
All `/api/tasks` routes require an authenticated session (`401` if unauthenticated) and are strictly scoped to the logged-in user.

- `GET /api/tasks` — Query params: `page`, `limit` (max 100), `search`, `status`, `priority`. Returns `{ "success": true, "data": { "items": [...], "pagination": { "page", "limit", "total", "pages" } } }`.
- `GET /api/tasks/stats` — Query param: `tzOffsetMinutes`. Returns owner-scoped counts: `total`, `completed`, `inProgress`, `pending`, `overdue`, `highPriority`, `mediumPriority`, `lowPriority`.
- `GET /api/tasks/:id` — Returns single task (`200 OK`), `400` for invalid ObjectId, `404` if not found.
- `POST /api/tasks` — Body: `{ "title" (required), "description", "status", "priority", "dueDate" }`. Returns `201 Created`.
- `PUT /api/tasks/:id` — Partial update of allowed fields. Returns `200 OK`.
- `DELETE /api/tasks/:id` — Deletes owner-scoped task. Returns `200 OK`.

## Error Format
All errors return consistent JSON:
```json
{ "success": false, "error": { "message": "<description>" } }
```
Common status codes: `400` (validation/ObjectId), `401` (unauthenticated), `403` (CSRF/origin), `404` (not found), `429` (rate limited), `503` (Redis store unavailable).
