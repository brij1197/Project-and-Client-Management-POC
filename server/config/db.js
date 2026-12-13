const mongoose = require("mongoose");

// Strip query operators ($ne, $gt, ...) from filter values, and ignore
// filter keys that are not in the schema.
mongoose.set("sanitizeFilter", true);
mongoose.set("strictQuery", true);

const connectDB = async () => {
  if (!process.env.MONGO_URI) {
    console.error("MONGO_URI is not set");
    process.exit(1);
  }
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`MongoDB Connected: ${conn.connection.host}`.magenta.underline.bold);
  } catch (err) {
    // Do not print the connection string: it contains the password.
    console.error(`MongoDB connection failed: ${err.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
