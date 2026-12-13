
import Customer from "../models/Customer.js";
import Appointment from "../models/Appointment.js";

// Get all customers
const getAllCustomers = async (req, res) => {
  try {
    const customers = await Customer.find({ role: "customer" })
      .select("-password -resetPasswordToken -resetPasswordExpires")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      count: customers.length,
      customers
    });
  } catch (error) {
    console.error("Get customers error:", error);
    return res.status(500).json({
      message: "Unable to retrieve customers."
    });
  }
};

// Get one customer and appointment history
const getCustomerById = async (req, res) => {
  try {
    const customer = await Customer.findOne({
      _id: req.params.id,
      role: "customer"
    }).select("-password -resetPasswordToken -resetPasswordExpires");

    if (!customer) {
      return res.status(404).json({
        message: "Customer not found."
      });
    }

    const appointments = await Appointment.find({
      customerId: customer._id
    })
      .populate("serviceId", "name category")
      .sort({ appointmentDate: -1, appointmentTime: -1 });

    return res.status(200).json({
      customer,
      appointments
    });
  } catch (error) {
    return res.status(400).json({
      message: "Invalid customer ID."
    });
  }
};

// Update customer information
const updateCustomerByAdmin = async (req, res) => {
  try {
    const { name, email, phone, loyaltyPoints } = req.body;

    if (!name || !email || !phone) {
      return res.status(400).json({
        message: "Name, email, and phone are required."
      });
    }

    const cleanEmail = email.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({
        message: "Please enter a valid email address."
      });
    }

    if (!/^[79]\d{7}$/.test(phone)) {
      return res.status(400).json({
        message: "Please enter a valid 8-digit Oman phone number."
      });
    }

    if (
      loyaltyPoints !== undefined &&
      (!Number.isInteger(Number(loyaltyPoints)) ||
        Number(loyaltyPoints) < 0)
    ) {
      return res.status(400).json({
        message: "Loyalty points must be a non-negative whole number."
      });
    }

    const duplicateEmail = await Customer.findOne({
      email: cleanEmail,
      _id: { $ne: req.params.id }
    });

    if (duplicateEmail) {
      return res.status(409).json({
        message: "This email is already registered."
      });
    }

    const customer = await Customer.findOneAndUpdate(
      {
        _id: req.params.id,
        role: "customer"
      },
      {
        name: name.trim(),
        email: cleanEmail,
        phone,
        ...(loyaltyPoints !== undefined && {
          loyaltyPoints: Number(loyaltyPoints)
        })
      },
      {
        new: true,
        runValidators: true
      }
    ).select("-password -resetPasswordToken -resetPasswordExpires");

    if (!customer) {
      return res.status(404).json({
        message: "Customer not found."
      });
    }

    return res.status(200).json({
      message: "Customer updated successfully.",
      customer
    });
  } catch (error) {
    console.error("Update customer error:", error);
    return res.status(500).json({
      message: "Unable to update customer."
    });
  }
};

// Delete customer
const deleteCustomer = async (req, res) => {
  try {
    const customer = await Customer.findOneAndDelete({
      _id: req.params.id,
      role: "customer"
    });

    if (!customer) {
      return res.status(404).json({
        message: "Customer not found."
      });
    }

    return res.status(200).json({
      message: "Customer deleted successfully."
    });
  } catch (error) {
    return res.status(400).json({
      message: "Unable to delete customer. Check the customer ID."
    });
  }
};

export {
  getAllCustomers,
  getCustomerById,
  updateCustomerByAdmin,
  deleteCustomer
};
