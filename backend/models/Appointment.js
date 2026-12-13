
import mongoose from "mongoose";

const appointmentSchema = new mongoose.Schema({
  customerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Customer",
    required: true
  },

  serviceId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Service",
    required: true
  },

  styleId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true
  },

  styleName: {
    type: String,
    required: true
  },

  stylist: {
    type: String,
    required: true
  },

  appointmentDate: {
    type: Date,
    required: true
  },

  appointmentTime: {
    type: String,
    required: true
  },

  duration: {
    type: Number,
    required: true
  },

  price: {
    type: Number,
    required: true,
    min: 0
  },

  // Loyalty discount information
  pointsRedeemed: {
    type: Number,
    default: 0,
    min: 0
  },

  discountAmount: {
    type: Number,
    default: 0,
    min: 0
  },

  totalAmount: {
    type: Number,
    required: true,
    min: 0
  },

  // Payment information
  paymentMethod: {
    type: String,
    enum: ["Card", "Cash"],
    required: true
  },

  paymentStatus: {
    type: String,
    enum: ["Pending", "Paid", "Failed"],
    default: "Pending"
  },

  // Prevent awarding points more than once
  loyaltyPointsAwarded: {
    type: Boolean,
    default: false
  },

  status: {
    type: String,
    enum: ["Upcoming", "Completed", "Cancelled"],
    default: "Upcoming"
  }

}, { timestamps: true });

const Appointment = mongoose.model(
  "Appointment",
  appointmentSchema,
  `${process.env.STUDENT_ID}_appointments`
);

export default Appointment;
