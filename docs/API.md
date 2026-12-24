# TaskFlow API

Local base URL: `http://localhost:5000`. The frontend base URL is configurable with the public `VITE_TASKS_API_URL` setting, which should point to the task collection endpoint.

Successful responses use `{ "success": true, "data": ... }`. Errors use `{ "success": false, "error": { "message": "..." } }`. The API uses a server-side session in the HttpOnly `taskflow.sid` cookie; do not store session IDs or credentials in browser storage.

## Health

### `GET /`

Returns API health only after the server has connected to MongoDB and begun listening. It does not disclose database credentials or connection details.

## Authentication

### `GET /api/auth/csrf`

Creates or returns a CSRF token bound to the current session:

```json
{ "success": true, "data": { "token": "<session-bound-token>" } }
```

Send this value in `X-CSRF-Token` for every `POST`, `PUT`, `PATCH`, or `DELETE` request. The browser request must also include its trusted `Origin`. The frontend API module manages this token in memory and requests it again after login or registration rotates the session.

### `POST /api/auth/register`

Body: `email` and `password`. Email is trimmed and normalized to lowercase. Password must contain at least 12 characters and no more than 72 UTF-8 bytes. Registration hashes the password with bcrypt and signs the account in by issuing a new session. Returns `201` with `{ "user": { "id": "...", "email": "..." } }`. Duplicate email returns `409`; this distinct response reveals whether an email is registered (a low-severity account-enumeration risk).

### `POST /api/auth/login`

Body: `email` and `password`. Successful login regenerates the session ID and returns the public user object. Invalid credentials return a generic `401` response.

### `GET /api/auth/me`

Returns the current public user. Requires an authenticated session; otherwise returns `401`.

### `POST /api/auth/logout`

Requires authentication and a CSRF token. Destroys the session and expires the session cookie.

## Tasks

Every task endpoint requires an authenticated session. A caller can only read or modify tasks whose `owner` is their account. Tasks without an owner (including legacy records created before this change) are not returned or reassigned automatically.

Task fields:

| Field | Type | Rules |
| --- | --- | --- |
| `title` | string | Required on create; non-empty after trimming; maximum 140 characters |
| `description` | string | Optional string; maximum 1200 characters |
| `status` | string | `Pending`, `In Progress`, or `Completed`; defaults to `Pending` |
| `priority` | string | `Low`, `Medium`, or `High`; defaults to `Medium` |
| `dueDate` | ISO date / timestamp or `null` | Optional; impossible calendar dates are rejected |
| `owner` | ObjectId | Set by the server from the authenticated account; clients cannot assign it |
| `createdAt`, `updatedAt` | date | Set by Mongoose timestamps |

### `GET /api/tasks?page=1&limit=100&search=launch&status=Pending&priority=High`

Returns only the current user's tasks, newest first. `page` is a positive integer no greater than 10,000; `limit` is 1–100 (default 100). Optional `search` (maximum 120 characters) is a case-insensitive substring match on title/description; optional `status` and `priority` must be supported enum values. Filters are applied to the owner-scoped query before pagination. Response `data` is the current page and `pagination` contains `page`, `limit`, `total` (matching filtered result count), and `pages`. Unsupported query parameters and invalid bounds return `400`.

### `GET /api/tasks/stats?today=2026-12-24&timezone=Asia%2FKolkata`

Returns an owner-scoped aggregate over the entire task collection, independent of the current list page and filters:

```json
{
  "success": true,
  "data": {
    "total": 130,
    "completed": 40,
    "inProgress": 30,
    "pending": 60,
    "highPriority": 20,
    "mediumPriority": 70,
    "lowPriority": 40,
    "overdue": 12
  }
}
```

`today` must be a valid `YYYY-MM-DD` date and `timezone` a valid IANA timezone. An overdue task has a due date before that calendar day in the requested timezone and is not completed. The frontend sends the user's local calendar day and timezone.

### `GET /api/tasks/:id`

Returns one owned task. Responds `400` for a non-hex ObjectId and `404` for a missing task or a task owned by someone else.

### `POST /api/tasks`

Requires CSRF protection. Creates a task for the authenticated user; `title` is required and other editable fields are optional. Clients cannot set system or owner fields. Returns `201`. Invalid body or fields return `400`.

### `PATCH /api/tasks/:id`

Requires CSRF protection. Partially updates one or more editable fields on an owned task. Empty patches return `400`; a missing or unowned task returns `404`.

### `PUT /api/tasks/:id`

Compatibility alias with the same partial-update semantics as `PATCH`; use `PATCH` for new clients.

### `DELETE /api/tasks/:id`

Requires CSRF protection. Deletes and returns an owned task. Returns `400` for an invalid ID and `404` when missing or unowned.

## Security and deployment configuration

`CLIENT_ORIGINS` is a comma-separated exact origin allowlist. Local Vite origins are only the development defaults. In production, the backend requires explicit HTTPS origins, `SESSION_SECRET` and independent `RATE_LIMIT_KEY_SECRET` values of at least 32 bytes, `REDIS_URL` using `rediss://`, and `TRUSTED_PROXY_CIDRS` containing only exact trusted proxy IPs/CIDRs. `MONGODB_URI` must be a valid `mongodb+srv://` URL (TLS enabled by default) or a `mongodb://` URL with `tls=true` or `ssl=true`. TLS disablement and certificate-validation bypass options (`tlsInsecure`, `tlsAllowInvalidCertificates`, and `tlsAllowInvalidHostnames`) are rejected. It does not trust arbitrary forwarded headers. Redis/Valkey is shared across instances; startup fails if required security configuration or Redis is unavailable, and runtime store failures return a generic `503` before auth handlers. Authentication throttles allow 10 attempts per IP per 15 minutes, 10 login attempts per normalized account per 15 minutes, and 3 registrations per normalized account per hour. Local development uses an in-memory limiter and is not suitable for multi-instance deployment.

`SESSION_COOKIE_SAME_SITE` defaults to `lax`; `none` is accepted only in production HTTPS deployments. CORS credentials are enabled, but CORS is not authentication; task routes always require a session. Unsafe cookie-authenticated requests require a trusted Origin and session-bound CSRF token. JSON request bodies are limited to 32 KB.

Expected client errors include `400` validation/CSRF-independent input failures, `401` unauthenticated, `403` invalid/missing origin or CSRF token, `404` missing/unowned tasks, `409` duplicate account, `413` oversized JSON, `429` authentication throttling, and `503` when shared authentication protection is unavailable. Unexpected server/database failures use a generic `500` message.

The session store uses MongoDB. The isolated MongoDB-memory-server integration test verifies a session across recreated app/store instances and exercises actual owner-scoped pagination/statistics without Atlas. Redis integration tests require `REDIS_TEST_URL` for an isolated disposable service; they are not run if it is unset. Browser tests use a local mocked API and do not write to MongoDB.

Tasks without an owner remain inaccessible through the authenticated API and are never assigned automatically. If legacy records must be retained, take a verified backup, inventory ownerless IDs read-only, prepare an authoritative explicit task-to-user mapping, validate it in a dry-run, obtain approval, then apply and verify only those assignments with a rollback plan. No migration is included or run here. Before public deployment, configure real origins, secrets, TLS Redis, and trusted proxy ranges; verify the deployed Mongo session store, HTTPS cookie topology, Redis health and Atlas connectivity. Automated checks do not constitute a deployment-readiness claim.
