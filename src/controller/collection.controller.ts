import { Request, Response, NextFunction } from "express";
import { CollectionService } from "../services/collection.service";
import { getRouteParam } from "../utils/request.util";

export const saveReview = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { reviewId } = req.body;
    const data = await CollectionService.saveReview(req.user!.id, reviewId);
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

export const unsaveReview = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { reviewId } = req.body;
    const data = await CollectionService.unsaveReview(req.user!.id, reviewId);
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

export const saveProduct = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { productId } = req.body;
    const data = await CollectionService.saveProduct(req.user!.id, productId);
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

export const unsaveProduct = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { productId } = req.body;
    const data = await CollectionService.unsaveProduct(req.user!.id, productId);
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

export const getSavedReviews = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const consumerAuthId = getRouteParam(req, "consumerAuthId");
    const { page, size } = req.query;
    const data = await CollectionService.getSavedReviewsPaginated(consumerAuthId, Number(page) || 1, Number(size) || 10);
    res.json({ success: true, data });
  } catch (err) { next(err); }
};

export const getSavedProducts = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const consumerAuthId = getRouteParam(req, "consumerAuthId");
    const { page, size } = req.query;
    const data = await CollectionService.getSavedProductsPaginated(consumerAuthId, Number(page) || 1, Number(size) || 10);
    res.json({ success: true, data });
  } catch (err) { next(err); }
};
