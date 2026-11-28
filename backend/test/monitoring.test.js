import assert from "node:assert/strict";
import { once } from "node:events";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import express from "express";
import { createProbe } from "../src/monitoring/probe.js";
import { observeHttp } from "../src/monitoring/http.metrics.js";
import { createMetricsServer } from "../src/monitoring/server.js";
import { instrumentDatabase } from "../src/monitoring/database.metrics.js";

const exec = promisify(execFile);

test("database probe shares a pending check and recovers after a timeout", async () => {
  let finish;
  let calls = 0;
  const probe = createProbe(() => {
    calls++;
    return calls === 1 ? new Promise(resolve => { finish = resolve; }) : Promise.resolve();
  }, { timeoutMs: 20 });

  assert.deepEqual(await Promise.all([probe(), probe()]), [false, false]);
  assert.equal(calls, 1);
  finish();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(await probe(), true);
  assert.equal(calls, 2);
});

test("database probe converts errors to unavailable", async () => {
  const probe = createProbe(() => Promise.reject(new Error("offline")));
  assert.equal(await probe(), false);
});

test("HTTP metrics use route templates and private exposition", async t => {
  const app = express();
  app.use(observeHttp);
  const router = express.Router();
  router.get("/items/:id", (_req, res) => res.sendStatus(200));
  app.use("/api", router);
  const api = app.listen(0, "127.0.0.1");
  let databaseAvailable = true;
  const checkDatabase = instrumentDatabase({
    $on() {},
    async $queryRaw() {
      if (!databaseAvailable) throw new Error("offline");
      return [{ value: 1 }];
    }
  });
  const metrics = createMetricsServer(checkDatabase).listen(0, "127.0.0.1");
  t.after(() => Promise.all([api, metrics].map(server =>
    new Promise(resolve => server.close(resolve))
  )));
  await Promise.all([once(api, "listening"), once(metrics, "listening")]);

  const apiUrl = "http://127.0.0.1:" + api.address().port;
  const metricsUrl = "http://127.0.0.1:" + metrics.address().port;
  for (const path of ["/api/items/private-123", "/api/items/private-456", "/unknown-secret"]) {
    await (await fetch(apiUrl + path)).text();
  }

  const response = await fetch(metricsUrl + "/metrics");
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type"), /text\/plain/);
  const body = await response.text();
  assert.match(body, /intido_http_requests_total\{method="GET",route="\/api\/items\/:id",status_code="200"\} 2/);
  assert.match(body, /route="unmatched",status_code="404"/);
  assert.doesNotMatch(body, /private-123|private-456|unknown-secret/);
  assert.match(body, /^intido_database_up 1$/m);
  assert.equal((await fetch(apiUrl + "/metrics")).status, 404);
  for (const path of ["/api/health", "/api/live", "/api/ready"]) {
    assert.equal((await fetch(apiUrl + path)).status, 404);
  }
  assert.equal((await fetch(metricsUrl + "/other")).status, 404);

  const script = fileURLToPath(new URL("../src/monitoring/healthcheck.js", import.meta.url));
  const env = { ...process.env, PORT: String(api.address().port), METRICS_PORT: String(metrics.address().port) };
  await exec(process.execPath, [script], { env, timeout: 6000 });

  databaseAvailable = false;
  const unavailable = await fetch(metricsUrl + "/metrics");
  assert.equal(unavailable.status, 200);
  assert.match(await unavailable.text(), /^intido_database_up 0$/m);
  await assert.rejects(exec(process.execPath, [script], { env, timeout: 6000 }), { code: 1 });
  databaseAvailable = true;
  await exec(process.execPath, [script], { env, timeout: 6000 });
});
