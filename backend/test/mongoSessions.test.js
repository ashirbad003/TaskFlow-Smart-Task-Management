process.env.NODE_ENV = "test";
process.env.SESSION_SECRET = "test-only-session-secret-with-more-than-32-bytes";

const assert = require("node:assert/strict");
const { test } = require("node:test");
const { MongoStore } = require("connect-mongo");
const { MongoMemoryServer } = require("mongodb-memory-server");
const mongoose = require("mongoose");
const Task = require("../models/Task");
const authRoutes = require("../routes/authRoutes");
const { createApp } = require("../server");

const origin = "http://localhost:5173";

const createSessionStore = (mongoUrl) => MongoStore.create({
    mongoUrl,
    collectionName: "sessions",
    ttl: 60 * 60
});

const listen = (app) => new Promise((resolve) => {
    const server = app.listen(0, () => resolve({
        server,
        url: `http://127.0.0.1:${server.address().port}`
    }));
});

const closeServer = (server) => new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
});

const cookieFrom = (response) => {
    const cookie = response.headers.get("set-cookie");
    assert.ok(cookie, "Expected the server to issue a session cookie.");
    return cookie.split(";")[0];
};

test("MongoDB sessions survive app and session-store recreation without Atlas access", { timeout: 180_000 }, async () => {
    let mongo;
    let firstStore;
    let secondStore;
    let firstServer;
    let secondServer;

    try {
        mongo = await MongoMemoryServer.create();
        const mongoUrl = `${mongo.getUri()}taskflow_session_test`;
        await mongoose.connect(mongoUrl);

        firstStore = createSessionStore(mongoUrl);
        const firstApp = createApp({ sessionStore: firstStore, authLimiters: authRoutes.defaultLimiters });
        const first = await listen(firstApp);
        firstServer = first.server;

        const csrfResponse = await fetch(`${first.url}/api/auth/csrf`, {
            headers: { Origin: origin }
        });
        assert.equal(csrfResponse.status, 200);
        const csrfCookie = cookieFrom(csrfResponse);
        const csrfToken = (await csrfResponse.json()).data.token;

        const registration = await fetch(`${first.url}/api/auth/register`, {
            method: "POST",
            headers: {
                Origin: origin,
                Cookie: csrfCookie,
                "Content-Type": "application/json",
                "X-CSRF-Token": csrfToken
            },
            body: JSON.stringify({
                email: "mongo-session@example.com",
                password: "a-test-password-longer-than-12"
            })
        });
        assert.equal(registration.status, 201);
        const registeredUser = (await registration.json()).data.user;
        const authenticatedCookie = cookieFrom(registration);
        const persistedSession = await mongoose.connection.db.collection("sessions").findOne({});
        assert.ok(persistedSession);
        const owner = new mongoose.Types.ObjectId(registeredUser.id);
        const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
        await Task.create([
            { owner, title: "Completed task", status: "Completed", priority: "High", dueDate: `${yesterday}T12:00:00.000Z` },
            { owner, title: "In progress task", status: "In Progress", priority: "Medium", dueDate: `${yesterday}T12:00:00.000Z` },
            { owner, title: "Pending task", status: "Pending", priority: "Low", dueDate: `${yesterday}T12:00:00.000Z` },
            { owner: new mongoose.Types.ObjectId(), title: "Other user's task", status: "Completed", priority: "High" }
        ]);

        await closeServer(firstServer);
        firstServer = null;
        await firstStore.close();
        firstStore = null;

        secondStore = createSessionStore(mongoUrl);
        const secondApp = createApp({ sessionStore: secondStore, authLimiters: authRoutes.defaultLimiters });
        const second = await listen(secondApp);
        secondServer = second.server;
        const currentUser = await fetch(`${second.url}/api/auth/me`, {
            headers: { Cookie: authenticatedCookie }
        });
        assert.equal(currentUser.status, 200);
        assert.deepEqual((await currentUser.json()).data.user, registeredUser);

        const taskPage = await fetch(`${second.url}/api/tasks?page=1&limit=2`, {
            headers: { Cookie: authenticatedCookie }
        });
        assert.equal(taskPage.status, 200);
        const pageData = await taskPage.json();
        assert.equal(pageData.data.length, 2);
        assert.deepEqual(pageData.pagination, { page: 1, limit: 2, total: 3, pages: 2 });

        const today = new Date().toISOString().slice(0, 10);
        const statsResponse = await fetch(`${second.url}/api/tasks/stats?today=${today}&timezone=UTC`, {
            headers: { Cookie: authenticatedCookie }
        });
        assert.equal(statsResponse.status, 200);
        assert.deepEqual((await statsResponse.json()).data, {
            total: 3,
            completed: 1,
            inProgress: 1,
            pending: 1,
            highPriority: 1,
            mediumPriority: 1,
            lowPriority: 1,
            overdue: 2
        });
    } finally {
        if (firstServer) await closeServer(firstServer);
        if (secondServer) await closeServer(secondServer);
        if (firstStore) await firstStore.close();
        if (secondStore) await secondStore.close();
        await mongoose.disconnect();
        if (mongo) await mongo.stop();
    }
});
