
import "dotenv/config"
import express from "express"
import cors from "cors"

import connectDB from "./config/db.js"
import customerRoutes from "./routes/customerRoutes.js"
import serviceRoutes from "./routes/serviceRoutes.js"
import appointmentRoutes from "./routes/appointmentRoutes.js";
import staffRoutes from "./routes/staffRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import adminCustomerRoutes from "./routes/adminCustomerRoutes.js";
import loyaltyRoutes from "./routes/loyaltyRoutes.js";

const app = express()

app.use(cors())
app.use(express.json())

// Allow access to uploaded images
app.use("/uploads", express.static("uploads"))

// Customer routes
app.use("/api/customers", customerRoutes)

// Service routes
app.use("/api/services", serviceRoutes)

app.use("/api/appointments", appointmentRoutes);

app.use("/api/staff", staffRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/admin/customers", adminCustomerRoutes);
app.use("/api/loyalty", loyaltyRoutes);

app.get("/", (req, res) => {
  res.send("Lumina Salon Backend is running")
})

const PORT = process.env.PORT || 5000

const startServer = async () => {
  await connectDB()

  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`)
  })
}

startServer()
