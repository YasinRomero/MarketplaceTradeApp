import { AuthModel } from "../models/auth.model.js";
import { HttpError } from "../utils/http-error.js";
import { verifyAccessToken } from "../utils/jwt.js";

export const requireAuth = async (req, _res, next) => {
  const [scheme, token] = (req.headers.authorization ?? "").split(" ");

  if (scheme !== "Bearer" || !token) {
    return next(new HttpError(401, "Autenticación requerida."));
  }

  try {
    const payload = verifyAccessToken(token);
    const userId = Number(payload.sub);
    const user = await AuthModel.findUserById(userId);

    if (!user || !user.estaActivo) {
      return next(new HttpError(401, "La sesión ya no está disponible."));
    }

    req.auth = {
      userId,
      role: user.rol,
      email: user.correo
    };
    req.user = user;

    next();
  } catch (error) {
    if (error instanceof HttpError) return next(error);
    next(new HttpError(401, "Token inválido o expirado."));
  }
};

export const requireRole = (...roles) => (req, _res, next) => {
  if (!req.auth || !roles.includes(req.auth.role)) {
    return next(new HttpError(403, "No tienes permisos para realizar esta acción."));
  }

  next();
};
