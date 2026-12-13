import Customer from "../models/Customer.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";

// Create a JWT token
const generateToken = (customer) => {
  return jwt.sign(
    {
      id: customer._id,
      role: customer.role
    },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
};

// Format customer data returned to the frontend
const customerResponse = (customer) => ({
  id: customer._id,
  name: customer.name,
  email: customer.email,
  phone: customer.phone,
  role: customer.role,
  profilePicture: customer.profilePicture || "",
  loyaltyPoints: customer.loyaltyPoints || 0
});

// Check that the logged-in customer owns the profile,
// or is an admin.
const canAccessCustomer = (req, customerId) => {
  const loggedInId = req.user?._id || req.user?.id;

  return (
    loggedInId?.toString() === customerId.toString() ||
    req.user?.role === "admin"
  );
};

// REGISTER CUSTOMER
export const createCustomer = async (req, res) => {
  try {
    const { name, email, phone, password } = req.body;

    if (!name || !email || !phone || !password) {
      return res.status(400).json({
        message: "Please complete all required fields."
      });
    }

    if (!/^[79]\d{7}$/.test(phone)) {
      return res.status(400).json({
        message: "Please enter a valid Omani phone number."
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        message: "Password must be at least 6 characters."
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingCustomer = await Customer.findOne({
      email: normalizedEmail
    });

    if (existingCustomer) {
      return res.status(409).json({
        message: "This email is already registered."
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const customer = await Customer.create({
      name: name.trim(),
      email: normalizedEmail,
      phone,
      password: hashedPassword
    });

    const token = generateToken(customer);

    return res.status(201).json({
      message: "Account created successfully.",
      token,
      customer: customerResponse(customer)
    });
  } catch (error) {
    console.error("Register customer error:", error);

    return res.status(500).json({
      message: "Unable to create account."
    });
  }
};

// LOGIN CUSTOMER
export const loginCustomer = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required."
      });
    }

    const customer = await Customer.findOne({
      email: email.trim().toLowerCase()
    });

    if (!customer) {
      return res.status(401).json({
        message: "Invalid email or password."
      });
    }

    const passwordMatches = await bcrypt.compare(
      password,
      customer.password
    );

    if (!passwordMatches) {
      return res.status(401).json({
        message: "Invalid email or password."
      });
    }

    const token = generateToken(customer);

    return res.status(200).json({
      message: "Login successful.",
      token,
      customer: customerResponse(customer)
    });
  } catch (error) {
    console.error("Login customer error:", error);

    return res.status(500).json({
      message: "Unable to login."
    });
  }
};

// GET CUSTOMER PROFILE
export const getCustomerProfile = async (req, res) => {
  try {
    const customer = await Customer.findById(req.params.id)
      .select("-password -resetPasswordToken -resetPasswordExpires");

    if (!customer) {
      return res.status(404).json({
        message: "Customer not found."
      });
    }

    if (req.user && !canAccessCustomer(req, customer._id)) {
      return res.status(403).json({
        message: "You are not allowed to view this profile."
      });
    }

    return res.status(200).json({
      customer: customerResponse(customer)
    });
  } catch (error) {
    console.error("Get customer profile error:", error);

    return res.status(500).json({
      message: "Unable to load your profile."
    });
  }
};

// UPDATE CUSTOMER NAME AND PHONE
// Email is intentionally not accepted or changed here.
export const updateCustomerProfile = async (req, res) => {
  try {
    const customer = await Customer.findById(req.params.id);

    if (!customer) {
      return res.status(404).json({
        message: "Customer not found."
      });
    }

    if (!req.user || !canAccessCustomer(req, customer._id)) {
      return res.status(403).json({
        message: "You are not allowed to update this profile."
      });
    }

    const { name, phone } = req.body;

    if (!name || !name.trim() || !phone) {
      return res.status(400).json({
        message: "Name and phone are required."
      });
    }

    if (!/^[79]\d{7}$/.test(phone)) {
      return res.status(400).json({
        message: "Please enter a valid Omani phone number."
      });
    }

    customer.name = name.trim();
    customer.phone = phone;

    await customer.save();

    return res.status(200).json({
      message: "Profile updated successfully.",
      customer: customerResponse(customer)
    });
  } catch (error) {
    console.error("Update profile error:", error);

    return res.status(500).json({
      message: "Unable to update your profile."
    });
  }
};

// UPLOAD CUSTOMER PROFILE PICTURE
export const uploadCustomerProfilePicture = async (req, res) => {
  try {
    const customer = await Customer.findById(req.params.id);

    if (!customer) {
      return res.status(404).json({
        message: "Customer not found."
      });
    }

    if (!req.user || !canAccessCustomer(req, customer._id)) {
      return res.status(403).json({
        message: "You are not allowed to update this profile."
      });
    }

    if (!req.file) {
      return res.status(400).json({
        message: "Please select a picture."
      });
    }

    customer.profilePicture =
      `/uploads/customers/${req.file.filename}`;

    await customer.save();

    return res.status(200).json({
      message: "Profile picture uploaded successfully.",
      customer: customerResponse(customer)
    });
  } catch (error) {
    console.error("Upload picture error:", error);

    return res.status(500).json({
      message: "Unable to upload profile picture."
    });
  }
};

// FORGOT PASSWORD
export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        message: "Please enter your email address."
      });
    }

    const customer = await Customer.findOne({
      email: email.trim().toLowerCase()
    });

    if (!customer) {
      return res.status(404).json({
        message: "Customer with this email was not found."
      });
    }

    const resetToken = crypto.randomBytes(32).toString("hex");

    customer.resetPasswordToken = crypto
      .createHash("sha256")
      .update(resetToken)
      .digest("hex");

    customer.resetPasswordExpires = Date.now() + 15 * 60 * 1000;

    await customer.save();

    // Development reset link (shown in the backend terminal)
    const resetLink =
      `http://localhost:5173/reset-password/${resetToken}`;

    console.log("Password reset link:", resetLink);

    return res.status(200).json({
      message: "Password reset link generated. Check the backend terminal."
    });
  } catch (error) {
    console.error("Forgot password error:", error);

    return res.status(500).json({
      message: "Unable to process your request."
    });
  }
};

// RESET PASSWORD
export const resetPassword = async (req, res) => {
  try {
    const { token } = req.params;
    const { password } = req.body;

    if (!password || password.length < 6) {
      return res.status(400).json({
        message: "Password must be at least 6 characters."
      });
    }

    const hashedToken = crypto
      .createHash("sha256")
      .update(token)
      .digest("hex");

    const customer = await Customer.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: Date.now() }
    });

    if (!customer) {
      return res.status(400).json({
        message: "Password reset link is invalid or has expired."
      });
    }

    customer.password = await bcrypt.hash(password, 10);
    customer.resetPasswordToken = undefined;
    customer.resetPasswordExpires = undefined;

    await customer.save();

    return res.status(200).json({
      message: "Password reset successfully."
    });
  } catch (error) {
    console.error("Reset password error:", error);

    return res.status(500).json({
      message: "Unable to reset password."
    });
  }
};