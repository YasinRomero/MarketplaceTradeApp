import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { HttpError } from "../utils/http-error.js";

export const bucketDirectory = resolve(process.cwd(), "bucket");

const formats = [
  { type: "image/jpeg", extension: "jpg", valid: (b) => b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { type: "image/png", extension: "png", valid: (b) => b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) },
  { type: "image/webp", extension: "webp", valid: (b) => b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP" },
  { type: "image/gif", extension: "gif", valid: (b) => ["GIF87a", "GIF89a"].includes(b.toString("ascii", 0, 6)) }
];

export const ImageModel = {
  async store(file) {
    const format = formats.find((item) => item.type === file.mimetype && item.valid(file.buffer));
    if (!format) throw new HttpError(415, "Selecciona una imagen JPG, PNG, WEBP o GIF válida.");

    const filename = `${randomUUID()}.${format.extension}`;
    await mkdir(bucketDirectory, { recursive: true });
    await writeFile(resolve(bucketDirectory, filename), file.buffer, { flag: "wx" });
    return `/api/imagenes/${filename}`;
  }
};
