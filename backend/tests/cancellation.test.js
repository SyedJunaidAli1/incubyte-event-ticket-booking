const request = require('supertest');
const app = require('../src/app');
const Event = require('../src/models/Event');
const Booking = require('../src/models/Booking');
const { createUser, eventPayload } = require('./helpers');

const auth = (token) => ({ Authorization: `Bearer ${token}` });

describe('POST /api/bookings/:id/cancel', () => {
  let user;
  let token;
  let event;
  let booking;

  beforeEach(async () => {
    ({ user, token } = await createUser());
    event = await Event.create(eventPayload({ seatsAvailable: 10 }));
    const res = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set(auth(token))
      .send({ tickets: 2 });
    booking = res.body.booking;
  });

  it('requires authentication', async () => {
    const res = await request(app).post(`/api/bookings/${booking.id}/cancel`);
    expect(res.status).toBe(401);
  });

  it('cancels an owned booking and returns the tickets to the seat pool', async () => {
    const res = await request(app).post(`/api/bookings/${booking.id}/cancel`).set(auth(token));

    expect(res.status).toBe(200);
    expect(res.body.booking.status).toBe('cancelled');
    expect((await Event.findById(event.id)).seatsAvailable).toBe(10);
  });

  it('forbids cancelling somebody else’s booking', async () => {
    const { token: otherToken } = await createUser();

    const res = await request(app).post(`/api/bookings/${booking.id}/cancel`).set(auth(otherToken));

    expect(res.status).toBe(403);
    expect((await Booking.findById(booking.id)).status).toBe('confirmed');
    expect((await Event.findById(event.id)).seatsAvailable).toBe(8);
  });

  it('rejects cancelling the same booking twice', async () => {
    await request(app).post(`/api/bookings/${booking.id}/cancel`).set(auth(token));

    const res = await request(app).post(`/api/bookings/${booking.id}/cancel`).set(auth(token));

    expect(res.status).toBe(409);
    expect((await Event.findById(event.id)).seatsAvailable).toBe(10);
  });

  it('returns seats only once under concurrent cancels', async () => {
    const [first, second] = await Promise.all([
      request(app).post(`/api/bookings/${booking.id}/cancel`).set(auth(token)),
      request(app).post(`/api/bookings/${booking.id}/cancel`).set(auth(token)),
    ]);

    const statuses = [first.status, second.status].sort();
    expect(statuses).toEqual([200, 409]);
    expect((await Event.findById(event.id)).seatsAvailable).toBe(10);
  });

  it('rejects cancelling after the event has started', async () => {
    await Event.findByIdAndUpdate(event.id, { dateTime: new Date(Date.now() - 1000) });

    const res = await request(app).post(`/api/bookings/${booking.id}/cancel`).set(auth(token));

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/started/i);
    expect((await Booking.findById(booking.id)).status).toBe('confirmed');
  });

  it('returns 404 for an unknown booking and 400 for a malformed id', async () => {
    const missing = await request(app)
      .post('/api/bookings/64b000000000000000000000/cancel')
      .set(auth(token));
    const malformed = await request(app).post('/api/bookings/not-an-id/cancel').set(auth(token));

    expect(missing.status).toBe(404);
    expect(malformed.status).toBe(400);
  });
});
