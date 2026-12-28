import { Router } from "express";
import {
  createConsumer,
  getConsumers,
  getConsumerById,
  getConsumerByUsername,
  updateConsumer,
  deleteConsumer,
  updateConsumerProfilePicture, 
  getConsumerWithAuthIdController
} from "../controller/consumer.controller";
import {
  authorizedMiddleware,
  adminOnlyMiddleware,
} from "../middlewares/authorized.middleware";
import { uploadProfilePicture } from "../middlewares/upload.middleware";
import { consumerOwnerOrAdminMiddleware } from "../middlewares/consumer-access.middleware";
import { validateUploadedImage } from "../middlewares/image-validation.middleware";

const router = Router();

/**
 * Routes for consumer management
 * - Create consumer: only admin can create
 * - Get all consumers: only admin
 * - Get consumer by ID: consumer can view their own, admin can view any
 * - Get consumer by username: consumer can view their own, admin can view any
 * - Update consumer: consumer can update their own, admin can update any
 * - Update profile picture: consumer can update their own
 * - Delete consumer: only admin
 */


// Consumer or admin gets consumer by ID
router.get("/:id", authorizedMiddleware, consumerOwnerOrAdminMiddleware("id"), getConsumerById);

router.get("/username/:username", authorizedMiddleware, consumerOwnerOrAdminMiddleware("username"), getConsumerByUsername);

router.put("/:id", authorizedMiddleware, consumerOwnerOrAdminMiddleware("id"), updateConsumer);

router.put(
  "/:id/profile-picture",
  authorizedMiddleware,
  consumerOwnerOrAdminMiddleware("authId"),
  uploadProfilePicture.single("profilePicture"),
  validateUploadedImage,
  updateConsumerProfilePicture
);
router.get("/auth/:authId", authorizedMiddleware, consumerOwnerOrAdminMiddleware("authId"), getConsumerWithAuthIdController);


// Admin deletes a consumer
router.delete("/:id", authorizedMiddleware, adminOnlyMiddleware, deleteConsumer);

export default router;