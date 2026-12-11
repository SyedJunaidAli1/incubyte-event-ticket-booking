const request = require('supertest');
const app = require('../src/app');
const Event = require('../src/models/Event');
const Booking = require('../src/models/Booking');
const { createUser, createAdmin, eventPayload } = require('./helpers');

const auth = (token) => ({ Authorization: `Bearer ${token}` });

describe('POST /api/events/:id/book', () => {
  let user;
  let token;
  let event;

  beforeEach(async () => {
    ({ user, token } = await createUser());
    event = await Event.create(eventPayload({ ticketPrice: 250, seatsAvailable: 10 }));
  });

  it('requires authentication', async () => {
    const res = await request(app).post(`/api/events/${event.id}/book`).send({ tickets: 1 });
    expect(res.status).toBe(401);
  });

  it('books tickets, decrements seats and stores a priced booking', async () => {
    const res = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set(auth(token))
      .send({ tickets: 2 });

    expect(res.status).toBe(201);
    expect(res.body.booking).toMatchObject({ tickets: 2, totalPrice: 500, status: 'confirmed' });

    const updated = await Event.findById(event.id);
    expect(updated.seatsAvailable).toBe(8);

    const stored = await Booking.findOne({ user: user.id, event: event.id });
    expect(stored).not.toBeNull();
    expect(stored.totalPrice).toBe(500);
    expect(stored.bookedAt).toBeInstanceOf(Date);
  });

  it('snapshots the price: a later price change does not alter the booking', async () => {
    const res = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set(auth(token))
      .send({ tickets: 2 });

    await Event.findByIdAndUpdate(event.id, { ticketPrice: 999 });

    const booking = await Booking.findById(res.body.booking.id);
    expect(booking.totalPrice).toBe(500);
  });

  it.each([
    ['zero', 0],
    ['negative', -1],
    ['fractional', 1.5],
    ['not a number', 'two'],
    ['more than available', 11],
  ])('rejects %s tickets and leaves seats unchanged', async (label, tickets) => {
    const res = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set(auth(token))
      .send({ tickets });

    expect(res.status).toBe(400);

    const updated = await Event.findById(event.id);
    expect(updated.seatsAvailable).toBe(10);
    expect(await Booking.countDocuments()).toBe(0);
  });

  it('rejects booking an event that has already started', async () => {
    const past = await Event.create(eventPayload({ dateTime: new Date(Date.now() - 1000) }));

    const res = await request(app)
      .post(`/api/events/${past.id}/book`)
      .set(auth(token))
      .send({ tickets: 1 });

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/started|past/i);
  });

  it('rejects booking a sold-out event', async () => {
    await Event.findByIdAndUpdate(event.id, { seatsAvailable: 0 });

    const res = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set(auth(token))
      .send({ tickets: 1 });

    expect(res.status).toBe(400);
  });

  it('returns 404 for an unknown event', async () => {
    const res = await request(app)
      .post('/api/events/64b000000000000000000000/book')
      .set(auth(token))
      .send({ tickets: 1 });

    expect(res.status).toBe(404);
  });

  it('never oversells under concurrent requests', async () => {
    await Event.findByIdAndUpdate(event.id, { seatsAvailable: 5 });

    const attempts = Array.from({ length: 6 }, () =>
      request(app).post(`/api/events/${event.id}/book`).set(auth(token)).send({ tickets: 2 }),
    );
    const results = await Promise.all(attempts);

    expect(results.filter((r) => r.status === 201)).toHaveLength(2);
    expect(await Booking.countDocuments()).toBe(2);
    expect((await Event.findById(event.id)).seatsAvailable).toBe(1);
  });
});

describe('POST /api/events/:id/add-seats (admin only)', () => {
  it('adds seats as an admin', async () => {
    const { token } = await createAdmin();
    const event = await Event.create(eventPayload({ seatsAvailable: 10 }));

    const res = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set(auth(token))
      .send({ seats: 50 });

    expect(res.status).toBe(200);
    expect(res.body.event.seatsAvailable).toBe(60);
  });

  it('forbids non-admin users', async () => {
    const { token } = await createUser();
    const event = await Event.create(eventPayload());

    const res = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set(auth(token))
      .send({ seats: 5 });

    expect(res.status).toBe(403);
  });

  it.each([
    ['zero', 0],
    ['negative', -5],
    ['fractional', 2.5],
  ])('rejects %s seats', async (label, seats) => {
    const { token } = await createAdmin();
    const event = await Event.create(eventPayload());

    const res = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set(auth(token))
      .send({ seats });

    expect(res.status).toBe(400);
  });
});

describe('GET /api/bookings/me', () => {
  it('returns only the current user’s bookings, with event details', async () => {
    const { token } = await createUser();
    const { token: otherToken } = await createUser();
    const eventA = await Event.create(eventPayload({ name: 'Event A', seatsAvailable: 10 }));
    const eventB = await Event.create(eventPayload({ name: 'Event B', seatsAvailable: 10 }));

    await request(app).post(`/api/events/${eventA.id}/book`).set(auth(token)).send({ tickets: 1 });
    await request(app).post(`/api/events/${eventB.id}/book`).set(auth(otherToken)).send({ tickets: 1 });

    const res = await request(app).get('/api/bookings/me').set(auth(token));

    expect(res.status).toBe(200);
    expect(res.body.bookings).toHaveLength(1);
    expect(res.body.bookings[0].event.name).toBe('Event A');
  });

  it('requires authentication', async () => {
    const res = await request(app).get('/api/bookings/me');
    expect(res.status).toBe(401);
  });
});
