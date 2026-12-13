
import express from "express";

import {
  getAllCustomers,
  getCustomerById,
  updateCustomerByAdmin,
  deleteCustomer
} from "../controllers/adminCustomerController.js";

import {
  protect,
  adminOnly
} from "../middleware/authMiddleware.js";

const router = express.Router();

// All routes require admin login
router.use(protect, adminOnly);

router.get("/", getAllCustomers);
router.get("/:id", getCustomerById);
router.put("/:id", updateCustomerByAdmin);
router.delete("/:id", deleteCustomer);

export default router;
