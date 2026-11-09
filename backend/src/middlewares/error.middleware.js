import { ZodError } from "zod";
import multer from "multer";
import { logger } from "../utils/logger.js";

export const notFound = (req, _res, next) => {
  const error = new Error(`Ruta no encontrada: ${req.method} ${req.originalUrl}`);
  error.status = 404;
  next(error);
};

export const errorHandler = (error, req, res, _next) => {
  logger.warn({ event: "http.error", requestId: req.requestId, status: error.status ?? 500, code: error.code ?? error.name }, "Request failed");
  if (error instanceof multer.MulterError) {
    return res.status(400).json({ message: error.code === "LIMIT_FILE_SIZE" ? "La imagen no debe superar 5 MB." : "No se pudo procesar el archivo." });
  }
  if (error instanceof ZodError) {
    return res.status(400).json({
      message: "Datos inválidos.",
      errors: error.flatten()
    });
  }

  if (error.code === "P2002") {
    return res.status(409).json({ message: "El registro ya existe." });
  }

  if (error.code === "P2025") {
    return res.status(404).json({ message: "Registro no encontrado." });
  }

  const status = error.status ?? 500;
  res.status(status).json({
    message: status === 500 ? "Ocurrió un error interno." : error.message,
    details: error.details
  });
};
