import { once } from "node:events";
import { createConnection } from "node:net";

const host = "127.0.0.1";
const apiPort = Number(process.env.PORT ?? 3001);
const metricsPort = Number(process.env.METRICS_PORT ?? 9464);

const checkApi = async () => {
  const socket = createConnection({ host, port: apiPort });
  try {
    await once(socket, "connect", { signal: AbortSignal.timeout(2000) });
  } finally {
    socket.destroy();
  }
};

const checkMetrics = async () => {
  const response = await fetch(`http://${host}:${metricsPort}/metrics`, {
    signal: AbortSignal.timeout(4000)
  });
  if (!response.ok) throw new Error("Metrics unavailable");
  const body = await response.text();
  if (!/^intido_database_up 1\s*$/m.test(body)) {
    throw new Error("Database unavailable");
  }
};

try {
  await Promise.all([checkApi(), checkMetrics()]);
} catch (error) {
  process.stderr.write(`${error.message}\n`);
  process.exitCode = 1;
}
