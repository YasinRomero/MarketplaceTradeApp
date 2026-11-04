import bcrypt from "bcryptjs";
import { z } from "zod";
import { AuthModel } from "../models/auth.model.js";
import { CatalogModel } from "../models/catalog.model.js";
import { HttpError } from "../utils/http-error.js";
import { signAccessToken } from "../utils/jwt.js";
import { logger } from "../utils/logger.js";

const institutionalEmail = z.string().email().toLowerCase().refine((value) => value.endsWith("@utp.edu.pe"));

const registerSchema = z.object({
  nombres: z.string().trim().min(2),
  apellidos: z.string().trim().min(2),
  correo: institutionalEmail,
  contrasena: z.string().min(6),
  sedeId: z.coerce.number().int().positive()
});

const loginSchema = z.object({
  correo: institutionalEmail,
  contrasena: z.string().min(1)
});

const profileSchema = z.object({
  nombres: z.string().trim().min(2).optional(),
  apellidos: z.string().trim().min(2).optional(),
  sedeId: z.coerce.number().int().positive().optional()
});

const toPublicUser = (user) => ({
  id: user.id,
  sedeId: user.sedeId,
  nombres: user.nombres,
  apellidos: user.apellidos,
  correo: user.correo,
  rol: user.rol,
  estaActivo: user.estaActivo,
  nivelParticipacion: user.nivelParticipacion,
  creadoEn: user.creadoEn,
  actualizadoEn: user.actualizadoEn,
  sede: user.sede
});

export const AuthController = {
  async register(req, res, next) {
    try {
      const data = registerSchema.parse(req.body);
      const existingUser = await AuthModel.findUserByEmail(data.correo);

      if (existingUser) {
        throw new HttpError(409, "Ya existe una cuenta con este correo institucional.");
      }

      const campus = await CatalogModel.getCampus(data.sedeId);
      if (!campus || !campus.estaActivo) {
        throw new HttpError(400, "Selecciona una sede activa.");
      }

      const contrasenaHash = await bcrypt.hash(data.contrasena, 12);
      const user = await AuthModel.createUser({
        sedeId: data.sedeId,
        nombres: data.nombres,
        apellidos: data.apellidos,
        correo: data.correo,
        contrasenaHash
      });

      res.status(201).json({ user: toPublicUser(user), token: signAccessToken(user) });
    } catch (error) {
      next(error);
    }
  },

  async login(req, res, next) {
    try {
      const data = loginSchema.parse(req.body);
      const user = await AuthModel.findUserByEmail(data.correo);

      if (!user || !(await bcrypt.compare(data.contrasena, user.contrasenaHash))) {
        throw new HttpError(401, "Correo o contraseña incorrectos.");
      }

      if (!user.estaActivo) {
        throw new HttpError(403, "Tu cuenta institucional está inactiva.");
      }

      logger.info({ event: "auth.login.success", requestId: req.requestId, userId: user.id, role: user.rol }, "Login succeeded");
      res.json({ user: toPublicUser(user), token: signAccessToken(user) });
    } catch (error) {
      next(error);
    }
  },

  async me(req, res) {
    res.json(toPublicUser(req.user));
  },

  async updateMe(req, res, next) {
    try {
      const data = profileSchema.parse(req.body);

      if (data.sedeId !== undefined) {
        const campus = await CatalogModel.getCampus(data.sedeId);
        if (!campus || !campus.estaActivo) {
          throw new HttpError(400, "Selecciona una sede activa.");
        }
      }

      const user = await AuthModel.updateUser(req.auth.userId, data);
      res.json(toPublicUser(user));
    } catch (error) {
      next(error);
    }
  }
};
