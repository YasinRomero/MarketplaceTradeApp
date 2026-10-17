import { ZodError } from "zod";

export const notFound = (req, _res, next) => {
  const error = new Error(`Ruta no encontrada: ${req.method} ${req.originalUrl}`);
  error.status = 404;
  next(error);
};

export const errorHandler = (error, _req, res, _next) => {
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
