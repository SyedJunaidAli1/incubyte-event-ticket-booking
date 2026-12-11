const request = require('supertest');
const app = require('../src/app');
const Event = require('../src/models/Event');
const Booking = require('../src/models/Booking');
const { createUser, createAdmin, eventPayload, DAY } = require('./helpers');

const auth = (token) => ({ Authorization: `Bearer ${token}` });

describe('POST /api/events (admin only, protected)', () => {
  it('requires authentication', async () => {
    const res = await request(app).post('/api/events').send(eventPayload());
    expect(res.status).toBe(401);
  });

  it('forbids non-admin users', async () => {
    const { token } = await createUser();
    const res = await request(app).post('/api/events').set(auth(token)).send(eventPayload());
    expect(res.status).toBe(403);
  });

  it('creates an event as an admin', async () => {
    const { token } = await createAdmin();
    const payload = eventPayload({ eventCode: 'evt-100' });

    const res = await request(app).post('/api/events').set(auth(token)).send(payload);

    expect(res.status).toBe(201);
    expect(res.body.event).toMatchObject({
      eventCode: 'EVT-100', // normalised to uppercase
      name: payload.name,
      venue: payload.venue,
      category: payload.category,
      ticketPrice: 500,
      seatsAvailable: 100,
    });
    expect(res.body.event.id).toEqual(expect.any(String));
  });

  it('rejects a duplicate event code (case-insensitively) with a clear 409', async () => {
    const { token } = await createAdmin();
    await request(app).post('/api/events').set(auth(token)).send(eventPayload({ eventCode: 'EVT-1' }));

    const res = await request(app)
      .post('/api/events')
      .set(auth(token))
      .send(eventPayload({ eventCode: 'evt-1' }));

    expect(res.status).toBe(409);
    expect(res.body.message).toMatch(/eventCode/i);
  });

  it.each([
    ['missing name', { name: undefined }],
    ['unknown category', { category: 'coding' }],
    ['negative price', { ticketPrice: -10 }],
    ['non-integer seats', { seatsAvailable: 2.5 }],
    ['past date', { dateTime: new Date(Date.now() - DAY).toISOString() }],
  ])('rejects an invalid payload: %s', async (label, overrides) => {
    const { token } = await createAdmin();
    const res = await request(app).post('/api/events').set(auth(token)).send(eventPayload(overrides));
    expect(res.status).toBe(400);
  });
});

describe('GET /api/events', () => {
  it('requires authentication', async () => {
    const res = await request(app).get('/api/events');
    expect(res.status).toBe(401);
  });

  it('returns only upcoming events, sorted by date', async () => {
    const { token } = await createAdmin();
    const soon = new Date(Date.now() + DAY).toISOString();
    const later = new Date(Date.now() + 5 * DAY).toISOString();
    const past = new Date(Date.now() - DAY).toISOString();

    await Event.create(eventPayload({ name: 'Later', dateTime: later }));
    await Event.create(eventPayload({ name: 'Soon', dateTime: soon }));
    await Event.create(eventPayload({ name: 'Past', dateTime: past }));

    const res = await request(app).get('/api/events').set(auth(token));

    expect(res.status).toBe(200);
    expect(res.body.events.map((e) => e.name)).toEqual(['Soon', 'Later']);
  });
});

describe('PUT /api/events/:id (admin only)', () => {
  it('updates an event as an admin', async () => {
    const { token } = await createAdmin();
    const event = await Event.create(eventPayload());

    const res = await request(app)
      .put(`/api/events/${event.id}`)
      .set(auth(token))
      .send({ name: 'Renamed', ticketPrice: 750 });

    expect(res.status).toBe(200);
    expect(res.body.event).toMatchObject({ name: 'Renamed', ticketPrice: 750 });
  });

  it('forbids non-admin users', async () => {
    const { token } = await createUser();
    const event = await Event.create(eventPayload());
    const res = await request(app).put(`/api/events/${event.id}`).set(auth(token)).send({ name: 'X' });
    expect(res.status).toBe(403);
  });

  it('rejects changing to an event code that already exists', async () => {
    const { token } = await createAdmin();
    const first = await Event.create(eventPayload({ eventCode: 'EVT-A' }));
    const second = await Event.create(eventPayload({ eventCode: 'EVT-B' }));

    const res = await request(app)
      .put(`/api/events/${second.id}`)
      .set(auth(token))
      .send({ eventCode: first.eventCode });

    expect(res.status).toBe(409);
  });

  it('returns 404 for an unknown id and 400 for a malformed id', async () => {
    const { token } = await createAdmin();
    const missing = await request(app)
      .put('/api/events/64b000000000000000000000')
      .set(auth(token))
      .send({ name: 'Valid Name' });
    const malformed = await request(app)
      .put('/api/events/not-an-id')
      .set(auth(token))
      .send({ name: 'Valid Name' });

    expect(missing.status).toBe(404);
    expect(malformed.status).toBe(400);
  });
});

describe('DELETE /api/events/:id (admin only)', () => {
  it('deletes an event as an admin', async () => {
    const { token } = await createAdmin();
    const event = await Event.create(eventPayload());

    const res = await request(app).delete(`/api/events/${event.id}`).set(auth(token));

    expect(res.status).toBe(204);
    expect(await Event.findById(event.id)).toBeNull();
  });

  it('removes the event’s bookings together with the event', async () => {
    const { token } = await createAdmin();
    const { token: userToken } = await createUser();
    const event = await Event.create(eventPayload());
    await request(app).post(`/api/events/${event.id}/book`).set(auth(userToken)).send({ tickets: 1 });

    const res = await request(app).delete(`/api/events/${event.id}`).set(auth(token));

    expect(res.status).toBe(204);
    expect(await Booking.countDocuments({ event: event.id })).toBe(0);
  });

  it('forbids non-admin users', async () => {
    const { token } = await createUser();
    const event = await Event.create(eventPayload());
    const res = await request(app).delete(`/api/events/${event.id}`).set(auth(token));
    expect(res.status).toBe(403);
  });
});
