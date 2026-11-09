import multer from "multer";
import { HttpError } from "../utils/http-error.js";

export const uploadImage = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter(_req, file, callback) {
    if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.mimetype)) {
      return callback(new HttpError(415, "Solo se permiten imágenes JPG, PNG, WEBP o GIF."));
    }
    callback(null, true);
  }
}).single("image");
