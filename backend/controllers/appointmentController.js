
import Appointment from "../models/Appointment.js";
import Service from "../models/Service.js";
import Customer from "../models/Customer.js";
import mongoose from "mongoose";

// Get today's date in Oman
const getOmanDate = () => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Muscat",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(new Date());

  const year = parts.find((part) => part.type === "year").value;
  const month = parts.find((part) => part.type === "month").value;
  const day = parts.find((part) => part.type === "day").value;

  return `${year}-${month}-${day}`;
};

// Get tomorrow's date in Oman
const getTomorrowOmanDate = () => {
  const [year, month, day] = getOmanDate().split("-").map(Number);
  const tomorrow = new Date(Date.UTC(year, month - 1, day + 1));

  return tomorrow.toISOString().split("T")[0];
};

// Validate appointment date
const validateAppointmentDate = (appointmentDate) => {
  if (
    typeof appointmentDate !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(appointmentDate)
  ) {
    return null;
  }

  const [year, month, day] = appointmentDate.split("-").map(Number);
  const selectedDate = new Date(Date.UTC(year, month - 1, day));

  if (
    selectedDate.getUTCFullYear() !== year ||
    selectedDate.getUTCMonth() !== month - 1 ||
    selectedDate.getUTCDate() !== day
  ) {
    return null;
  }

  if (appointmentDate < getTomorrowOmanDate()) {
    return null;
  }

  return selectedDate;
};

// Convert appointment date and time to its actual end timestamp.
// Appointment times are interpreted as Oman local time (UTC+4).
const getAppointmentEndTime = (appointment) => {
  if (!appointment.appointmentDate || !appointment.appointmentTime) {
    return null;
  }

  const dateParts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Muscat",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(new Date(appointment.appointmentDate));

  const year = Number(dateParts.find((p) => p.type === "year").value);
  const month = Number(dateParts.find((p) => p.type === "month").value);
  const day = Number(dateParts.find((p) => p.type === "day").value);

  const match = String(appointment.appointmentTime)
    .trim()
    .match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);

  if (!match) return null;

  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  const period = match[3]?.toUpperCase();

  if (period === "PM" && hours !== 12) hours += 12;
  if (period === "AM" && hours === 12) hours = 0;

  if (
    hours < 0 || hours > 23 ||
    minutes < 0 || minutes > 59 ||
    !Number.isFinite(appointment.duration) ||
    appointment.duration < 0
  ) {
    return null;
  }

  // Oman is UTC+4. Convert the local appointment time to UTC.
  const startTimeUTC = Date.UTC(
    year,
    month - 1,
    day,
    hours - 4,
    minutes
  );

  return startTimeUTC + appointment.duration * 60 * 1000;
};

// Award one loyalty point only once for a completed, paid appointment.
const awardLoyaltyPoint = async (appointment) => {
  if (!appointment || appointment.status !== "Completed") {
    return;
  }

  // Prevent awarding more than one point for the same appointment
  const rewarded = await Appointment.findOneAndUpdate(
    {
      _id: appointment._id,
      loyaltyPointsAwarded: { $ne: true }
    },
    {
      $set: { loyaltyPointsAwarded: true }
    },
    { new: true }
  );

  if (rewarded) {
    await Customer.findByIdAndUpdate(appointment.customerId, {
      $inc: { loyaltyPoints: 1 },
      $push: {
        loyaltyHistory: {
          type: "Earned",
          points: 1,
          description: "Earned 1 point for completing an appointment.",
          appointmentId: appointment._id
        }
      }
    });
  }
};

// Automatically complete appointments whose scheduled end time has passed.
const completePastAppointments = async (customerId) => {
  const query = {
    status: "Upcoming"
  };

  if (customerId) {
    query.customerId = customerId;
  }

  const upcomingAppointments = await Appointment.find(query);
  const now = Date.now();

  for (const appointment of upcomingAppointments) {
    const endTime = getAppointmentEndTime(appointment);

    if (endTime !== null && endTime <= now) {
      // Update only if it is still Upcoming.
      const completedAppointment = await Appointment.findOneAndUpdate(
        {
          _id: appointment._id,
          status: "Upcoming"
        },
        {
          $set: { status: "Completed" }
        },
        {
          new: true,
          runValidators: false
        }
      );

      // Award a point only if the appointment is paid.
      if (completedAppointment) {
        await awardLoyaltyPoint(completedAppointment);
      }
    }
  }
};

// Loyalty reward discounts
const rewardDiscounts = {
  10: 2,
  15: 3,
  20: 5
};

// Create a new appointment
const createAppointment = async (req, res) => {
  const {
    serviceId,
    styleId,
    stylist,
    appointmentDate,
    appointmentTime,
    paymentMethod,
    pointsToUse
  } = req.body;

  try {
    const customerId = req.user._id;

    if (
      !serviceId ||
      !styleId ||
      !stylist ||
      !appointmentDate ||
      !appointmentTime ||
      !paymentMethod
    ) {
      return res.status(400).json({
        message: "Please complete all booking details."
      });
    }

    if (!["Card", "Cash"].includes(paymentMethod)) {
      return res.status(400).json({
        message: "Invalid payment method."
      });
    }

    if (
      !mongoose.Types.ObjectId.isValid(serviceId) ||
      !mongoose.Types.ObjectId.isValid(styleId)
    ) {
      return res.status(400).json({
        message: "Invalid service or style ID."
      });
    }

    const selectedDate = validateAppointmentDate(appointmentDate);

    if (!selectedDate) {
      return res.status(400).json({
        message: "Please choose an appointment date from tomorrow onwards."
      });
    }

    const customer = await Customer.findById(customerId);

    if (!customer || customer.role !== "customer") {
      return res.status(404).json({
        message: "Customer not found."
      });
    }

    const service = await Service.findById(serviceId);

    if (!service) {
      return res.status(404).json({
        message: "Service not found."
      });
    }

    if (!service.availability || service.status !== "Active") {
      return res.status(400).json({
        message: "This service is currently unavailable."
      });
    }

    const selectedStyle = service.styles.id(styleId);

    if (!selectedStyle) {
      return res.status(404).json({
        message: "Selected style not found."
      });
    }

    const existingAppointment = await Appointment.findOne({
      stylist,
      appointmentDate: selectedDate,
      appointmentTime,
      status: "Upcoming"
    });

    if (existingAppointment) {
      return res.status(400).json({
        message: "This stylist is already booked at this time."
      });
    }

    const currentPoints = customer.loyaltyPoints || 0;
    const requestedPoints = Number(pointsToUse || 0);

    if (
      !Number.isInteger(requestedPoints) ||
      ![0, 10, 15, 20].includes(requestedPoints)
    ) {
      return res.status(400).json({
        message: "Invalid loyalty reward."
      });
    }

    if (requestedPoints > currentPoints) {
      return res.status(400).json({
        message: "You do not have enough loyalty points."
      });
    }

    const pointsRedeemed = requestedPoints;
    const discountAmount = rewardDiscounts[pointsRedeemed] || 0;
    const price = selectedStyle.price;
    const totalAmount = Math.max(0, price - discountAmount);

    const paymentStatus =
      paymentMethod === "Card" ? "Paid" : "Pending";

    const appointment = await Appointment.create({
      customerId,
      serviceId,
      styleId,
      styleName: selectedStyle.name,
      stylist,
      appointmentDate: selectedDate,
      appointmentTime,
      duration: selectedStyle.duration,
      price,
      pointsRedeemed,
      discountAmount,
      totalAmount,
      paymentMethod,
      paymentStatus
    });

    if (pointsRedeemed > 0) {
      const updatedPoints = await Customer.findOneAndUpdate(
        {
          _id: customerId,
          loyaltyPoints: { $gte: pointsRedeemed }
        },
        {
          $inc: {
            loyaltyPoints: -pointsRedeemed
          },
          $push: {
            loyaltyHistory: {
              type: "Redeemed",
              points: pointsRedeemed,
              description: `Redeemed ${pointsRedeemed} points for ${discountAmount} OMR discount.`,
              appointmentId: appointment._id
            }
          }
        },
        { new: true }
      );

      if (!updatedPoints) {
        await Appointment.findByIdAndDelete(appointment._id);

        return res.status(400).json({
          message: "You do not have enough loyalty points."
        });
      }
    }

    const updatedCustomer = await Customer.findById(customerId);

    return res.status(201).json({
      message: "Appointment booked successfully.",
      appointment,
      loyalty: {
        pointsUsed: pointsRedeemed,
        discountAmount,
        remainingPoints: updatedCustomer.loyaltyPoints
      }
    });
  } catch (error) {
    console.error("Create appointment error:", error);

    return res.status(500).json({
      message: error.message
    });
  }
};

// Get appointments for one customer
const getCustomerAppointments = async (req, res) => {
  try {
    const requestedCustomerId = req.params.customerId;

    if (
      req.user.role !== "admin" &&
      req.user._id.toString() !== requestedCustomerId
    ) {
      return res.status(403).json({
        message: "You are not allowed to view these appointments."
      });
    }

    if (!mongoose.Types.ObjectId.isValid(requestedCustomerId)) {
      return res.status(400).json({
        message: "Invalid customer ID."
      });
    }

    // Complete appointments that have reached their scheduled end time.
    await completePastAppointments(requestedCustomerId);

    const appointments = await Appointment.find({
      customerId: requestedCustomerId
    })
      .populate("serviceId", "name category description")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      appointments
    });
  } catch (error) {
    console.error("Get appointments error:", error);

    return res.status(500).json({
      message: error.message
    });
  }
};

// Update appointment status and payment
const updateAppointmentStatus = async (req, res) => {
  try {
    const { status, paymentStatus } = req.body;

    if (!status && !paymentStatus) {
      return res.status(400).json({
        message: "Please provide a status or payment status."
      });
    }

    const appointment = await Appointment.findById(req.params.id);

    if (!appointment) {
      return res.status(404).json({
        message: "Appointment not found."
      });
    }

    if (req.user.role !== "admin") {
      if (
        appointment.customerId.toString() !== req.user._id.toString()
      ) {
        return res.status(403).json({
          message: "You are not allowed to update this appointment."
        });
      }

      if (status !== "Cancelled" || paymentStatus) {
        return res.status(403).json({
          message: "You are only allowed to cancel your appointment."
        });
      }
    }

    if (
      status &&
      !["Upcoming", "Completed", "Cancelled"].includes(status)
    ) {
      return res.status(400).json({
        message: "Invalid appointment status."
      });
    }

    if (
      paymentStatus &&
      !["Pending", "Paid", "Failed"].includes(paymentStatus)
    ) {
      return res.status(400).json({
        message: "Invalid payment status."
      });
    }

    const wasCancelled = appointment.status === "Cancelled";
    const updateFields = {};

    if (status) updateFields.status = status;
    if (paymentStatus) updateFields.paymentStatus = paymentStatus;

    const pointsToReturn =
      status === "Cancelled" && !wasCancelled
        ? appointment.pointsRedeemed || 0
        : 0;

    if (pointsToReturn > 0) {
      updateFields.pointsRedeemed = 0;
      updateFields.discountAmount = 0;
    }

    const updatedAppointment = await Appointment.findByIdAndUpdate(
      req.params.id,
      { $set: updateFields },
      { new: true, runValidators: false }
    );

    if (pointsToReturn > 0) {
      await Customer.findByIdAndUpdate(
        appointment.customerId,
        {
          $inc: {
            loyaltyPoints: pointsToReturn
          },
          $push: {
            loyaltyHistory: {
              type: "Refunded",
              points: pointsToReturn,
              description: "Points refunded because the appointment was cancelled.",
              appointmentId: appointment._id
            }
          }
        }
      );
    }

    // Handles both marking Completed and changing Pending payment to Paid.
    await awardLoyaltyPoint(updatedAppointment);

    return res.status(200).json({
      message: "Appointment updated successfully.",
      appointment: updatedAppointment
    });
  } catch (error) {
    console.error("Update appointment error:", error);

    return res.status(500).json({
      message: error.message
    });
  }
};

// Reschedule appointment
const rescheduleAppointment = async (req, res) => {
  try {
    const { appointmentDate, appointmentTime } = req.body;

    if (!appointmentDate || !appointmentTime) {
      return res.status(400).json({
        message: "Please provide a new date and time."
      });
    }

    const selectedDate = validateAppointmentDate(appointmentDate);

    if (!selectedDate) {
      return res.status(400).json({
        message: "Please choose an appointment date from tomorrow onwards."
      });
    }

    const appointment = await Appointment.findById(req.params.id);

    if (!appointment) {
      return res.status(404).json({
        message: "Appointment not found."
      });
    }

    if (
      req.user.role !== "admin" &&
      appointment.customerId.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        message: "You are not allowed to reschedule this appointment."
      });
    }

    if (appointment.status !== "Upcoming") {
      return res.status(400).json({
        message: "Only upcoming appointments can be rescheduled."
      });
    }

    const existingAppointment = await Appointment.findOne({
      _id: { $ne: appointment._id },
      stylist: appointment.stylist,
      appointmentDate: selectedDate,
      appointmentTime,
      status: "Upcoming"
    });

    if (existingAppointment) {
      return res.status(400).json({
        message: "This stylist is already booked at this time."
      });
    }

    // Update only these fields to avoid validation errors on older records.
    const updatedAppointment = await Appointment.findByIdAndUpdate(
      appointment._id,
      {
        $set: {
          appointmentDate: selectedDate,
          appointmentTime
        }
      },
      {
        new: true,
        runValidators: false
      }
    );

    return res.status(200).json({
      message: "Appointment rescheduled successfully.",
      appointment: updatedAppointment
    });
  } catch (error) {
    console.error("Reschedule appointment error:", error);

    return res.status(500).json({
      message: error.message
    });
  }
};

export {
  createAppointment,
  getCustomerAppointments,
  updateAppointmentStatus,
  rescheduleAppointment
};
