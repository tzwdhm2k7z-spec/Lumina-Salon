
import mongoose from "mongoose";

// Styles available under each service
const styleSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },

  description: {
    type: String,
    default: ""
  },

  price: {
    type: Number,
    required: true,
    min: 0
  },

  duration: {
    type: Number,
    required: true
  },

  image: {
    type: String,
    default: ""
  }
});

const serviceSchema = new mongoose.Schema({

  name: {
    type: String,
    required: true,
    trim: true
  },

  category: {
    type: String,
    required: true
  },

  description: {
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

  styles: {
    type: [styleSchema],
    default: []
  },

  availability: {
    type: Boolean,
    default: true
  },

  status: {
    type: String,
    enum: ["Active", "Inactive"],
    default: "Active"
  },

  image: {
    type: String,
    default: ""
  }

}, { timestamps: true });

const Service = mongoose.model(
  "Service",
  serviceSchema,
  `${process.env.STUDENT_ID}_services`
);

export default Service;
