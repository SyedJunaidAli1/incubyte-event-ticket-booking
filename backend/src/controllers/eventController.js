const Event = require('../models/Event');
const Booking = require('../models/Booking');
const AppError = require('../utils/AppError');

/** Escape user input before using it inside a RegExp. */
function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Parse an optional date query param, rejecting invalid input. */
function parseDate(value, field) {
  if (!value) return undefined;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new AppError(`Invalid ${field}: '${value}' is not a valid date`, 400);
  }
  return date;
}

/** Parse an optional numeric query param, rejecting invalid input. */
function parseNumber(value, field) {
  if (value === undefined || value === '') return undefined;
  const number = Number(value);
  if (Number.isNaN(number)) {
    throw new AppError(`Invalid ${field}: '${value}' is not a number`, 400);
  }
  return number;
}

async function createEvent(req, res) {
  const event = await Event.create(req.body);
  res.status(201).json({ event });
}

async function listEvents(req, res) {
  const events = await Event.find({ dateTime: { $gte: new Date() } }).sort({ dateTime: 1 });
  res.json({ events });
}

async function searchEvents(req, res) {
  const { name, venue, category, dateFrom, dateTo, minPrice, maxPrice } = req.query;
  const filter = {};

  if (name) filter.name = { $regex: escapeRegex(name), $options: 'i' };
  if (venue) filter.venue = { $regex: escapeRegex(venue), $options: 'i' };
  if (category) filter.category = category;

  const from = parseDate(dateFrom, 'dateFrom');
  const to = parseDate(dateTo, 'dateTo');
  if (from || to) {
    filter.dateTime = {};
    if (from) filter.dateTime.$gte = from;
    if (to) filter.dateTime.$lte = to;
  }

  const min = parseNumber(minPrice, 'minPrice');
  const max = parseNumber(maxPrice, 'maxPrice');
  if (min !== undefined || max !== undefined) {
    filter.ticketPrice = {};
    if (min !== undefined) filter.ticketPrice.$gte = min;
    if (max !== undefined) filter.ticketPrice.$lte = max;
  }

  const events = await Event.find(filter).sort({ dateTime: 1 });
  res.json({ events });
}

async function updateEvent(req, res) {
  const event = await Event.findById(req.params.id);
  if (!event) throw new AppError('Event not found', 404);

  Object.assign(event, req.body);
  await event.save();

  res.json({ event });
}

async function deleteEvent(req, res) {
  const event = await Event.findById(req.params.id);
  if (!event) throw new AppError('Event not found', 404);

  // Remove dependent bookings so no booking points at a deleted event.
  await Booking.deleteMany({ event: event._id });
  await event.deleteOne();
  res.status(204).send();
}

module.exports = { createEvent, listEvents, searchEvents, updateEvent, deleteEvent };
