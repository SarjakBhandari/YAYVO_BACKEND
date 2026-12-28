import { Request, Response, NextFunction, RequestHandler } from "express";
import { FileFilterCallback } from "multer";
import { imageSize } from "image-size";
import fs from "node:fs/promises";
import path from "node:path";
import { HttpError } from "../errors/http.error";

const mimeByType: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

const extensionByType: Record<string, string> = {
  jpg: ".jpg",
  jpeg: ".jpg",
  png: ".png",
  webp: ".webp",
};

export function imageFileFilter(
  _req: Request,
  file: Express.Multer.File,
  callback: FileFilterCallback,
) {
  if (!Object.values(mimeByType).includes(file.mimetype)) {
    return callback(new HttpError(415, "Only JPEG, PNG, or WebP images are accepted"));
  }
  return callback(null, true);
}

function inspectImage(buffer: Uint8Array, declaredMimeType: string) {
  let dimensions;
  try {
    dimensions = imageSize(buffer);
  } catch {
    throw new HttpError(415, "Uploaded file is not a valid supported image");
  }

  const actualMimeType = dimensions.type ? mimeByType[dimensions.type] : undefined;
  if (!actualMimeType || actualMimeType !== declaredMimeType) {
    throw new HttpError(415, "Image content does not match its declared type");
  }
  if (
    !Number.isSafeInteger(dimensions.width) ||
    !Number.isSafeInteger(dimensions.height) ||
    dimensions.width <= 0 ||
    dimensions.height <= 0
  ) {
    throw new HttpError(415, "Uploaded image has invalid dimensions");
  }

  return { ...dimensions, mimeType: actualMimeType };
}

export const validateUploadedImage: RequestHandler = async (
  req: Request,
  _res: Response,
  next: NextFunction,
) => {
  try {
    const file = req.file;
    if (!file) return next();

    const buffer = file.buffer ?? new Uint8Array(await fs.readFile(file.path));
    const image = inspectImage(buffer, file.mimetype);

    if (!file.buffer) {
      const extension = extensionByType[image.type!];
      const safePath = path.join(
        path.dirname(file.path),
        `${path.parse(file.path).name}${extension}`,
      );
      if (safePath !== file.path) {
        await fs.writeFile(safePath, buffer);
        await fs.unlink(file.path);
        file.path = safePath;
        file.filename = path.basename(safePath);
        file.originalname = `${path.parse(file.originalname).name}${extension}`;
      }
    }

    return next();
  } catch (error) {
    return next(error);
  }
};

export function validateImageBuffer(buffer: Uint8Array, declaredMimeType: string) {
  return inspectImage(buffer, declaredMimeType);
}
