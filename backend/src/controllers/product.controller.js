import { z } from "zod";
import { CatalogModel } from "../models/catalog.model.js";
import { ProductModel } from "../models/product.model.js";
import { HttpError } from "../utils/http-error.js";

const idSchema = z.coerce.number().int().positive();
const attributeSchema = z.object({ nombre: z.string().trim().min(1), valor: z.string().trim().min(1) });
const productSchema = z.object({
  categoriaId: z.coerce.number().int().positive(),
  titulo: z.string().trim().min(3),
  descripcion: z.string().trim().min(10),
  atributos: z.array(attributeSchema).default([]),
  imagenes: z.array(z.string().url()).default([])
});

export const ProductController = {
  async list(req, res, next) {
    try {
      const filters = {
        usuarioId: req.query.usuarioId ? idSchema.parse(req.query.usuarioId) : undefined,
        categoriaId: req.query.categoriaId ? idSchema.parse(req.query.categoriaId) : undefined,
        sedeId: req.query.sedeId ? idSchema.parse(req.query.sedeId) : undefined,
        estado: typeof req.query.estado === "string" ? req.query.estado : undefined,
        estaVisible: req.query.estaVisible === undefined ? undefined : req.query.estaVisible === "true",
        publicOnly: !req.query.usuarioId && !req.query.estado && req.query.estaVisible === undefined,
        search: typeof req.query.search === "string" ? req.query.search.trim() : undefined
      };
      res.json(await ProductModel.list(filters));
    } catch (error) {
      next(error);
    }
  },

  async get(req, res, next) {
    try {
      const product = await ProductModel.get(idSchema.parse(req.params.id));
      if (!product) throw new HttpError(404, "Producto no encontrado.");
      res.json(product);
    } catch (error) {
      next(error);
    }
  },

  async create(req, res, next) {
    try {
      const data = productSchema.parse(req.body);
      const category = await CatalogModel.getCategory(data.categoriaId);
      if (!category || !category.estaActivo) throw new HttpError(400, "Selecciona una categoría activa.");

      const days = category.nombre.toLowerCase() === "libros" ? 60 : 30;
      const product = await ProductModel.create(
        {
          usuarioId: req.auth.userId,
          categoriaId: data.categoriaId,
          sedeId: req.user.sedeId,
          titulo: data.titulo,
          descripcion: data.descripcion,
          fechaVencimiento: new Date(Date.now() + days * 86400000)
        },
        data.atributos,
        data.imagenes
      );

      res.status(201).json(product);
    } catch (error) {
      next(error);
    }
  },

  async update(req, res, next) {
    try {
      const id = idSchema.parse(req.params.id);
      const current = await ProductModel.get(id);
      if (!current) throw new HttpError(404, "Producto no encontrado.");
      if (current.usuarioId !== req.auth.userId) throw new HttpError(403, "No puedes editar esta publicación.");

      const data = productSchema.parse(req.body);
      const category = await CatalogModel.getCategory(data.categoriaId);
      if (!category || !category.estaActivo) throw new HttpError(400, "Selecciona una categoría activa.");

      if (current.estado !== "DISPONIBLE") throw new HttpError(409, "No puedes editar productos reservados.");
      const product = await ProductModel.update(
        id,
        {
          categoriaId: data.categoriaId,
          titulo: data.titulo,
          descripcion: data.descripcion
        },
        data.atributos,
        data.imagenes
      );

      res.json(product);
    } catch (error) {
      next(error);
    }
  },

  async hide(req, res, next) {
    try {
      const id = idSchema.parse(req.params.id);
      const current = await ProductModel.get(id);
      if (!current) throw new HttpError(404, "Producto no encontrado.");
      if (current.usuarioId !== req.auth.userId) throw new HttpError(403, "No puedes ocultar esta publicación.");
      if (current.estado !== "DISPONIBLE") throw new HttpError(409, "No puedes ocultar productos reservados.");
      res.json(await ProductModel.hide(id));
    } catch (error) {
      next(error);
    }
  }
};
