import client from "prom-client";

export const registry = new client.Registry();
client.collectDefaultMetrics({ register: registry });

export const counter = (name, help, labelNames = []) =>
  new client.Counter({ name, help, labelNames, registers: [registry] });

export const gauge = (name, help, labelNames = []) =>
  new client.Gauge({ name, help, labelNames, registers: [registry] });

export const histogram = (name, help, labelNames, buckets) =>
  new client.Histogram({ name, help, labelNames, buckets, registers: [registry] });
