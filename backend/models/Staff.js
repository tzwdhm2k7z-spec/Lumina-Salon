
import mongoose from "mongoose";

const staffSchema = new mongoose.Schema(
  {
    // Staff personal information
    name: {
      type: String,
      required: true,
      trim: true
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },

    phone: {
      type: String,
      required: true,
      trim: true
    },

    // Staff professional information
    position: {
      type: String,
      required: true,
      trim: true
    },

    specialization: {
      type: String,
      required: true,
      trim: true
    },

    experience: {
      type: Number,
      required: true,
      min: 0
    },

    employmentType: {
      type: String,
      enum: ["Full-time", "Part-time", "Contract"],
      required: true
    },

    photo: {
      type: String,
      default: ""
    },

    status: {
      type: String,
      enum: ["Active", "Inactive"],
      default: "Active"
    }
  },
  {
    timestamps: true
  }
);

const Staff = mongoose.model(
  "Staff",
  staffSchema,
  `${process.env.STUDENT_ID}_staff`
);

export default Staff;
