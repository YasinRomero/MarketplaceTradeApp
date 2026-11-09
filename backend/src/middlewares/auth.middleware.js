import { AuthModel } from "../models/auth.model.js";
import { HttpError } from "../utils/http-error.js";
import { verifyAccessToken } from "../utils/jwt.js";
import { logger } from "../utils/logger.js";

// AUTH: Validate Bearer tokens against active users and current roles.
const authenticateRequest = async (req, next) => {
  const [scheme, token] = (req.headers.authorization ?? "").split(" ");

  if (scheme !== "Bearer" || !token) {
    return next(new HttpError(401, "Autenticación requerida."));
  }

  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch {
    logger.warn({ event: "jwt.rejected", requestId: req.requestId }, "JWT rejected");
    return next(new HttpError(401, "Token inválido o expirado."));
  }

  const userId = Number(payload.sub);
  if (!Number.isSafeInteger(userId) || userId <= 0) {
    logger.warn({ event: "jwt.rejected", requestId: req.requestId }, "JWT rejected");
    return next(new HttpError(401, "Token inválido o expirado."));
  }

  try {
    const user = await AuthModel.findUserById(userId);
    if (!user || !user.estaActivo) {
      return next(new HttpError(401, "La sesión ya no está disponible."));
    }

    req.auth = { userId, role: user.rol, email: user.correo };
    req.user = user;
    logger.info({ event: "jwt.validated", requestId: req.requestId, userId, role: user.rol }, "JWT validated against active account");
    next();
  } catch (error) {
    next(error);
  }
};

// AUTH: Require a valid JWT on protected routes.
export const requireAuth = (req, _res, next) => authenticateRequest(req, next);

// AUTH: Keep the public catalogue open but validate any supplied JWT.
export const optionalAuth = (req, _res, next) => {
  if (!req.headers.authorization) return next();
  return authenticateRequest(req, next);
};

export const requireRole = (...roles) => (req, _res, next) => {
  if (!req.auth || !roles.includes(req.auth.role)) {
    logger.warn({ event: "role.denied", requestId: req.requestId, role: req.auth?.role, allowed: roles }, "Forbidden operation");
    return next(new HttpError(403, "No tienes permisos para realizar esta acción."));
  }

  logger.info({ event: "role.allowed", requestId: req.requestId, role: req.auth.role, allowed: roles }, "Authorized role");
  next();
};
