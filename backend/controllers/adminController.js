
import Customer from "../models/Customer.js";
import Staff from "../models/Staff.js";
import Service from "../models/Service.js";
import Appointment from "../models/Appointment.js";

// Get Admin Dashboard Statistics
const getDashboardStats = async (req, res) => {
  try {

    // 1. Count all customers
    const totalCustomers = await Customer.countDocuments({
      role: "customer"
    });

    // 2. Count active staff members
    const totalStaff = await Staff.countDocuments({
      status: "Active"
    });

    // 3. Count all appointments
    const totalAppointments = await Appointment.countDocuments();

    // 4. Calculate total revenue from completed appointments
    const revenueResult = await Appointment.aggregate([
      {
        $match: {
          status: "Completed"
        }
      },
      {
        $group: {
          _id: null,
          totalRevenue: {
            $sum: "$price"
          }
        }
      }
    ]);

    const totalRevenue =
      revenueResult.length > 0
        ? revenueResult[0].totalRevenue
        : 0;

    // 5. Calculate total loyalty points
    const loyaltyResult = await Customer.aggregate([
      {
        $match: {
          role: "customer"
        }
      },
      {
        $group: {
          _id: null,
          totalPoints: {
            $sum: "$loyaltyPoints"
          }
        }
      }
    ]);

    const totalLoyaltyPoints =
      loyaltyResult.length > 0
        ? loyaltyResult[0].totalPoints
        : 0;

    // 6. Get the five most popular services
    const popularServices = await Appointment.aggregate([
      {
        $group: {
          _id: "$serviceId",
          totalBookings: {
            $sum: 1
          }
        }
      },
      {
        $sort: {
          totalBookings: -1
        }
      },
      {
        $limit: 5
      },
      {
        $lookup: {
          from: `${process.env.STUDENT_ID}_services`,
          localField: "_id",
          foreignField: "_id",
          as: "service"
        }
      },
      {
        $unwind: {
          path: "$service",
          preserveNullAndEmptyArrays: true
        }
      },
      {
        $project: {
          _id: 0,
          serviceName: {
            $ifNull: ["$service.name", "Unknown Service"]
          },
          totalBookings: 1
        }
      }
    ]);

    // 7. Get appointments created during the last 7 days
    const sevenDaysAgo = new Date();

    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    const weeklyAppointments = await Appointment.aggregate([
      {
        $match: {
          createdAt: {
            $gte: sevenDaysAgo
          },
          status: {
            $ne: "Cancelled"
          }
        }
      },
      {
        $group: {
          _id: {
            $dateToString: {
              format: "%Y-%m-%d",
              date: "$createdAt"
            }
          },
          total: {
            $sum: 1
          }
        }
      },
      {
        $sort: {
          _id: 1
        }
      }
    ]);

    // 8. Send dashboard statistics
    return res.status(200).json({
      totalCustomers,
      totalStaff,
      totalAppointments,
      totalRevenue,
      totalLoyaltyPoints,
      popularServices,
      weeklyAppointments
    });

  } catch (error) {

    console.error("Dashboard statistics error:", error);

    return res.status(500).json({
      message: "Unable to retrieve dashboard statistics."
    });

  }
};

export { getDashboardStats };
