const Event = require('../models/Event');
const Booking = require('../models/Booking');
const AppError = require('../utils/AppError');

/**
 * Book tickets for an event.
 *
 * Seats are decremented with a single conditional update ($gte guard), so two
 * concurrent requests can never oversell the event. The booking stores the
 * ticket price at the time of booking.
 */
async function bookTickets(req, res) {
  const { tickets } = req.body;

  const event = await Event.findById(req.params.id);
  if (!event) throw new AppError('Event not found', 404);

  if (event.dateTime.getTime() <= Date.now()) {
    throw new AppError('This event has already started', 400);
  }

  const updatedEvent = await Event.findOneAndUpdate(
    {
      _id: event.id,
      dateTime: { $gt: new Date() },
      seatsAvailable: { $gte: tickets },
    },
    { $inc: { seatsAvailable: -tickets } },
    { new: true },
  );

  if (!updatedEvent) {
    throw new AppError(
      `Not enough seats available: ${event.seatsAvailable} left`,
      400,
    );
  }

  let booking;
  try {
    booking = await Booking.create({
      user: req.user.id,
      event: updatedEvent.id,
      tickets,
      totalPrice: updatedEvent.ticketPrice * tickets,
    });
  } catch (err) {
    // Never lose seats if persisting the booking fails.
    await Event.updateOne({ _id: updatedEvent.id }, { $inc: { seatsAvailable: tickets } });
    throw err;
  }

  await booking.populate('event');
  res.status(201).json({ booking });
}

/** Add seats to an event (admin only). */
async function addSeats(req, res) {
  const { seats } = req.body;

  const event = await Event.findByIdAndUpdate(
    req.params.id,
    { $inc: { seatsAvailable: seats } },
    { new: true },
  );

  if (!event) throw new AppError('Event not found', 404);
  res.json({ event });
}

/** List the authenticated user's bookings. */
async function myBookings(req, res) {
  const bookings = await Booking.find({ user: req.user.id })
    .populate('event')
    .sort({ bookedAt: -1 });

  res.json({ bookings });
}

/**
 * Cancel a booking. Only the owner may cancel, only before the event starts,
 * and only once. The tickets go back to the event's seat pool atomically.
 */
async function cancelBooking(req, res) {
  const booking = await Booking.findById(req.params.id).populate('event');
  if (!booking) throw new AppError('Booking not found', 404);

  if (booking.user.toString() !== req.user.id) {
    throw new AppError('You can only cancel your own bookings', 403);
  }

  if (booking.status === 'cancelled') {
    throw new AppError('Booking has already been cancelled', 409);
  }

  if (!booking.event || booking.event.dateTime.getTime() <= Date.now()) {
    throw new AppError('Cannot cancel a booking after the event has started', 400);
  }

  // Atomic transition guards against a double cancel race.
  const cancelled = await Booking.findOneAndUpdate(
    { _id: booking.id, status: 'confirmed' },
    { status: 'cancelled' },
    { new: true },
  ).populate('event');

  if (!cancelled) throw new AppError('Booking has already been cancelled', 409);

  await Event.updateOne({ _id: cancelled.event.id }, { $inc: { seatsAvailable: cancelled.tickets } });

  res.json({ booking: cancelled });
}

module.exports = { bookTickets, addSeats, myBookings, cancelBooking };
