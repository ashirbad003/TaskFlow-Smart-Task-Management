const assert = require("node:assert/strict");
const { after, afterEach, before, beforeEach, test } = require("node:test");
const bcrypt = require("bcrypt");
const mongoose = require("mongoose");
const Task = require("../models/Task");
const User = require("../models/User");
const authRateLimit = require("../middleware/authRateLimit");
const { app } = require("../server");

const taskId = "507f1f77bcf86cd799439011";
const userId = "507f191e810c19729de860ea";
const password = "correct horse battery staple";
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
let passwordHash;
let mockUser;
let cookieHeader = "";
let csrfToken = "";
let lastTaskFilter;
const origin = "http://localhost:5173";

before(async () => {
    passwordHash = await bcrypt.hash(password, 4);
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

beforeEach(async () => {
    for (const method of ["find", "findOne", "countDocuments", "aggregate", "findById", "create", "findOneAndUpdate", "findByIdAndUpdate", "findOneAndDelete", "findByIdAndDelete"]) {
        originalMethods[method] = Task[method];
    }
    for (const method of ["create", "findOne", "findById"]) {
        originalMethods[`User.${method}`] = User[method];
    }
    mockUser = {
        _id: userId,
        id: userId,
        email: "person@example.com",
        passwordHash
    };
    User.create = async (input) => ({ ...input, _id: userId, id: userId });
    User.findOne = () => ({ select: async () => mockUser });
    User.findById = async () => mockUser;
    cookieHeader = "";
    csrfToken = "";
    authRateLimit.reset();

    Task.find = (filter) => {
        lastTaskFilter = filter;
        return {
        sort() { return this; },
        skip() { return this; },
        limit: async () => [task]
        };
    };
    Task.countDocuments = async () => 1;
    Task.aggregate = async () => [];
    Task.findOne = async (filter) => {
        lastTaskFilter = filter;
        return task;
    };
    Task.create = async (input) => {
        lastTaskFilter = input;
        return { ...input, _id: taskId };
    };
    Task.findOneAndUpdate = async (filter, update) => {
        lastTaskFilter = filter;
        return { ...task, ...update.$set };
    };
    Task.findOneAndDelete = async (filter) => {
        lastTaskFilter = filter;
        return task;
    };
    lastTaskFilter = null;

    await request("/api/auth/register", "POST", {
        email: "session-user@example.com",
        password
    });
    csrfToken = "";
});

afterEach(() => {
    for (const [method, implementation] of Object.entries(originalMethods)) {
        if (method.startsWith("User.")) {
            User[method.slice(5)] = implementation;
        } else {
            Task[method] = implementation;
        }
    }
});

const request = async (path, method = "GET", body) => {
    const unsafe = !["GET", "HEAD", "OPTIONS"].includes(method);
    if (unsafe && !csrfToken) {
        const csrfResponse = await fetch(`${baseUrl}/api/auth/csrf`, {
            headers: { Origin: origin, ...(cookieHeader ? { Cookie: cookieHeader } : {}) }
        });
        const csrfCookie = csrfResponse.headers.get("set-cookie");
        if (csrfCookie) cookieHeader = csrfCookie.split(";")[0];
        csrfToken = (await csrfResponse.json()).data.token;
    }
    const response = await fetch(`${baseUrl}${path}`, {
        method,
        headers: {
            ...(body === undefined ? {} : { "Content-Type": "application/json" }),
            Origin: origin,
            ...(cookieHeader ? { Cookie: cookieHeader } : {}),
            ...(unsafe ? { "X-CSRF-Token": csrfToken } : {})
        },
        body: body === undefined ? undefined : JSON.stringify(body)
    });
    const setCookie = response.headers.get("set-cookie");
    if (setCookie) {
        cookieHeader = setCookie.split(";")[0];
        csrfToken = "";
    }
    return { status: response.status, body: await response.json(), headers: response.headers };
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
    assert.deepEqual(response.body.pagination, { page: 1, limit: 100, total: 1, pages: 1 });
    assert.deepEqual(lastTaskFilter, { owner: userId });
});

test("GET /api/tasks/:id returns one task and handles missing or invalid IDs", async () => {
    const found = await request(`/api/tasks/${taskId}`);
    assert.equal(found.status, 200);
    assert.equal(found.body.data._id, taskId);
    assert.deepEqual(lastTaskFilter, { _id: taskId, owner: userId });

    Task.findOne = async () => null;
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
    assert.equal(lastTaskFilter.owner, userId);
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
    assert.deepEqual(lastTaskFilter, { _id: taskId, owner: userId });

    const empty = await request(`/api/tasks/${taskId}`, "PUT", {});
    assert.equal(empty.status, 400);
});

test("DELETE /api/tasks/:id deletes a task and returns a consistent not-found error", async () => {
    const deleted = await request(`/api/tasks/${taskId}`, "DELETE");
    assert.equal(deleted.status, 200);
    assert.equal(deleted.body.data._id, taskId);

    Task.findOneAndDelete = async () => null;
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

    Task.find = () => ({
        sort() { return this; },
        skip() { return this; },
        limit: async () => { throw new Error("database details"); }
    });
    const failed = await request("/api/tasks");
    assert.equal(failed.status, 500);
    assert.equal(failed.body.error.message, "An unexpected error occurred.");

    const unknown = await request("/api/unknown");
    assert.equal(unknown.status, 404);
    assert.equal(unknown.body.error.message, "Route not found.");
});

test("registration validates credentials, hashes passwords, and starts an HttpOnly session", async () => {
    const invalid = await request("/api/auth/register", "POST", {
        email: "invalid",
        password
    });
    assert.equal(invalid.status, 400);

    let created;
    const priorSessionCookie = cookieHeader;
    User.create = async (input) => {
        created = input;
        return { ...input, _id: userId, id: userId };
    };
    const registered = await request("/api/auth/register", "POST", {
        email: " Person@Example.com ",
        password
    });
    assert.equal(registered.status, 201);
    assert.equal(created.email, "person@example.com");
    assert.notEqual(created.passwordHash, password);
    assert.equal(await bcrypt.compare(password, created.passwordHash), true);
    assert.equal("passwordHash" in registered.body.data.user, false);
    assert.match(registered.headers.get("set-cookie"), /HttpOnly/i);
    assert.match(registered.headers.get("set-cookie"), /SameSite=Lax/i);
    assert.notEqual(cookieHeader, priorSessionCookie);

    const current = await request("/api/auth/me");
    assert.equal(current.status, 200);
    assert.equal(current.body.data.user.email, "person@example.com");

    const loggedOut = await request("/api/auth/logout", "POST");
    assert.equal(loggedOut.status, 200);
    const afterLogout = await request("/api/auth/me");
    assert.equal(afterLogout.status, 401);
});

test("login rejects invalid credentials and returns only public user data", async () => {
    mockUser = null;
    const invalid = await request("/api/auth/login", "POST", { email: "person@example.com", password });
    assert.equal(invalid.status, 401);

    const priorSessionCookie = cookieHeader;
    mockUser = { ...mockUser, _id: userId, id: userId, email: "person@example.com", passwordHash };
    const loggedIn = await request("/api/auth/login", "POST", {
        email: "PERSON@example.com",
        password
    });
    assert.equal(loggedIn.status, 200);
    assert.equal(loggedIn.body.data.user.email, "person@example.com");
    assert.equal("passwordHash" in loggedIn.body.data.user, false);
    assert.notEqual(cookieHeader, priorSessionCookie);
});

test("registration rejects duplicate accounts without returning database details", async () => {
    User.create = async () => {
        const error = new Error("duplicate key");
        error.code = 11000;
        throw error;
    };
    const response = await request("/api/auth/register", "POST", {
        email: "person@example.com",
        password
    });
    assert.equal(response.status, 409);
    assert.equal(response.body.error.message, "An account with this email already exists.");
});

test("task APIs require a session and cookie mutations require a trusted origin and CSRF token", async () => {
    const anonymous = await fetch(`${baseUrl}/api/tasks`, { headers: { Origin: origin } });
    assert.equal(anonymous.status, 401);

    const missingCsrf = await fetch(`${baseUrl}/api/tasks`, {
        method: "POST",
        headers: {
            Origin: origin,
            Cookie: cookieHeader,
            "Content-Type": "application/json"
        },
        body: JSON.stringify({ title: "Blocked request" })
    });
    assert.equal(missingCsrf.status, 403);

    const untrustedOrigin = await fetch(`${baseUrl}/api/tasks`, {
        method: "POST",
        headers: {
            Origin: "https://untrusted.example",
            Cookie: cookieHeader,
            "Content-Type": "application/json",
            "X-CSRF-Token": "invalid"
        },
        body: JSON.stringify({ title: "Blocked request" })
    });
    assert.equal(untrustedOrigin.status, 403);
});

test("task list pagination rejects invalid bounds and returns bounded metadata", async () => {
    const page = await request("/api/tasks?page=2&limit=25");
    assert.equal(page.status, 200);
    assert.deepEqual(page.body.pagination, { page: 2, limit: 25, total: 1, pages: 1 });

    for (const query of ["?page=0", "?limit=101", "?page=1.5", "?unknown=true", "?status=Started", "?priority=Urgent", `?search=${"x".repeat(121)}`]) {
        const invalid = await request(`/api/tasks${query}`);
        assert.equal(invalid.status, 400, query);
    }
});

test("task search and filters are applied to the owner-scoped query before pagination", async () => {
    const response = await request("/api/tasks?page=2&limit=25&search=release&status=In%20Progress&priority=High");
    assert.equal(response.status, 200);
    assert.deepEqual(lastTaskFilter, {
        owner: userId,
        status: "In Progress",
        priority: "High",
        $or: [
            { title: /release/i },
            { description: /release/i }
        ]
    });

    await request("/api/tasks?search=%5Ba%2Bb%5D");
    assert.deepEqual(lastTaskFilter.$or, [
        { title: /\[a\+b\]/i },
        { description: /\[a\+b\]/i }
    ]);
});

test("GET /api/tasks/stats returns owner-scoped full-collection metrics using the caller's calendar day", async () => {
    let pipeline;
    Task.aggregate = async (value) => {
        pipeline = value;
        return [{
            _id: null,
            total: 130,
            completed: 40,
            inProgress: 30,
            pending: 60,
            highPriority: 20,
            mediumPriority: 70,
            lowPriority: 40,
            overdue: 12
        }];
    };
    const response = await request("/api/tasks/stats?today=2026-12-24&timezone=America%2FLos_Angeles");
    assert.equal(response.status, 200);
    assert.deepEqual(response.body.data, {
        total: 130,
        completed: 40,
        inProgress: 30,
        pending: 60,
        highPriority: 20,
        mediumPriority: 70,
        lowPriority: 40,
        overdue: 12
    });
    assert.ok(pipeline[0].$match.owner instanceof mongoose.Types.ObjectId);
    assert.equal(pipeline[0].$match.owner.toString(), userId);
    assert.equal(pipeline[1].$group.overdue.$sum.$cond[0].$and[2].$lt[0].$dateToString.timezone, "America/Los_Angeles");
    assert.equal(pipeline[1].$group.overdue.$sum.$cond[0].$and[2].$lt[1], "2026-12-24");

    for (const query of ["?today=2026-02-30&timezone=UTC", "?today=2026-12-24&timezone=Nope/Zone", "?today=2026-12-24&timezone=UTC&other=1"]) {
        const invalid = await request(`/api/tasks/stats${query}`);
        assert.equal(invalid.status, 400, query);
    }
});

test("strict task validation rejects impossible dates, oversized fields, and non-hex ObjectIds", async () => {
    const impossibleDate = await request("/api/tasks", "POST", {
        title: "A task",
        dueDate: "2026-02-30"
    });
    assert.equal(impossibleDate.status, 400);

    const oversizedTitle = await request("/api/tasks", "POST", {
        title: "x".repeat(141)
    });
    assert.equal(oversizedTitle.status, 400);

    const invalidObjectId = await request("/api/tasks/123");
    assert.equal(invalidObjectId.status, 400);
});

test("oversized JSON is rejected before task creation", async () => {
    const response = await request("/api/tasks", "POST", {
        title: "Bounded request",
        description: "x".repeat(40000)
    });
    assert.equal(response.status, 413);
});

test("authentication routes apply a bounded per-address attempt limit", async () => {
    mockUser = null;
    let response;
    for (let attempt = 0; attempt < 11; attempt += 1) {
        response = await request("/api/auth/login", "POST", {
            email: "person@example.com",
            password
        });
    }
    assert.equal(response.status, 429);
    assert.ok(Number(response.headers.get("retry-after")) > 0);
});

test("a stale user session is destroyed and its browser cookie is cleared", async () => {
    User.findById = async () => null;
    const response = await request("/api/auth/me");
    assert.equal(response.status, 401);
    assert.match(response.headers.get("set-cookie"), /taskflow\.sid=;/);
    assert.match(response.headers.get("set-cookie"), /Expires=/i);
});