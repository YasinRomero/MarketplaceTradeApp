import { checkDatabase } from "../config/prisma.js";

export const liveness = (_req, res) => res.status(200).json({ status: "ok" });

export const readiness = async (_req, res) => {
  const ready = await checkDatabase();
  res.status(ready ? 200 : 503).json({ status: ready ? "ready" : "unavailable" });
};
