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
  soloMismaCategoria: z.boolean().default(false),
  atributos: z.array(attributeSchema).default([]),
  imagenes: z.array(z.string().url()).default([])
});

// RN-05: Identificar la categoría Electrónica.
const isElectronicsCategory = (name) => name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase() === "electronica";

// RN-05: Exigir tres imágenes e informar cuántas faltan.
const validateElectronicsPhotos = (name, images) => {
  if (!isElectronicsCategory(name) || images.length >= 3) return;
  const missing = 3 - images.length;
  throw new HttpError(400, `Para Electrónica faltan ${missing} fotografía${missing === 1 ? "" : "s"}. Agrega tres antes de guardar.`);
};

export const ProductController = {
  async list(req, res, next) {
    try {
      const usuarioId = req.query.usuarioId ? idSchema.parse(req.query.usuarioId) : undefined;
      // AUTH: Only the authenticated owner can request private product listings.
      const isOwnListing = usuarioId !== undefined && req.auth?.userId === usuarioId;
      const filters = {
        usuarioId,
        categoriaId: req.query.categoriaId ? idSchema.parse(req.query.categoriaId) : undefined,
        sedeId: req.query.sedeId ? idSchema.parse(req.query.sedeId) : undefined,
        estado: typeof req.query.estado === "string" ? req.query.estado : undefined,
        estaVisible: req.query.estaVisible === undefined ? undefined : req.query.estaVisible === "true",
        publicOnly: !isOwnListing,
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
      // AUTH: Hidden products and products of inactive users are private to their owner.
      const isOwner = req.auth?.userId === product.usuarioId;
      if (!isOwner && (!product.estaVisible || !product.usuario.estaActivo)) {
        throw new HttpError(404, "Producto no encontrado.");
      }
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

      // RN-05: Validación al publicar un producto de Electrónica.
      validateElectronicsPhotos(category.nombre, data.imagenes);
      const product = await ProductModel.create(
        {
          usuarioId: req.auth.userId,
          categoriaId: data.categoriaId,
          sedeId: req.user.sedeId,
          titulo: data.titulo,
          descripcion: data.descripcion,
          // RN-04: Persistir preferencia Solo misma categoría.
          soloMismaCategoria: data.soloMismaCategoria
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

      if (current.estado !== "DISPONIBLE" || await ProductModel.hasFinalizedExchange(id)) {
        throw new HttpError(409, "No puedes editar productos reservados o intercambiados.");
      }
      // RN-05: Validación al editar un producto de Electrónica.
      validateElectronicsPhotos(category.nombre, data.imagenes);
      const product = await ProductModel.update(
        id,
        {
          categoriaId: data.categoriaId,
          titulo: data.titulo,
          descripcion: data.descripcion,
          // RN-04: Actualizar preferencia Solo misma categoría.
          soloMismaCategoria: data.soloMismaCategoria
        },
        data.atributos,
        data.imagenes
      );

      res.json(product);
    } catch (error) {
      next(error);
    }
  },

  async setVisibility(req, res, next) {
    try {
      const id = idSchema.parse(req.params.id);
      const current = await ProductModel.get(id);
      if (!current) throw new HttpError(404, "Producto no encontrado.");
      if (current.usuarioId !== req.auth.userId) throw new HttpError(403, "No puedes modificar esta publicación.");
      if (current.estado !== "DISPONIBLE" || await ProductModel.hasFinalizedExchange(id)) {
        throw new HttpError(409, "No puedes cambiar la visibilidad de productos reservados o intercambiados.");
      }
      res.json(await ProductModel.setVisibility(id, req.estaVisible));
    } catch (error) {
      if (error.message === "PRODUCT_NOT_AVAILABLE") {
        return next(new HttpError(409, "El producto ya no está disponible."));
      }
      next(error);
    }
  },

  hide(req, res, next) {
    req.estaVisible = false;
    return ProductController.setVisibility(req, res, next);
  },

  show(req, res, next) {
    req.estaVisible = true;
    return ProductController.setVisibility(req, res, next);
  }
};
