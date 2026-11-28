import { counter, gauge, histogram } from "./registry.js";
import { createProbe } from "./probe.js";

const queries = counter("intido_db_queries_total", "Completed Prisma queries");
const errors = counter("intido_db_errors_total", "Prisma error events");
const duration = histogram(
  "intido_db_query_duration_seconds",
  "Prisma query duration in seconds",
  [],
  [0.001, 0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5]
);
const available = gauge("intido_database_up", "Database connectivity: 1 reachable, 0 unavailable");

export const instrumentDatabase = (prisma) => {
  prisma.$on("query", event => {
    queries.inc();
    duration.observe(event.duration / 1000);
  });
  prisma.$on("error", () => errors.inc());

  const probe = createProbe(() => prisma.$queryRaw`SELECT 1`);
  const check = async () => {
    const ok = await probe();
    available.set(Number(ok));
    return ok;
  };

  return check;
};
