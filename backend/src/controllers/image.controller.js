import { ImageModel, bucketDirectory } from "../models/image.model.js";
import { HttpError } from "../utils/http-error.js";
import { logger } from "../utils/logger.js";

export const ImageController = {
  async upload(req, res, next) {
    try {
      if (!req.file) throw new HttpError(400, "Selecciona una imagen.");
      const path = await ImageModel.store(req.file);
      logger.info({ event: "image.uploaded", requestId: req.requestId, userId: req.auth.userId }, "Image uploaded");
      res.status(201).json({ path });
    } catch (error) {
      next(error);
    }
  },

  get(req, res, next) {
    const filename = req.params.filename;
    if (!/^[0-9a-f-]{36}\.(jpg|png|webp|gif)$/.test(filename)) {
      return next(new HttpError(404, "Imagen no encontrada."));
    }
    res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
    res.sendFile(filename, { root: bucketDirectory, maxAge: "1y", immutable: true }, (error) => {
      if (error) next(error);
    });
  }
};
