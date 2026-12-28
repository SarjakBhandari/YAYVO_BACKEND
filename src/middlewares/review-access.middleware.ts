import { Request, Response, NextFunction } from "express";
import { HttpError } from "../errors/http.error";
import { ReviewService } from "../services/review.service";
import { getRouteParam } from "../utils/request.util";

export async function reviewOwnerOrAdminMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  try {
    if (!req.user) throw new HttpError(401, "Unauthorized");
    const review = await ReviewService.getById(getRouteParam(req, "id"));
    if (req.user.role !== "admin" && review.authorId !== req.user.id) {
      throw new HttpError(403, "Forbidden");
    }
    return next();
  } catch (error) {
    return next(error);
  }
}
