const mongoose = require('mongoose');

const EVENT_CATEGORIES = ['concert', 'conference', 'sports', 'theatre', 'other'];

const eventSchema = new mongoose.Schema(
  {
    eventCode: {
      type: String,
      required: [true, 'Event code is required'],
      unique: true,
      uppercase: true,
      trim: true,
    },
    name: { type: String, required: [true, 'Event name is required'], trim: true },
    venue: { type: String, required: [true, 'Venue is required'], trim: true },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: { values: EVENT_CATEGORIES, message: `Category must be one of: ${EVENT_CATEGORIES.join(', ')}` },
    },
    dateTime: { type: Date, required: [true, 'Event date and time is required'] },
    ticketPrice: {
      type: Number,
      required: [true, 'Ticket price is required'],
      min: [0, 'Ticket price cannot be negative'],
    },
    seatsAvailable: {
      type: Number,
      required: [true, 'Seats available is required'],
      min: [0, 'Seats available cannot be negative'],
      validate: {
        validator: Number.isInteger,
        message: 'Seats available must be a whole number',
      },
    },
  },
  { timestamps: true },
);

eventSchema.methods.toJSON = function toJSON() {
  const event = this.toObject();
  event.id = event._id.toString();
  delete event._id;
  delete event.__v;
  return event;
};

const Event = mongoose.model('Event', eventSchema);

module.exports = Event;
module.exports.EVENT_CATEGORIES = EVENT_CATEGORIES;
