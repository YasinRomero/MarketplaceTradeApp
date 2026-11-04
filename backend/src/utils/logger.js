import pino from "pino";
import { env } from "../config/env.js";

// stdout JSON logs: timestamps, request IDs, actions, status and safe context.
// Never log passwords, JWTs, Authorization headers or message contents.
export const logger = pino({ level: env.NODE_ENV === "test" ? "warn" : "info", base: { service: "intido-api", pid: process.pid }, timestamp: pino.stdTimeFunctions.isoTime });
