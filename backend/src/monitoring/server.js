import { createServer } from "node:http";
import { registry } from "./registry.js";

export const createMetricsServer = (checkDatabase) =>
  createServer(async (req, res) => {
    if (req.method !== "GET" || req.url !== "/metrics") {
      res.writeHead(404).end();
      return;
    }

    try {
      await checkDatabase();
      const body = await registry.metrics();
      res.writeHead(200, {
        "Content-Type": registry.contentType,
        "Cache-Control": "no-store"
      }).end(body);
    } catch {
      res.writeHead(500, { "Content-Type": "text/plain" }).end("Metrics unavailable");
    }
  });
