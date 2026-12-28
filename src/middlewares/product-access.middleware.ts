import { Request, Response, NextFunction } from "express";
import { HttpError } from "../errors/http.error";
import { ProductService } from "../services/product.service";

const service = new ProductService();

export async function productOwnerOrAdminMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  try {
    if (!req.user) throw new HttpError(401, "Unauthorized");
    const product = await service.getById(req.params.id);
    if (
      req.user.role !== "admin" &&
      String(product.retailerAuthId) !== req.user.id
    ) {
      throw new HttpError(403, "Forbidden");
    }
    return next();
  } catch (error) {
    return next(error);
  }
}
