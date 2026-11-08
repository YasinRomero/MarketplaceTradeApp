import pino from "pino";
import { env } from "../config/env.js";

// Logs estructurados de INTIDO; no registrar tokens, contraseñas ni mensajes privados.
const prettyLogs = env.LOG_FORMAT === "pretty" || (!env.LOG_FORMAT && env.NODE_ENV === "development");

export const logger = pino({
  level: env.NODE_ENV === "test" ? "warn" : "info",
  base: { service: "intido-api", pid: process.pid },
  timestamp: pino.stdTimeFunctions.isoTime,
  ...(prettyLogs
    ? {
        transport: {
          target: "pino-pretty",
          options: {
            colorize: true,
            translateTime: "SYS:HH:MM:ss.l",
            ignore: "pid,hostname"
          }
        }
      }
    : {})
});
