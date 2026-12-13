
import Staff from "../models/Staff.js";

// CREATE: Add a new staff member
const createStaff = async (req, res) => {
  try {
    const {
      name,
      email,
      phone,
      position,
      specialization,
      experience,
      employmentType,
      photo,
      status
    } = req.body;

    // Validate required fields
    if (
      !name?.trim() ||
      !email?.trim() ||
      !phone?.trim() ||
      !position?.trim() ||
      !specialization?.trim() ||
      experience === undefined ||
      !employmentType
    ) {
      return res.status(400).json({
        message: "Please complete all required fields."
      });
    }

    // Validate email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email)) {
      return res.status(400).json({
        message: "Please enter a valid email address."
      });
    }

    // Validate Omani phone number
    if (!/^[79]\d{7}$/.test(phone)) {
      return res.status(400).json({
        message: "Phone must contain 8 digits starting with 7 or 9."
      });
    }

    // Validate experience
    if (
      !Number.isInteger(Number(experience)) ||
      Number(experience) < 0
    ) {
      return res.status(400).json({
        message: "Experience must be a non-negative whole number."
      });
    }

    // Validate employment type
    const allowedTypes = ["Full-time", "Part-time", "Contract"];

    if (!allowedTypes.includes(employmentType)) {
      return res.status(400).json({
        message: "Invalid employment type."
      });
    }

    // Check duplicate email
    const existingStaff = await Staff.findOne({
      email: email.trim().toLowerCase()
    });

    if (existingStaff) {
      return res.status(409).json({
        message: "A staff member with this email already exists."
      });
    }

    // Save staff member
    const staff = await Staff.create({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone,
      position: position.trim(),
      specialization: specialization.trim(),
      experience: Number(experience),
      employmentType,
      photo: photo || "",
      status: status || "Active"
    });

    return res.status(201).json({
      message: "Staff member added successfully.",
      staff
    });

  } catch (error) {
    console.error("Create staff error:", error);

    return res.status(500).json({
      message: "Unable to add staff member."
    });
  }
};


// READ: Get all staff members
const getAllStaff = async (req, res) => {
  try {
    const staff = await Staff.find().sort({ createdAt: -1 });

    return res.status(200).json({
      count: staff.length,
      staff
    });

  } catch (error) {
    console.error("Get staff error:", error);

    return res.status(500).json({
      message: "Unable to retrieve staff members."
    });
  }
};


// READ: Get one staff member
const getStaffById = async (req, res) => {
  try {
    const staff = await Staff.findById(req.params.id);

    if (!staff) {
      return res.status(404).json({
        message: "Staff member not found."
      });
    }

    return res.status(200).json({ staff });

  } catch (error) {
    return res.status(400).json({
      message: "Invalid staff ID."
    });
  }
};


// UPDATE: Edit staff information
const updateStaff = async (req, res) => {
  try {
    const {
      name,
      email,
      phone,
      position,
      specialization,
      experience,
      employmentType,
      photo,
      status
    } = req.body;

    if (
      !name?.trim() ||
      !email?.trim() ||
      !phone?.trim() ||
      !position?.trim() ||
      !specialization?.trim() ||
      experience === undefined ||
      !employmentType
    ) {
      return res.status(400).json({
        message: "Please complete all required fields."
      });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({
        message: "Please enter a valid email address."
      });
    }

    if (!/^[79]\d{7}$/.test(phone)) {
      return res.status(400).json({
        message: "Invalid Omani phone number."
      });
    }

    if (
      !Number.isInteger(Number(experience)) ||
      Number(experience) < 0
    ) {
      return res.status(400).json({
        message: "Experience must be a non-negative whole number."
      });
    }

    if (!["Full-time", "Part-time", "Contract"].includes(employmentType)) {
      return res.status(400).json({
        message: "Invalid employment type."
      });
    }

    if (status && !["Active", "Inactive"].includes(status)) {
      return res.status(400).json({
        message: "Invalid staff status."
      });
    }

    const staff = await Staff.findById(req.params.id);

    if (!staff) {
      return res.status(404).json({
        message: "Staff member not found."
      });
    }

    // Check whether another staff member uses this email
    const duplicateEmail = await Staff.findOne({
      email: email.trim().toLowerCase(),
      _id: { $ne: staff._id }
    });

    if (duplicateEmail) {
      return res.status(409).json({
        message: "This email is already used by another staff member."
      });
    }

    staff.name = name.trim();
    staff.email = email.trim().toLowerCase();
    staff.phone = phone;
    staff.position = position.trim();
    staff.specialization = specialization.trim();
    staff.experience = Number(experience);
    staff.employmentType = employmentType;
    staff.photo = photo || "";
    
    if (status) {
      staff.status = status;
    }

    await staff.save();

    return res.status(200).json({
      message: "Staff member updated successfully.",
      staff
    });

  } catch (error) {
    console.error("Update staff error:", error);

    return res.status(500).json({
      message: "Unable to update staff member."
    });
  }
};


// DELETE: Remove a staff member
const deleteStaff = async (req, res) => {
  try {
    const staff = await Staff.findById(req.params.id);

    if (!staff) {
      return res.status(404).json({
        message: "Staff member not found."
      });
    }

    await Staff.findByIdAndDelete(req.params.id);

    return res.status(200).json({
      message: "Staff member deleted successfully."
    });

  } catch (error) {
    return res.status(400).json({
      message: "Unable to delete staff member."
    });
  }
};


export {
  createStaff,
  getAllStaff,
  getStaffById,
  updateStaff,
  deleteStaff
};
