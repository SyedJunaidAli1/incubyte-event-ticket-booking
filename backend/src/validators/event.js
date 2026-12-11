const { z } = require('zod');

const CATEGORIES = ['concert', 'conference', 'sports', 'theatre', 'other'];

const eventFields = {
  eventCode: z.string().trim().min(1, 'Event code is required'),
  name: z.string().trim().min(2, 'Event name must be at least 2 characters'),
  venue: z.string().trim().min(1, 'Venue is required'),
  category: z.enum(CATEGORIES, { message: `Category must be one of: ${CATEGORIES.join(', ')}` }),
  dateTime: z.coerce
    .date({ message: 'Event date and time is required' })
    .refine((date) => date.getTime() > Date.now(), 'Event date must be in the future'),
  ticketPrice: z.coerce.number().min(0, 'Ticket price cannot be negative'),
  seatsAvailable: z.coerce.number().int('Seats available must be a whole number').min(0),
};

const createEventSchema = z.object(eventFields);

// Every field is optional on update, but supplied fields are still validated.
const updateEventSchema = z.object(eventFields).partial();

module.exports = { createEventSchema, updateEventSchema };
