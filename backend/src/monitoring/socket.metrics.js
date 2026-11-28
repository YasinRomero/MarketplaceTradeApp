import { counter, gauge } from "./registry.js";

const connections = gauge("intido_socket_connections", "Active authenticated Socket.IO connections");
const rejected = counter("intido_socket_auth_rejections_total", "Rejected Socket.IO authentications");
const events = counter("intido_socket_events_total", "Processed chat events", ["event", "outcome"]);

for (const event of ["join", "send"]) {
  for (const outcome of ["success", "error"]) events.labels(event, outcome).inc(0);
}

export const socketMetrics = {
  connected(socket) {
    connections.inc();
    socket.once("disconnect", () => connections.dec());
  },
  rejected() {
    rejected.inc();
  },
  event(event, ok) {
    events.inc({ event, outcome: ok ? "success" : "error" });
  }
};
