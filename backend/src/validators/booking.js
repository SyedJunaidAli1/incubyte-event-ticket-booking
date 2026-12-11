const { z } = require('zod');

const bookTicketsSchema = z.object({
  tickets: z
    .number({ error: 'Tickets must be a number' })
    .int('Tickets must be a whole number')
    .min(1, 'At least 1 ticket is required'),
});

const addSeatsSchema = z.object({
  seats: z
    .number({ error: 'Seats must be a number' })
    .int('Seats must be a whole number')
    .min(1, 'At least 1 seat is required'),
});

module.exports = { bookTicketsSchema, addSeatsSchema };
