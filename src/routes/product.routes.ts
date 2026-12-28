// src/routes/products.routes.ts
import { Router } from "express";
import {
  createProduct,
  uploadProductImage,
  getAllProducts,
  getProductById,
  getByAuthor,
  updateProduct,
  deleteProduct,
  likeProduct,
  unlikeProduct,
  isLiked,
} from "../controller/product.controller";
import {
  authorizedMiddleware,
  consumerOnlyMiddleware,
  retailerOnlyMiddleware,
  retailerOrAdminMiddleware,
} from "../middlewares/authorized.middleware";
import { productOwnerOrAdminMiddleware } from "../middlewares/product-access.middleware";

const router = Router();

/**
 * IMPORTANT: register specific endpoints BEFORE generic /:id routes
 * so that requests like /api/products/is-liked do not match /:id
 */

// Body-based endpoints (accept productId in body or query)
router.get("/isLiked", authorizedMiddleware, consumerOnlyMiddleware, isLiked);
router.post("/like", authorizedMiddleware, consumerOnlyMiddleware, likeProduct);
router.post("/unlike", authorizedMiddleware, consumerOnlyMiddleware, unlikeProduct);
router.get("/", getAllProducts);

// // Upload image for existing product (uses your middleware)
router.post(
  "/:id/image",
  authorizedMiddleware,
  retailerOrAdminMiddleware,
  productOwnerOrAdminMiddleware,
  uploadProductImage,
);

// // Get by author (specific)
router.get("/author/:authorId", getByAuthor);

// // List paginated


// // Create product (no image)
router.post("/", authorizedMiddleware, retailerOnlyMiddleware, createProduct);

// Generic product routes (these must come after specific ones)
router.get("/:id", getProductById);
router.put(
  "/:id",
  authorizedMiddleware,
  retailerOrAdminMiddleware,
  productOwnerOrAdminMiddleware,
  updateProduct,
);
router.delete(
  "/:id",
  authorizedMiddleware,
  retailerOrAdminMiddleware,
  productOwnerOrAdminMiddleware,
  deleteProduct,
);

export default router;
