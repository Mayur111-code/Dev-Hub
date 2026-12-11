import mongoose from "mongoose";

mongoose.set("strictQuery", true);

const connectDB = async () => {
  const uri = process.env.MONGO_URI || process.env.MANGO_URI;

  if (!uri) {
    console.error("Database configuration missing: set MONGO_URI");
    return false;
  }

  try {
    await mongoose.connect(uri, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 8000,
    });
    console.log("MongoDB Connected");
    return true;
  } catch (error) {
    console.error("MongoDB connection failed:", error.message);
    return false;
  }
};

export default connectDB;
