const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const express = require("express");
const { after, before, describe, test } = require("node:test");
const { createClient } = require("redis");
const { createAuthRateLimiters } = require("../middleware/authRateLimit");

const redisUrl = process.env.REDIS_TEST_URL;
const namespace = `taskflow:test:${crypto.randomBytes(12).toString("hex")}`;
let redisClient;

const createTestApp = (limiters) => {
    const app = express();
    app.set("trust proxy", "loopback");
    app.use(express.json());
    app.post("/login", limiters.loginIp, limiters.loginAccount, (req, res) => res.status(200).json({ ok: true }));
    app.post("/register", limiters.registerIp, limiters.registerAccount, (req, res) => res.status(201).json({ ok: true }));
    app.use((error, req, res, next) => {
        res.status(error.statusCode || 500).json({ error: error.message });
    });
    return app;
};

const startApp = async (app) => {
    const server = await new Promise((resolve) => {
        const instance = app.listen(0, () => resolve(instance));
    });
    return {
        server,
        url: `http://127.0.0.1:${server.address().port}`
    };
};

const post = (url, path, body, forwardedFor) => fetch(`${url}${path}`, {
    method: "POST",
    headers: {
        "Content-Type": "application/json",
        ...(forwardedFor ? { "X-Forwarded-For": forwardedFor } : {})
    },
    body: JSON.stringify(body)
});

const closeServer = (server) => new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
});

const makeRedisLimiters = (overrides = {}) => createAuthRateLimiters({
    redisClient,
    keySecret: "test-only-account-key-secret-with-at-least-32-bytes",
    keyPrefix: namespace,
    ...overrides
});

const deleteTestKeys = async () => {
    let cursor = "0";
    do {
        const result = await redisClient.scan(cursor, { MATCH: `${namespace}:*`, COUNT: 100 });
        cursor = String(result.cursor);
        if (result.keys.length) await redisClient.del(result.keys);
    } while (cursor !== "0");
};

describe("Redis-backed authentication rate limiting", { skip: !redisUrl && "REDIS_TEST_URL is not configured; real Redis integration was not run." }, () => {
    before(async () => {
        redisClient = createClient({ url: redisUrl });
        redisClient.on("error", () => {});
        await redisClient.connect();
    });

    after(async () => {
        if (redisClient?.isOpen) {
            await deleteTestKeys();
            await redisClient.quit();
        }
    });

    test("atomic concurrent requests share IP and account budgets across app instances", async () => {
        const firstApp = await startApp(createTestApp(makeRedisLimiters()));
        const secondApp = await startApp(createTestApp(makeRedisLimiters()));
        try {
            const responses = await Promise.all(Array.from({ length: 12 }, (_, index) =>
                post(index % 2 ? firstApp.url : secondApp.url, "/login", {
                    email: "shared@example.com",
                    password: "not-used"
                })));
            assert.equal(responses.filter((response) => response.status === 200).length, 10);
            const limited = responses.filter((response) => response.status === 429);
            assert.equal(limited.length, 2);
            assert.ok(Number(limited[0].headers.get("retry-after")) > 0);
        } finally {
            await closeServer(firstApp.server);
            await closeServer(secondApp.server);
        }
    });

    test("normalized account keys are hashed and expire with their configured window", async () => {
        const normalizedPrefix = `${namespace}:normalized`;
        const limiters = makeRedisLimiters({
            keyPrefix: normalizedPrefix,
            windowOverrides: { loginIp: 500, loginAccount: 500 }
        });
        const app = await startApp(createTestApp(limiters));
        try {
            let lastResponse;
            for (let attempt = 0; attempt < 11; attempt += 1) {
                lastResponse = await post(app.url, "/login", {
                    email: attempt % 2 ? " Account@example.com " : "account@example.com",
                    password: "not-used"
                }, `198.51.100.${attempt + 1}`);
            }
            assert.equal(lastResponse.status, 429);
            let cursor = "0";
            const keys = [];
            do {
                const result = await redisClient.scan(cursor, { MATCH: `${normalizedPrefix}:login:account:*`, COUNT: 100 });
                cursor = String(result.cursor);
                keys.push(...result.keys);
            } while (cursor !== "0");
            assert.equal(keys.length, 1);
            assert.equal(keys.some((key) => key.includes("account@example.com")), false);
            assert.match(keys[0], new RegExp(`${normalizedPrefix}:login:account:[a-f0-9]{64}$`));

            await new Promise((resolve) => setTimeout(resolve, 550));
            const afterExpiry = await post(app.url, "/login", {
                email: "ACCOUNT@example.com",
                password: "not-used"
            }, "198.51.100.250");
            assert.equal(afterExpiry.status, 200);
        } finally {
            await closeServer(app.server);
        }
    });

    test("registration has its own lower per-account budget", async () => {
        const app = await startApp(createTestApp(makeRedisLimiters()));
        try {
            let response;
            for (let attempt = 0; attempt < 4; attempt += 1) {
                response = await post(app.url, "/register", {
                    email: "signup@example.com",
                    password: "not-used"
                }, `203.0.113.${attempt + 1}`);
            }
            assert.equal(response.status, 429);
            assert.ok(Number(response.headers.get("retry-after")) > 0);
        } finally {
            await closeServer(app.server);
        }
    });
});

test("Redis store failures fail closed with a generic 503 before authentication", async () => {
    const unavailableClient = { sendCommand: async () => { throw new Error("sensitive store details"); } };
    const app = await startApp(createTestApp(createAuthRateLimiters({
        redisClient: unavailableClient,
        keySecret: "test-only-account-key-secret-with-at-least-32-bytes",
        keyPrefix: `${namespace}:unavailable`
    })));
    try {
        const response = await post(app.url, "/login", {
            email: "person@example.com",
            password: "not-used"
        });
        assert.equal(response.status, 503);
        assert.deepEqual(await response.json(), {
            error: "Authentication protection is temporarily unavailable."
        });
    } finally {
        await closeServer(app.server);
    }
});

test("the IP budget is shared across login and registration routes", async () => {
    const limiters = createAuthRateLimiters({
        memoryStore: true,
        keySecret: "test-only-account-key-secret-with-at-least-32-bytes",
        windowOverrides: { ip: 60_000 }
    });
    const app = await startApp(createTestApp(limiters));
    try {
        const responses = [];
        for (let attempt = 0; attempt < 11; attempt += 1) {
            const path = attempt % 2 === 0 ? "/login" : "/register";
            responses.push(await post(app.url, path, {
                email: `account-${attempt}@example.com`,
                password: "not-used"
            }));
        }
        assert.deepEqual(responses.slice(0, 10).map((response) => response.status), [
            200, 201, 200, 201, 200, 201, 200, 201, 200, 201
        ]);
        assert.equal(responses[10].status, 429);
        assert.ok(Number(responses[10].headers.get("retry-after")) > 0);
    } finally {
        await closeServer(app.server);
    }
});
