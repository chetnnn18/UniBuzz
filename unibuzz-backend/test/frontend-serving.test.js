import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = process.env.JWT_SECRET || "test-only-jwt-secret-at-least-32-chars-long";

const frontendDistDir = await mkdtemp(path.join(tmpdir(), "unibuzz-frontend-"));
await writeFile(path.join(frontendDistDir, "index.html"), "<main>frontend entry</main>");
process.env.FRONTEND_DIST_DIR = frontendDistDir;

const { default: app } = await import("../src/app.js");

async function withServer(fn) {
  const server = createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  try {
    await fn(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test("serves frontend routes while leaving unknown API routes as JSON 404s", async () => {
  try {
    await withServer(async (baseUrl) => {
      const frontend = await fetch(`${baseUrl}/profile/settings`);
      assert.equal(frontend.status, 200);
      assert.match(await frontend.text(), /frontend entry/);

      const apiNotFound = await fetch(`${baseUrl}/api/does-not-exist`);
      assert.equal(apiNotFound.status, 404);
      assert.equal(apiNotFound.headers.get("content-type")?.includes("application/json"), true);
    });
  } finally {
    delete process.env.FRONTEND_DIST_DIR;
    await rm(frontendDistDir, { recursive: true, force: true });
  }
});
