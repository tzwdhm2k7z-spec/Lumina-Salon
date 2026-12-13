
import Service from "../models/Service.js";

// CREATE: Add a new service
const createService = async (req, res) => {
  try {
    const {
      name,
      category,
      description,
      duration,
      price,
      styles,
      availability,
      status,
      image
    } = req.body;

    // Validate required fields
    if (
      !name?.trim() ||
      !category?.trim() ||
      !description?.trim() ||
      duration === undefined ||
      price === undefined
    ) {
      return res.status(400).json({
        message: "Please complete all required fields."
      });
    }

    // Convert numeric values
    const serviceDuration = Number(duration);
    const servicePrice = Number(price);

    // Validate duration and price
    if (
      !Number.isInteger(serviceDuration) ||
      serviceDuration <= 0
    ) {
      return res.status(400).json({
        message: "Duration must be a positive whole number."
      });
    }

    if (
      !Number.isFinite(servicePrice) ||
      servicePrice < 0
    ) {
      return res.status(400).json({
        message: "Price must be a valid non-negative number."
      });
    }

    // Validate availability
    if (
      availability !== undefined &&
      typeof availability !== "boolean" &&
      availability !== "true" &&
      availability !== "false"
    ) {
      return res.status(400).json({
        message: "Availability must be true or false."
      });
    }

    // Validate status
    if (
      status &&
      !["Active", "Inactive"].includes(status)
    ) {
      return res.status(400).json({
        message: "Invalid service status."
      });
    }

    // Parse styles if sent as JSON string
    let parsedStyles = styles;

    if (typeof styles === "string") {
      try {
        parsedStyles = JSON.parse(styles);
      } catch {
        return res.status(400).json({
          message: "Invalid styles data."
        });
      }
    }

    // Validate styles
    if (
      parsedStyles !== undefined &&
      !Array.isArray(parsedStyles)
    ) {
      return res.status(400).json({
        message: "Styles must be an array."
      });
    }

    if (parsedStyles) {
      for (const style of parsedStyles) {
        if (
          !style.name?.trim() ||
          !Number.isFinite(Number(style.price)) ||
          Number(style.price) < 0 ||
          !Number.isInteger(Number(style.duration)) ||
          Number(style.duration) <= 0
        ) {
          return res.status(400).json({
            message: "Each style needs a name, valid price and duration."
          });
        }
      }
    }

    // Check for duplicate service name
    const existingService = await Service.findOne({
      name: name.trim()
    });

    if (existingService) {
      return res.status(409).json({
        message: "This service already exists."
      });
    }

    // Process styles
    const processedStyles = (parsedStyles || []).map((style) => ({
      name: style.name.trim(),
      description: style.description || "",
      price: Number(style.price),
      duration: Number(style.duration),
      image: style.image || ""
    }));

    // Get uploaded image path
    const imagePath = req.file
      ? `/uploads/services/${req.file.filename}`
      : image || "";

    const service = await Service.create({
      name: name.trim(),
      category: category.trim(),
      description: description.trim(),
      duration: serviceDuration,
      price: servicePrice,
      styles: processedStyles,
      availability:
        availability === undefined
          ? true
          : availability === true || availability === "true",
      status: status || "Active",
      image: imagePath
    });

    return res.status(201).json({
      message: "Service added successfully.",
      service
    });

  } catch (error) {
    console.error("Create service error:", error);

    return res.status(500).json({
      message: "Unable to add service."
    });
  }
};


// READ: Get all services
const getAllServices = async (req, res) => {
  try {
    const services = await Service.find().sort({
      createdAt: -1
    });

    return res.status(200).json({
      count: services.length,
      services
    });

  } catch (error) {
    console.error("Get services error:", error);

    return res.status(500).json({
      message: "Unable to retrieve services."
    });
  }
};


// READ: Get one service
const getServiceById = async (req, res) => {
  try {
    const service = await Service.findById(req.params.id);

    if (!service) {
      return res.status(404).json({
        message: "Service not found."
      });
    }

    return res.status(200).json({ service });

  } catch (error) {
    return res.status(400).json({
      message: "Invalid service ID."
    });
  }
};


// UPDATE: Edit a service or change its status
const updateService = async (req, res) => {
  try {
    const service = await Service.findById(req.params.id);

    if (!service) {
      return res.status(404).json({
        message: "Service not found."
      });
    }

    const {
      name,
      category,
      description,
      duration,
      price,
      styles,
      availability,
      status,
      image
    } = req.body;

    // Validate status
    if (
      status !== undefined &&
      !["Active", "Inactive"].includes(status)
    ) {
      return res.status(400).json({
        message: "Invalid service status."
      });
    }

    // Validate availability
    if (
      availability !== undefined &&
      availability !== true &&
      availability !== false &&
      availability !== "true" &&
      availability !== "false"
    ) {
      return res.status(400).json({
        message: "Availability must be true or false."
      });
    }

    // Update name
    if (name !== undefined) {
      if (!name.trim()) {
        return res.status(400).json({
          message: "Service name is required."
        });
      }

      const duplicateService = await Service.findOne({
        name: name.trim(),
        _id: { $ne: service._id }
      });

      if (duplicateService) {
        return res.status(409).json({
          message: "Another service already uses this name."
        });
      }

      service.name = name.trim();
    }

    // Update category
    if (category !== undefined) {
      if (!category.trim()) {
        return res.status(400).json({
          message: "Category is required."
        });
      }

      service.category = category.trim();
    }

    // Update description
    if (description !== undefined) {
      service.description = description.trim();
    }

    // Update duration
    if (duration !== undefined) {
      const serviceDuration = Number(duration);

      if (!Number.isInteger(serviceDuration) || serviceDuration <= 0) {
        return res.status(400).json({
          message: "Duration must be a positive whole number."
        });
      }

      service.duration = serviceDuration;
    }

    // Update price
    if (price !== undefined) {
      const servicePrice = Number(price);

      if (!Number.isFinite(servicePrice) || servicePrice < 0) {
        return res.status(400).json({
          message: "Price must be a valid non-negative number."
        });
      }

      service.price = servicePrice;
    }

    // Update styles
    if (styles !== undefined) {
      let parsedStyles = styles;

      if (typeof styles === "string") {
        try {
          parsedStyles = JSON.parse(styles);
        } catch {
          return res.status(400).json({
            message: "Invalid styles data."
          });
        }
      }

      if (!Array.isArray(parsedStyles)) {
        return res.status(400).json({
          message: "Styles must be an array."
        });
      }

      const processedStyles = parsedStyles.map((style) => ({
        name: style.name?.trim(),
        description: style.description || "",
        price: Number(style.price),
        duration: Number(style.duration),
        image: style.image || ""
      }));

      for (const style of processedStyles) {
        if (
          !style.name ||
          !Number.isFinite(style.price) ||
          style.price < 0 ||
          !Number.isInteger(style.duration) ||
          style.duration <= 0
        ) {
          return res.status(400).json({
            message: "Each style needs a name, valid price and duration."
          });
        }
      }

      service.styles = processedStyles;
    }

    // Update image only when a new image is uploaded or sent
    if (req.file) {
      service.image = `/uploads/services/${req.file.filename}`;
    } else if (image !== undefined) {
      service.image = image;
    }

    // Update availability
    if (availability !== undefined) {
      service.availability =
        availability === true || availability === "true";
    }

    // Update status
    if (status !== undefined) {
      service.status = status;
    }

    await service.save();

    return res.status(200).json({
      message: "Service updated successfully.",
      service
    });

  } catch (error) {
    console.error("Update service error:", error);

    return res.status(500).json({
      message: "Unable to update service."
    });
  }
};


// DELETE: Remove a service
const deleteService = async (req, res) => {
  try {
    const service = await Service.findById(req.params.id);

    if (!service) {
      return res.status(404).json({
        message: "Service not found."
      });
    }

    // Prevent deleting a service used by existing appointments
    const Appointment = (await import("../models/Appointment.js")).default;

    const existingAppointments = await Appointment.exists({
      serviceId: service._id
    });

    if (existingAppointments) {
      return res.status(409).json({
        message: "This service has appointment records. Set it to Inactive instead."
      });
    }

    await Service.findByIdAndDelete(req.params.id);

    return res.status(200).json({
      message: "Service deleted successfully."
    });

  } catch (error) {
    console.error("Delete service error:", error);

    return res.status(400).json({
      message: "Unable to delete service."
    });
  }
};


export {
  createService,
  getAllServices,
  getServiceById,
  updateService,
  deleteService
};
