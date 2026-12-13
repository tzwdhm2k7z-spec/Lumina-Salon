
import mongoose from "mongoose"

const connectDB = async () => {
  // 1. Check environment variables
  if (!process.env.MONGO_URI || !process.env.STUDENT_ID) {
    console.error("MONGO_URI or STUDENT_ID is missing")
    process.exit(1)
  }

  try {
    // 2. Connect to MongoDB
    const conn = await mongoose.connect(process.env.MONGO_URI)

    // 3. Display connection message
    console.log(`MongoDB connected: ${conn.connection.name}`)

  } catch(err) {
    console.error("MongoDB connection error:", err.message)
    process.exit(1)
  }
}

export default connectDB
