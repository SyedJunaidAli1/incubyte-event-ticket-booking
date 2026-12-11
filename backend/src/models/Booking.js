const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
    tickets: {
      type: Number,
      required: true,
      min: [1, 'At least 1 ticket is required'],
      validate: { validator: Number.isInteger, message: 'Tickets must be a whole number' },
    },
    // Price snapshot taken when the booking is made.
    totalPrice: { type: Number, required: true, min: 0 },
    bookedAt: { type: Date, default: Date.now },
    status: {
      type: String,
      enum: ['confirmed', 'cancelled'],
      default: 'confirmed',
    },
  },
  { timestamps: true },
);

bookingSchema.methods.toJSON = function toJSON() {
  const booking = this.toObject();
  booking.id = booking._id.toString();
  delete booking._id;
  delete booking.__v;
  return booking;
};

module.exports = mongoose.model('Booking', bookingSchema);
