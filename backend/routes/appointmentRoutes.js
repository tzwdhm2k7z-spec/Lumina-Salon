
import express from "express";

import {
  createAppointment,
  getCustomerAppointments,
  updateAppointmentStatus,
  rescheduleAppointment
} from "../controllers/appointmentController.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// Create appointment - logged-in customer
router.post("/", protect, createAppointment);

// Get customer appointments - logged-in user
router.get("/customer/:customerId", protect, getCustomerAppointments);

// Update appointment status and payment - admin only
router.put("/:id/status", protect, updateAppointmentStatus);

// Reschedule appointment - logged-in user
router.put("/:id/reschedule", protect, rescheduleAppointment);

export default router;
