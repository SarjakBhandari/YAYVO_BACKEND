import { Router } from "express";
import {
  createRetailer,
  getRetailers,
  getRetailerById,
  getRetailerByAuthId,
  getRetailerByUsername,
  updateRetailer,
  updateRetailerProfilePicture,
  deleteRetailer,
} from "../controller/retailer.controller";
import {
  authorizedMiddleware,
  adminOnlyMiddleware,
} from "../middlewares/authorized.middleware";
import { uploadProfilePicture } from "../middlewares/upload.middleware";
import { retailerOwnerOrAdminMiddleware } from "../middlewares/retailer-access.middleware";
import { validateUploadedImage } from "../middlewares/image-validation.middleware";

const router = Router();

// Retailer or admin gets retailer by Mongo _id
router.get("/:id", authorizedMiddleware, retailerOwnerOrAdminMiddleware("id"), getRetailerById);

// Retailer or admin gets retailer by authId
router.get("/auth/:authId", authorizedMiddleware, retailerOwnerOrAdminMiddleware("authId"), getRetailerByAuthId);

// Retailer or admin gets retailer by username
router.get("/username/:username", authorizedMiddleware, retailerOwnerOrAdminMiddleware("username"), getRetailerByUsername);

// Retailer updates their own profile by Mongo _id
router.put("/:id", authorizedMiddleware, retailerOwnerOrAdminMiddleware("id"), updateRetailer);


// Retailer updates their own profile picture by authId
router.put(
  "/auth/:id/profile-picture",
  authorizedMiddleware,
  retailerOwnerOrAdminMiddleware("authId"),
  uploadProfilePicture.single("profilePicture"),
  validateUploadedImage,
  updateRetailerProfilePicture
);

// Admin deletes a retailer by Mongo _id
router.delete("/:id", authorizedMiddleware, adminOnlyMiddleware, deleteRetailer);

export default router;
