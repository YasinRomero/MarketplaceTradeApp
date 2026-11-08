import cors from "cors";
import express from "express";
import helmet from "helmet";
import { auditRequests } from "./middlewares/audit.middleware.js";
import { corsOrigins } from "./config/env.js";
import { errorHandler, notFound } from "./middlewares/error.middleware.js";
import { apiRouter } from "./routes/index.js";

export const app = express();

app.disable("x-powered-by");
app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || corsOrigins.includes(origin)) return callback(null, true);
      callback(new Error("Origen no permitido por CORS."));
    },
    credentials: true,
    // HTTP: Permitir la correlación del frontend con los logs de Pino.
    exposedHeaders: ["X-Request-ID"]
  })
);
app.use(express.json({ limit: "1mb" }));
app.use(auditRequests);
app.use("/api", apiRouter);
app.use(notFound);
app.use(errorHandler);
