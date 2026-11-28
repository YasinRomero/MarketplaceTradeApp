import { counter, gauge, histogram } from "./registry.js";

const labels = ["method", "route", "status_code"];
const methods = new Set(["GET", "POST", "PUT", "PATCH", "DELETE", "HEAD", "OPTIONS"]);

const requests = counter("intido_http_requests_total", "Completed HTTP requests", labels);
const duration = histogram(
  "intido_http_request_duration_seconds",
  "HTTP request duration in seconds",
  labels,
  [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10]
);
const inFlight = gauge("intido_http_requests_in_flight", "HTTP requests in progress");
const aborted = counter("intido_http_requests_aborted_total", "HTTP requests closed before completion");

export const observeHttp = (req, res, next) => {
  if (req.path === "/api/ready" || req.path === "/api/live") return next();

  const started = process.hrtime.bigint();
  inFlight.inc();

  res.once("finish", () => {
    const method = methods.has(req.method) ? req.method : "OTHER";
    const route = typeof req.route?.path === "string" ? "/api" + req.route.path : "unmatched";
    const values = { method, route, status_code: String(res.statusCode) };
    requests.inc(values);
    duration.observe(values, Number(process.hrtime.bigint() - started) / 1e9);
  });

  res.once("close", () => {
    inFlight.dec();
    if (!res.writableFinished) aborted.inc();
  });

  next();
};
