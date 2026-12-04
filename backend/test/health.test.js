import test from "node:test";
import assert from "node:assert/strict";
import { app } from "../src/app.js";
import { env } from "../src/config/env.js";

test("health reports an unavailable database without pretending to be healthy", async () => {
  const server = app.listen(0);
  try {
    const address = server.address();
    const response = await fetch(`http://127.0.0.1:${address.port}/api/health`, { headers: { Origin: env.allowedOrigins[0] } });
    assert.equal(response.status, 503);
    assert.equal(response.headers.get("access-control-allow-origin"), env.allowedOrigins[0]);
    assert.deepEqual(await response.json(), { data: { status: "degraded", database: "unavailable" }, error: null });
  } finally {
    server.close();
  }
});

test("unrecognized API routes do not reveal server internals", async () => {
  const server = app.listen(0);
  try {
    const address = server.address();
    const response = await fetch(`http://127.0.0.1:${address.port}/api/v1/unknown-route`);
    assert.equal(response.status, 404);
    assert.deepEqual(await response.json(), { data: null, error: { code: "NOT_FOUND", message: "Route not found" } });
  } finally {
    server.close();
  }
});
