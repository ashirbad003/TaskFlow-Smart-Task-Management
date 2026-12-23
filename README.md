# TaskFlow

TaskFlow is a full-stack task management application for organizing work by status, priority, and due date. The React dashboard reads and writes tasks through an Express API backed by MongoDB Atlas.

## Features

- Overview metrics for total, pending, completed, and overdue tasks.
- Create, edit, and delete tasks with title, description, status, priority, and due date.
- Search across task titles and descriptions; filter by status and priority.
- Responsive dashboard, loading and retry states, validation feedback, and API error handling.
- MongoDB persistence through Mongoose. The frontend does not use mock tasks as its data source.

## Technology

React 19, Vite 8, React Router, Axios, Lucide React, Node.js, Express 5, MongoDB Atlas, Mongoose, and CSS. The current build was verified with Node.js 24.19.0.

## Architecture

The frontend uses a small Axios API module and reusable navigation, metrics, task-list, and task-form components. The backend follows MVC boundaries: routes map HTTP methods to controllers, controllers validate requests and call the Mongoose model, and centralized middleware formats errors. The server connects to MongoDB before it begins listening.

```text
TaskFlow/
|-- .gitignore
|-- README.md
|-- ASSESSMENT.md
|-- docs/
|   `-- API.md
|-- backend/
|   |-- config/db.js
|   |-- controllers/taskController.js
|   |-- middleware/errorHandler.js
|   |-- models/Task.js
|   |-- routes/taskRoutes.js
|   |-- test/tasks.test.js
|   |-- .env.example
|   `-- server.js
`-- frontend/
    |-- src/api/tasks.js
    |-- src/components/
    |-- src/utils/taskDates.js
    |-- .env.example
    `-- src/main.jsx
```

## Requirements

- Node.js 24.19.0 was used for the verified build; use a Node.js release supported by the installed Vite version.
- npm.
- A running MongoDB Atlas cluster, a database user, and an IP allowed in Atlas Network Access for live persistence.

## Environment setup

The backend reads `backend/.env` explicitly, independent of the current working directory. Start with the safe example:

```powershell
Copy-Item backend/.env.example backend/.env
```

Set these values in `backend/.env`:

```dotenv
PORT=5000
CLIENT_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
MONGODB_URI=<your-private-atlas-connection-string>
```

Obtain the URI from Atlas **Cluster0 → Connect → Drivers → Node.js**. Replace the username, password, cluster host, and database placeholders. URL-encode special characters in the password. Never commit or share `backend/.env`; the repository ignore rules exclude it. Do not put database credentials in frontend variables.

For a non-default frontend API location, copy `frontend/.env.example` to `frontend/.env` and change `VITE_TASKS_API_URL`. Vite variables are public client configuration and must never contain secrets.

Atlas also requires the cluster to be resumed, a database user to exist, and the backend machine's current IP to be allowed under **Security → Network Access**. Keep the allowed IP list narrow; do not use `0.0.0.0/0` for routine development.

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

## Testing

```powershell
Set-Location F:\TaskFlow\backend
npm test

Set-Location F:\TaskFlow\frontend
npm run lint
npm run build
```

The backend HTTP tests replace Mongoose model methods with test doubles. They verify route behavior and validation but do not prove MongoDB connectivity or persistence. Perform live CRUD and restart-persistence checks only after Atlas is configured and the backend logs a successful connection. Never report a live database test based on the unit suite.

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

- Add authentication and per-user task ownership.
- Add pagination and server-side filtering for larger task collections.
- Add an opt-in integration test that runs against a configured disposable database.
- Add deployment-specific CORS origins, monitoring, and operational health checks.
