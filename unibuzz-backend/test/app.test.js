import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import jwt from "jsonwebtoken";

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = process.env.JWT_SECRET || "test-only-jwt-secret-at-least-32-chars-long";

const { default: app } = await import("../src/app.js");
const { isSafeAssetUrl } = await import("../src/utils/validators.js");
const { createRateLimiter } = await import("../src/middleware/rateLimiter.js");
const { getAllowedOrigins } = await import("../src/config/origins.js");

async function withServer(fn) {
  const server = createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  try {
    await fn(baseUrl);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test("isSafeAssetUrl permits safe http(s) and single-slash paths while rejecting script URIs", () => {
  assert.equal(isSafeAssetUrl(""), true);
  assert.equal(isSafeAssetUrl("/images/lpu-campus.jpg"), true);
  assert.equal(isSafeAssetUrl("https://example.com/avatar.png"), true);
  assert.equal(isSafeAssetUrl("http://localhost:5173/avatar.png"), true);
  for (const unsafe of ["javascript:alert(1)", "data:text/html,<script>alert(1)</script>", "//evil.example/x.png", "ftp://example.com/a"]) {
    assert.equal(isSafeAssetUrl(unsafe), false, `expected ${unsafe} to be rejected`);
  }
});

test("health check, security headers, 404, and request validation work without exposing internals", async () => {
  await withServer(async (baseUrl) => {
    const health = await fetch(`${baseUrl}/api/health`);
    assert.equal(health.status, 200);
    assert.equal(health.headers.get("x-powered-by"), null);
    assert.equal(health.headers.get("x-content-type-options"), "nosniff");
    assert.equal(health.headers.get("x-frame-options"), "DENY");
    assert.equal(health.headers.get("referrer-policy"), "strict-origin-when-cross-origin");
    const healthJson = await health.json();
    assert.equal(healthJson.success, true);
    assert.equal(healthJson.service, "unibuzz-backend");
    assert.equal(healthJson.status, "ok");
    assert.equal(healthJson.database, "disconnected");

    const notFound = await fetch(`${baseUrl}/api/does-not-exist`);
    assert.equal(notFound.status, 404);
    const notFoundJson = await notFound.json();
    assert.equal(notFoundJson.success, false);

    const badJson = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{bad",
    });
    assert.equal(badJson.status, 400);

    const arrayBody = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "[]",
    });
    assert.equal(arrayBody.status, 400);

    const repeatedQuery = await fetch(`${baseUrl}/api/health?a=1&a=2`);
    assert.equal(repeatedQuery.status, 400);

    const unapprovedCors = await fetch(`${baseUrl}/api/health`, {
      headers: { origin: "https://unapproved.example" },
    });
    assert.equal(unapprovedCors.status, 403);
  });
});

test("protected routes reject missing, invalid, and expired JWTs", async () => {
  await withServer(async (baseUrl) => {
    for (const path of ["/api/auth/me", "/api/communities/mine", "/api/chat/conversations"]) {
      const noAuth = await fetch(`${baseUrl}${path}`);
      assert.equal(noAuth.status, 401);
    }

    const badToken = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { authorization: "Bearer invalid.jwt.token" },
    });
    assert.equal(badToken.status, 401);

    const expiredToken = jwt.sign({ id: "507f1f77bcf86cd799439011", ver: 0 }, process.env.JWT_SECRET, { expiresIn: -10 });
    const expiredRes = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { authorization: `Bearer ${expiredToken}` },
    });
    assert.equal(expiredRes.status, 401);
  });
});

test("production CORS config allows Vercel frontend origin and normalizes trailing slashes", () => {
  const prev = process.env.NODE_ENV;
  const prevClientUrl = process.env.CLIENT_URL;
  process.env.NODE_ENV = "production";
  process.env.CLIENT_URL = "https://unibuzz-frontend.onrender.com/";
  try {
    const origins = getAllowedOrigins();
    assert.ok(origins.includes("https://unibuzzlpu.vercel.app"));
    assert.ok(origins.includes("https://unibuzz-frontend.onrender.com"));
  } finally {
    process.env.NODE_ENV = prev;
    if (prevClientUrl === undefined) delete process.env.CLIENT_URL;
    else process.env.CLIENT_URL = prevClientUrl;
  }
});

test("rate limiter blocks excessive requests when active", () => {
  const prev = process.env.NODE_ENV;
  process.env.NODE_ENV = "production";
  try {
    const limiter = createRateLimiter({ windowMs: 60000, max: 2, message: "Slow down" });
    const makeRes = () => {
      const headers = {};
      return {
        statusCode: 200,
        body: null,
        setHeader(k, v) { headers[k] = v; },
        getHeader(k) { return headers[k]; },
        status(code) { this.statusCode = code; return this; },
        json(payload) { this.body = payload; return this; },
      };
    };
    let nextCount = 0;
    const req = { ip: "203.0.113.10" };
    limiter(req, makeRes(), () => { nextCount += 1; });
    limiter(req, makeRes(), () => { nextCount += 1; });
    const thirdRes = makeRes();
    limiter(req, thirdRes, () => { nextCount += 1; });
    assert.equal(nextCount, 2);
    assert.equal(thirdRes.statusCode, 429);
    assert.equal(thirdRes.body.message, "Slow down");
    assert.ok(Number(thirdRes.getHeader("Retry-After")) >= 1);
  } finally {
    process.env.NODE_ENV = prev;
  }
});
