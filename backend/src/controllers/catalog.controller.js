import { z } from "zod";
import { AuthModel } from "../models/auth.model.js";
import { CatalogModel } from "../models/catalog.model.js";
import { HttpError } from "../utils/http-error.js";

const idSchema = z.coerce.number().int().positive();
const campusSchema = z.object({
  nombre: z.string().trim().min(2).optional(),
  direccion: z.string().trim().min(1).optional(),
  estaActivo: z.boolean().optional()
});
const categorySchema = z.object({
  nombre: z.string().trim().min(2).optional(),
  descripcion: z.string().trim().min(1).optional(),
  estaActivo: z.boolean().optional()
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

export const CatalogController = {
  async listCampuses(req, res, next) {
    try {
      res.json(await CatalogModel.listCampuses(req.query.activos === "true"));
    } catch (error) {
      next(error);
    }
  },

  async getCampus(req, res, next) {
    try {
      const campus = await CatalogModel.getCampus(idSchema.parse(req.params.id));
      if (!campus) throw new HttpError(404, "Sede no encontrada.");
      res.json(campus);
    } catch (error) {
      next(error);
    }
  },

  async createCampus(req, res, next) {
    try {
      const data = campusSchema.extend({ nombre: z.string().trim().min(2) }).parse(req.body);
      res.status(201).json(await CatalogModel.createCampus(data));
    } catch (error) {
      next(error);
    }
  },

  async updateCampus(req, res, next) {
    try {
      const id = idSchema.parse(req.params.id);
      const data = campusSchema.parse(req.body);
      res.json(await CatalogModel.updateCampus(id, data));
    } catch (error) {
      next(error);
    }
  },

  async listCategories(req, res, next) {
    try {
      res.json(await CatalogModel.listCategories(req.query.activos === "true"));
    } catch (error) {
      next(error);
    }
  },

  async getCategory(req, res, next) {
    try {
      const category = await CatalogModel.getCategory(idSchema.parse(req.params.id));
      if (!category) throw new HttpError(404, "Categoría no encontrada.");
      res.json(category);
    } catch (error) {
      next(error);
    }
  },

  async createCategory(req, res, next) {
    try {
      const data = categorySchema.extend({ nombre: z.string().trim().min(2) }).parse(req.body);
      res.status(201).json(await CatalogModel.createCategory(data));
    } catch (error) {
      next(error);
    }
  },

  async updateCategory(req, res, next) {
    try {
      const id = idSchema.parse(req.params.id);
      const data = categorySchema.parse(req.body);
      res.json(await CatalogModel.updateCategory(id, data));
    } catch (error) {
      next(error);
    }
  },

  async listUsers(_req, res, next) {
    try {
      res.json(await CatalogModel.listUsers());
    } catch (error) {
      next(error);
    }
  },

  async updateUser(req, res, next) {
    try {
      const id = idSchema.parse(req.params.id);

      if (Object.prototype.hasOwnProperty.call(req.body, "estaActivo")) {
        if (req.auth.role !== "ADMINISTRADOR") {
          throw new HttpError(403, "Solo un administrador puede cambiar el estado de una cuenta.");
        }

        const { estaActivo } = z.object({ estaActivo: z.boolean() }).parse(req.body);
        return res.json(await CatalogModel.updateUserStatus(id, estaActivo));
      }

      if (id !== req.auth.userId) {
        throw new HttpError(403, "Solo puedes actualizar tu propio perfil.");
      }

      const data = profileSchema.parse(req.body);
      if (data.sedeId !== undefined) {
        const campus = await CatalogModel.getCampus(data.sedeId);
        if (!campus || !campus.estaActivo) {
          throw new HttpError(400, "Selecciona una sede activa.");
        }
      }

      res.json(toPublicUser(await AuthModel.updateUser(id, data)));
    } catch (error) {
      next(error);
    }
  },

  async updateUserStatus(req, res, next) {
    try {
      const id = idSchema.parse(req.params.id);
      const { estaActivo } = z.object({ estaActivo: z.boolean() }).parse(req.body);
      res.json(await CatalogModel.updateUserStatus(id, estaActivo));
    } catch (error) {
      next(error);
    }
  }
};
