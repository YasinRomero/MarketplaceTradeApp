import { PrismaClient } from "@prisma/client";
import { logger } from "../utils/logger.js";
import { instrumentDatabase } from "../monitoring/database.metrics.js";

export const prisma = new PrismaClient({ log: [{ emit: "event", level: "query" }, { emit: "event", level: "error" }] });
prisma.$on("query", e => logger.info({ event: "db.query", durationMs: e.duration, operation: e.query.split(/\s+/).slice(0, 2).join(" ") }, "PostgreSQL query executed"));
prisma.$on("error", e => logger.error({ event: "db.error", message: e.message }, "PostgreSQL error"));

export const checkDatabase = instrumentDatabase(prisma);
