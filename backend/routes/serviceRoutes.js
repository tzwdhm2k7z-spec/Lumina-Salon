
import express from "express";

import {
  createService,
  getAllServices,
  getServiceById,
  updateService,
  deleteService
} from "../controllers/serviceController.js";
import uploadServiceImage from "../middleware/uploadServiceImage.js";

import {
  protect,
  adminOnly
} from "../middleware/authMiddleware.js";

const router = express.Router();

// CUSTOMER: View active services
router.get("/", async (req, res, next) => {
  try {
    const Service = (await import("../models/Service.js")).default;

    const services = await Service.find({
      availability: true,
      status: "Active"
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      count: services.length,
      services
    });
  } catch (error) {
    next(error);
  }
});

// CUSTOMER: View one active service
router.get("/:id", async (req, res, next) => {
  try {
    const Service = (await import("../models/Service.js")).default;

    const service = await Service.findOne({
      _id: req.params.id,
      availability: true,
      status: "Active"
    });

    if (!service) {
      return res.status(404).json({
        message: "Service not found or unavailable."
      });
    }

    return res.status(200).json({ service });
  } catch (error) {
    return res.status(400).json({
      message: "Invalid service ID."
    });
  }
});

// ADMIN: View all services, including inactive ones
router.get("/admin/all", protect, adminOnly, getAllServices);

// ADMIN: Add a service
router.post(
  "/",
  protect,
  adminOnly,
  uploadServiceImage.single("image"),
  createService
);

// ADMIN: Update a service
router.put(
  "/:id",
  protect,
  adminOnly,
  uploadServiceImage.single("image"),
  updateService
);

// ADMIN: Delete a service
router.delete("/:id", protect, adminOnly, deleteService);

export default router;
