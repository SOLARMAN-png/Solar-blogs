const mongoose = require("mongoose");

const connectDB = async () => {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    console.error(
      "❌ MONGO_URI is not defined. Make sure .env is loaded and contains the connection string.",
    );
    process.exit(1);
  }

  try {
    await mongoose.connect(uri);
    console.log("✅ MongoDB Connected to Atlas");
  } catch (err) {
    console.error("❌ Error connecting to MongoDB Atlas:", err.message);
    process.exit(1);
  }
};

module.exports = connectDB;
