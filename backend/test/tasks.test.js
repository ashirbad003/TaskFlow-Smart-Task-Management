const assert = require("node:assert/strict");
const { after, afterEach, before, beforeEach, test } = require("node:test");
const Task = require("../models/Task");
const { app } = require("../server");

const taskId = "507f1f77bcf86cd799439011";
const task = {
    _id: taskId,
    title: "Prepare release",
    description: "Review the final checklist.",
    status: "In Progress",
    priority: "High",
    dueDate: "2027-01-15T00:00:00.000Z",
    createdAt: "2026-12-20T00:00:00.000Z",
    updatedAt: "2026-12-21T00:00:00.000Z"
};

const originalMethods = {};
let server;
let baseUrl;

before(async () => {
    server = await new Promise((resolve) => {
        const instance = app.listen(0, () => resolve(instance));
    });
    baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
    await new Promise((resolve, reject) => {
        server.close((error) => error ? reject(error) : resolve());
    });
});

beforeEach(() => {
    for (const method of ["find", "findById", "create", "findByIdAndUpdate", "findByIdAndDelete"]) {
        originalMethods[method] = Task[method];
    }
    Task.find = () => ({ sort: async () => [task] });
    Task.findById = async () => task;
    Task.create = async (input) => ({ ...input, _id: taskId });
    Task.findByIdAndUpdate = async (id, input) => ({ ...task, ...input });
    Task.findByIdAndDelete = async () => task;
});

afterEach(() => {
    for (const [method, implementation] of Object.entries(originalMethods)) {
        Task[method] = implementation;
    }
});

const request = async (path, method = "GET", body) => {
    const response = await fetch(`${baseUrl}${path}`, {
        method,
        headers: body === undefined ? {} : { "Content-Type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body)
    });
    return { status: response.status, body: await response.json() };
};

test("GET / reports API health", async () => {
    const response = await request("/");
    assert.equal(response.status, 200);
    assert.equal(response.body.success, true);
});

test("CORS allows configured local frontends and withholds headers from other origins", async () => {
    const allowed = await fetch(`${baseUrl}/`, {
        headers: { Origin: "http://localhost:5173" }
    });
    assert.equal(allowed.headers.get("access-control-allow-origin"), "http://localhost:5173");

    const disallowed = await fetch(`${baseUrl}/`, {
        headers: { Origin: "https://untrusted.example" }
    });
    assert.equal(disallowed.headers.get("access-control-allow-origin"), null);
});

test("GET /api/tasks returns the task collection", async () => {
    const response = await request("/api/tasks");
    assert.equal(response.status, 200);
    assert.deepEqual(response.body.data, [task]);
});

test("GET /api/tasks/:id returns one task and handles missing or invalid IDs", async () => {
    const found = await request(`/api/tasks/${taskId}`);
    assert.equal(found.status, 200);
    assert.equal(found.body.data._id, taskId);

    Task.findById = async () => null;
    const missing = await request(`/api/tasks/${taskId}`);
    assert.equal(missing.status, 404);
    assert.equal(missing.body.success, false);

    const invalid = await request("/api/tasks/not-an-id");
    assert.equal(invalid.status, 400);
    assert.equal(invalid.body.success, false);
});

test("POST /api/tasks creates a validated task", async () => {
    const response = await request("/api/tasks", "POST", {
        title: "Prepare release",
        description: "Review the final checklist.",
        status: "In Progress",
        priority: "High",
        dueDate: "2027-01-15"
    });
    assert.equal(response.status, 201);
    assert.equal(response.body.data.title, "Prepare release");
});

test("POST /api/tasks rejects invalid task fields", async () => {
    const missingTitle = await request("/api/tasks", "POST", { status: "Pending" });
    assert.equal(missingTitle.status, 400);
    assert.equal(missingTitle.body.success, false);

    const invalidStatus = await request("/api/tasks", "POST", {
        title: "A task",
        status: "Started"
    });
    assert.equal(invalidStatus.status, 400);

    const invalidDate = await request("/api/tasks", "POST", {
        title: "A task",
        dueDate: "not-a-date"
    });
    assert.equal(invalidDate.status, 400);
});

test("PUT /api/tasks/:id updates a task and rejects empty updates", async () => {
    const updated = await request(`/api/tasks/${taskId}`, "PUT", { status: "Completed" });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.data.status, "Completed");

    const empty = await request(`/api/tasks/${taskId}`, "PUT", {});
    assert.equal(empty.status, 400);
});

test("DELETE /api/tasks/:id deletes a task and returns a consistent not-found error", async () => {
    const deleted = await request(`/api/tasks/${taskId}`, "DELETE");
    assert.equal(deleted.status, 200);
    assert.equal(deleted.body.data._id, taskId);

    Task.findByIdAndDelete = async () => null;
    const missing = await request(`/api/tasks/${taskId}`, "DELETE");
    assert.equal(missing.status, 404);
    assert.deepEqual(Object.keys(missing.body), ["success", "error"]);
});

test("malformed JSON, unexpected errors, and unknown routes use consistent responses", async () => {
    const malformed = await fetch(`${baseUrl}/api/tasks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{"
    });
    assert.equal(malformed.status, 400);
    assert.equal((await malformed.json()).success, false);

    Task.find = () => ({ sort: async () => { throw new Error("database details"); } });
    const failed = await request("/api/tasks");
    assert.equal(failed.status, 500);
    assert.equal(failed.body.error.message, "An unexpected error occurred.");

    const unknown = await request("/api/unknown");
    assert.equal(unknown.status, 404);
    assert.equal(unknown.body.error.message, "Route not found.");
});