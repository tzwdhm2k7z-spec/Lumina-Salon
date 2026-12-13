
import express from "express";

import {
  getLoyaltyDetails
} from "../controllers/loyaltyController.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// Get loyalty details for a customer
router.get("/customer/:customerId", protect, getLoyaltyDetails);

export default router;
