
import Customer from "../models/Customer.js";
import mongoose from "mongoose";

// Get customer's loyalty points and history
const getLoyaltyDetails = async (req, res) => {
  try {
    const customerId = req.params.customerId;

    // Customers can only view their own loyalty details
    if (
      req.user.role !== "admin" &&
      req.user._id.toString() !== customerId
    ) {
      return res.status(403).json({
        message: "You are not allowed to view these loyalty details."
      });
    }

    if (!mongoose.Types.ObjectId.isValid(customerId)) {
      return res.status(400).json({
        message: "Invalid customer ID."
      });
    }

    const customer = await Customer.findById(customerId)
      .select("name loyaltyPoints loyaltyHistory");

    if (!customer) {
      return res.status(404).json({
        message: "Customer not found."
      });
    }

    const history = [...(customer.loyaltyHistory || [])].sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    );

    res.status(200).json({
      customerName: customer.name,
      loyaltyPoints: customer.loyaltyPoints || 0,
      rewards: [
        { points: 10, discount: 2 },
        { points: 15, discount: 3 },
        { points: 20, discount: 5 }
      ],
      history
    });

  } catch (error) {
    console.error("Get loyalty details error:", error);

    res.status(500).json({
      message: "Unable to load loyalty details."
    });
  }
};

export {
  getLoyaltyDetails
};
