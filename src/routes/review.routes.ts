// routes/review.routes.ts
import express from "express";
import {
  createReview,
  getReviewById,
  getReviewsByAuthor,
  listReviewsPaginated,
  isLikedByUser,
  likeReview,
  unlikeReview,
  updateReview,
  deleteReview,
  uploadReviewImage,
} from "../controller/review.controller";
import { uploadReviewPicture } from "../middlewares/review_upload.middleware";
import {
  authorizedMiddleware,
  consumerOnlyMiddleware,
} from "../middlewares/authorized.middleware";
import { reviewOwnerOrAdminMiddleware } from "../middlewares/review-access.middleware";
import { validateUploadedImage } from "../middlewares/image-validation.middleware";

const router = express.Router();

router.post("/", authorizedMiddleware, consumerOnlyMiddleware, createReview);
router.get("/paginated", listReviewsPaginated);
router.get("/author/:authorId", getReviewsByAuthor);

router.get("/:id", getReviewById);
router.put("/:id", authorizedMiddleware, reviewOwnerOrAdminMiddleware, updateReview);
router.delete("/:id", authorizedMiddleware, reviewOwnerOrAdminMiddleware, deleteReview);

router.post(
  "/:id/image",
  authorizedMiddleware,
  reviewOwnerOrAdminMiddleware,
  uploadReviewPicture.single("image"),
  validateUploadedImage,
  uploadReviewImage,
);

router.get("/:id/islikedby/:userId", authorizedMiddleware, consumerOnlyMiddleware, isLikedByUser);
router.post("/:id/like", authorizedMiddleware, consumerOnlyMiddleware, likeReview);
router.post("/:id/unlike", authorizedMiddleware, consumerOnlyMiddleware, unlikeReview);

export default router;
