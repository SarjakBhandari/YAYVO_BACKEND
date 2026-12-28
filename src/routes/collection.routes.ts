import express from "express";
import {
  saveReview,
  unsaveReview,
  saveProduct,
  unsaveProduct,
  getSavedReviews,
  getSavedProducts,
} from "../controller/collection.controller";
import { validateZod } from "../middlewares/validateCollections.middleware";
import {
  SaveReviewSchema,
  UnsaveReviewSchema,
  SaveProductSchema,
  UnsaveProductSchema,
} from "../dtos/collection.dtos";
import {
  authorizedMiddleware,
  consumerOnlyMiddleware,
} from "../middlewares/authorized.middleware";
import { HttpError } from "../errors/http.error";

const router = express.Router();

const ownCollection = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (req.params.consumerAuthId !== req.user?.id) {
    return next(new HttpError(403, "Forbidden"));
  }
  return next();
};

router.post("/review/save", authorizedMiddleware, consumerOnlyMiddleware, validateZod(SaveReviewSchema), saveReview);
router.post("/review/unsave", authorizedMiddleware, consumerOnlyMiddleware, validateZod(UnsaveReviewSchema), unsaveReview);

router.post("/product/save", authorizedMiddleware, consumerOnlyMiddleware, validateZod(SaveProductSchema), saveProduct);
router.post("/product/unsave", authorizedMiddleware, consumerOnlyMiddleware, validateZod(UnsaveProductSchema), unsaveProduct);

router.get("/:consumerAuthId/reviews", authorizedMiddleware, consumerOnlyMiddleware, ownCollection, getSavedReviews);
router.get("/:consumerAuthId/products", authorizedMiddleware, consumerOnlyMiddleware, ownCollection, getSavedProducts);

export default router;
