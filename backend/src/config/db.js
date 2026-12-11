const mongoose = require('mongoose');

/**
 * Connect to MongoDB. Accepts any valid MongoDB connection string,
 * e.g. mongodb://127.0.0.1:27017/ticket-booking or a mongodb+srv Atlas URI.
 */
async function connectDB(uri) {
  await mongoose.connect(uri);
  return mongoose.connection;
}

module.exports = connectDB;
