# TaskFlow API

Base URL: `http://localhost:5000`

All successful responses use `{ "success": true, "data": ... }`. Errors use `{ "success": false, "error": { "message": "..." } }`. The API currently has no authentication; do not expose it publicly without adding access control.

## Health

### `GET /`

Returns API health only after the server has connected to MongoDB and begun listening.

```json
{
  "success": true,
  "message": "TaskFlow API is running!"
}
```

## Tasks

Task fields:

| Field | Type | Rules |
| --- | --- | --- |
| `title` | string | Required, non-empty after trimming, maximum 140 characters in the UI |
| `description` | string | Optional; maximum 1200 characters in the UI |
| `status` | string | `Pending`, `In Progress`, or `Completed`; defaults to `Pending` |
| `priority` | string | `Low`, `Medium`, or `High`; defaults to `Medium` |
| `dueDate` | ISO date string or `null` | Optional |
| `createdAt` | date | Set by Mongoose timestamps |
| `updatedAt` | date | Set by Mongoose timestamps |

### `GET /api/tasks`

Returns all tasks, newest first. Response `data` is an array.

### `GET /api/tasks/:id`

Returns one task. Responds `400` for an invalid MongoDB ID and `404` when no task exists.

### `POST /api/tasks`

Creates a task. `title` is required; the other editable fields are optional.

```json
{
  "title": "Prepare release notes",
  "description": "Collect the finished changes",
  "status": "Pending",
  "priority": "Medium",
  "dueDate": "2026-12-30"
}
```

Returns `201` with the created task. Invalid bodies or field values return `400`.

### `PUT /api/tasks/:id`

Partially updates an existing task. Supply one or more editable fields; system fields such as `_id`, `createdAt`, and `updatedAt` cannot be set. Returns `200`, `400`, or `404` as appropriate.

### `DELETE /api/tasks/:id`

Deletes and returns the removed task. Returns `400` for an invalid ID and `404` when no task exists.

## CORS and errors

The backend allows origins listed in `CLIENT_ORIGINS`, a comma-separated environment variable. By default, local Vite origins `http://localhost:5173` and `http://127.0.0.1:5173` are allowed. Requests without an `Origin` header are allowed for non-browser clients. Configure only trusted frontend origins for deployment.

Validation errors return `400`; missing resources return `404`; unexpected server/database errors return a generic `500` message without exposing internal details. Malformed JSON is rejected by Express as a client error.
