import { Request, Response, NextFunction } from 'express';
import { ProductService } from '../services/product.service';
import { CreateProductDto, UpdateProductDto } from '../dtos/product.dtos';
import { uploadProductPicture } from '../middlewares/product_upload.middleware'; // your file path
import path from 'path';
import mongoose from 'mongoose';
import { getRouteParam } from '../utils/request.util';
import { validateUploadedImage } from '../middlewares/image-validation.middleware';

const service = new ProductService();

// Create product (no image)
export async function createProduct(req: Request, res: Response, next: NextFunction) {
  try {
    const body = req.body;
    const targetSentiment = parseTargetSentiment(body.targetSentiment);
    const input = CreateProductDto.parse({
      title: body.title,
      description: body.description,
      retailerAuthId: req.user!.id,
      retailerName: body.retailerName,
      retailerIcon: body.retailerIcon,
targetSentiment
    });
    const product = await service.create(input);
    res.status(201).json(product);
  } catch (err) {
    next(err);
  }
}

// Upload image for existing product
// Note: your middleware uses req.params.id to name the file; it will save as <id><ext> in uploads/products
export const uploadProductImage = [
  // multer middleware
  uploadProductPicture.single('image'),
  validateUploadedImage,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const productId = getRouteParam(req, 'id');
      if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded' });

      const updated = req.file.buffer
        ? await service.setImageFromSupabaseFile(productId, req.file)
        : await service.setImageFromUploadedFile(productId, req.file.filename);
      res.json({ success: true, data: updated });
    } catch (err) {
      next(err);
    }
  }
];

// Get all products (paginated)
export async function getAllProducts(req: Request, res: Response, next: NextFunction) {
  try {
    const page = parseInt((req.query.page as string) || '1');
    const size = parseInt((req.query.size as string) || '10');
    const search = typeof req.query.search === "string" ? req.query.search : undefined;
    const data = await service.getAll(page, size, search);
    res.json(data);
  } catch (err) {
    next(err);
  }
}

// Get product by id
export async function getProductById(req: Request, res: Response, next: NextFunction) {
  try {
    const p = await service.getById(getRouteParam(req, 'id'));
    res.json(p);
  } catch (err) {
    next(err);
  }
}

// Get by author
export async function getByAuthor(req: Request, res: Response, next: NextFunction) {
  try {
    const authorId = getRouteParam(req, 'authorId');
    const page = parseInt((req.query.page as string) || '1');
    const size = parseInt((req.query.size as string) || '10');
    const data = await service.getByAuthor(authorId, page, size);
    res.json(data);
  } catch (err) {
    next(err);
  }
}

// Update product (fields only)
export async function updateProduct(req: Request, res: Response, next: NextFunction) {
  try {
    const body = req.body;
    const input = UpdateProductDto.parse({
      title: body.title,
      description: body.description,
      retailerName: body.retailerName,
      retailerIcon: body.retailerIcon,
      targetSentiment: body.targetSentiment 
    });
    const updated = await service.update(getRouteParam(req, 'id'), input);
    res.json(updated);
  } catch (err) {
    next(err);
  }
}

// Delete product
export async function deleteProduct(req: Request, res: Response, next: NextFunction) {
  try {
    const out = await service.delete(getRouteParam(req, 'id'));
    res.json(out);
  } catch (err) {
    next(err);
  }
}

// Like
export async function likeProduct(req: Request, res: Response, next: NextFunction) {
  try {
    const { productId } = req.body;
    const out = await service.like(productId, req.user!.id);
    res.json(out);
  } catch (err) {
    next(err);
  }
}

// Unlike
export async function unlikeProduct(req: Request, res: Response, next: NextFunction) {
  try {
    const { productId } = req.body;
    const out = await service.unlike(productId, req.user!.id);
    res.json(out);
  } catch (err) {
    next(err);
  }
}

export async function isLiked(req: Request, res: Response, next: NextFunction) {
  try {
    const productId = req.query.productId as string;
    const userId = req.user!.id;

    if (!productId) {
      return res.status(400).json({
        success: false,
        message: "productId is required",
      });
    }

    const liked = await service.isLiked(productId, userId);

    return res.json({
      success: true,
      liked,
    });

  } catch (err) {
    next(err);
  }
}





function parseTargetSentiment(value: any): string[] | undefined {
  if (!value) return undefined;
  if (Array.isArray(value)) return value;
  if (typeof value === 'string') {
    // try JSON first
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) return parsed;
    } catch (e) {
      // not JSON, fall back to comma-split
    }
    // split by comma and trim
    return value.split(',').map(s => s.trim()).filter(Boolean);
  }
  return undefined;
}
