import { randomUUID } from "node:crypto";
import { logger } from "../utils/logger.js";

export const auditRequests = (req, res, next) => {
  const started = performance.now();
  const requestId = randomUUID();
  req.requestId = requestId;
  res.setHeader("X-Request-ID", requestId);
  res.on("finish", () => logger.info({ event: "http.request", requestId, method: req.method, route: req.route?.path ?? req.path, status: res.statusCode, durationMs: Math.round(performance.now() - started), userId: req.auth?.userId ?? null }, "HTTP request completed"));
  next();
};
