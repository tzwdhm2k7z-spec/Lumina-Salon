
import express from "express";

import {
  createCustomer,
  loginCustomer,
  getCustomerProfile,
  updateCustomerProfile,
  uploadCustomerProfilePicture,
  forgotPassword,
  resetPassword
} from "../controllers/customerController.js";

import { protect } from "../middleware/authMiddleware.js";
import uploadCustomerImage from "../middleware/uploadCustomerImage.js";

const router = express.Router();

router.post("/register", createCustomer);
router.post("/login", loginCustomer);

// Password reset
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);

// Protected customer profile
router.get("/:id", protect, getCustomerProfile);
router.put("/:id", protect, updateCustomerProfile);

// Upload customer profile picture
router.put(
  "/:id/profile-picture",
  protect,
  uploadCustomerImage.single("profilePicture"),
  uploadCustomerProfilePicture
);

export default router;
