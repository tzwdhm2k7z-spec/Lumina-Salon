
import express from "express";

import {
  createStaff,
  getAllStaff,
  getStaffById,
  updateStaff,
  deleteStaff
} from "../controllers/staffController.js";

import {
  protect,
  adminOnly
} from "../middleware/authMiddleware.js";

const router = express.Router();

// All staff routes require admin authentication
router.use(protect, adminOnly);

// CREATE: Add staff
router.post("/", createStaff);

// READ: Get all staff
router.get("/", getAllStaff);

// READ: Get one staff member
router.get("/:id", getStaffById);

// UPDATE: Edit staff
router.put("/:id", updateStaff);

// DELETE: Remove staff
router.delete("/:id", deleteStaff);

export default router;
