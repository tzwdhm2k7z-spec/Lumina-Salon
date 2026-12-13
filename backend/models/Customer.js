
import mongoose from "mongoose";

const loyaltyHistorySchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ["Earned", "Redeemed", "Refunded"],
    required: true
  },

  points: {
    type: Number,
    required: true
  },

  description: {
    type: String,
    required: true
  },

  appointmentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Appointment",
    default: null
  },

  createdAt: {
    type: Date,
    default: Date.now
  }
});

const customerSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },

  email: {
    type: String,
    required: true,
    unique: true
  },

  phone: {
    type: String,
    required: true
  },

  profilePicture: {
    type: String,
    default: ""
  },

  password: {
    type: String,
    required: true
  },

  role: {
    type: String,
    default: "customer"
  },

  loyaltyPoints: {
    type: Number,
    default: 0
  },

  // Record of points earned, redeemed and refunded
  loyaltyHistory: {
    type: [loyaltyHistorySchema],
    default: []
  },

  resetPasswordToken: {
    type: String,
    default: null
  },

  resetPasswordExpires: {
    type: Date,
    default: null
  }

}, { timestamps: true });

const Customer = mongoose.model(
  "Customer",
  customerSchema,
  `${process.env.STUDENT_ID}_customers`
);

export default Customer;
