const request = require('supertest');
const app = require('../src/app');
const Event = require('../src/models/Event');
const { createAdmin, eventPayload, DAY } = require('./helpers');

const auth = (token) => ({ Authorization: `Bearer ${token}` });

describe('GET /api/events/search', () => {
  let token;
  let rock;
  let tech;
  let cricket;

  beforeEach(async () => {
    ({ token } = await createAdmin());
    const now = Date.now();

    rock = await Event.create(
      eventPayload({
        name: 'Rock Night',
        venue: 'Arena',
        category: 'concert',
        dateTime: new Date(now + 2 * DAY),
        ticketPrice: 1000,
      }),
    );
    tech = await Event.create(
      eventPayload({
        name: 'Tech Conf',
        venue: 'Hall',
        category: 'conference',
        dateTime: new Date(now + 10 * DAY),
        ticketPrice: 500,
      }),
    );
    cricket = await Event.create(
      eventPayload({
        name: 'Cricket Match',
        venue: 'Stadium',
        category: 'sports',
        dateTime: new Date(now + 5 * DAY),
        ticketPrice: 250,
      }),
    );
  });

  const search = (query) =>
    request(app).get('/api/events/search').query(query).set(auth(token));

  it('requires authentication', async () => {
    const res = await request(app).get('/api/events/search').query({ name: 'rock' });
    expect(res.status).toBe(401);
  });

  it('matches name partially and case-insensitively', async () => {
    const res = await search({ name: 'rock' });
    expect(res.status).toBe(200);
    expect(res.body.events.map((e) => e.id)).toEqual([rock.id]);
  });

  it('matches venue partially and case-insensitively', async () => {
    const res = await search({ venue: 'stadium' });
    expect(res.body.events.map((e) => e.id)).toEqual([cricket.id]);
  });

  it('filters by category', async () => {
    const res = await search({ category: 'conference' });
    expect(res.body.events.map((e) => e.id)).toEqual([tech.id]);
  });

  it('filters by date range', async () => {
    const from = new Date(Date.now() + 3 * DAY).toISOString();
    const to = new Date(Date.now() + 6 * DAY).toISOString();
    const res = await search({ dateFrom: from, dateTo: to });
    expect(res.body.events.map((e) => e.id)).toEqual([cricket.id]);
  });

  it('filters by price range', async () => {
    const res = await search({ minPrice: 300, maxPrice: 800 });
    expect(res.body.events.map((e) => e.id)).toEqual([tech.id]);
  });

  it('combines filters', async () => {
    const res = await search({ name: 'match', category: 'sports', maxPrice: 300 });
    expect(res.body.events.map((e) => e.id)).toEqual([cricket.id]);
  });

  it('returns an empty list when nothing matches', async () => {
    const res = await search({ name: 'nothing-like-this' });
    expect(res.status).toBe(200);
    expect(res.body.events).toEqual([]);
  });

  it('treats regex characters in the query literally', async () => {
    const res = await search({ name: '.*' });
    expect(res.body.events).toEqual([]);
  });

  it('rejects an invalid date filter with 400', async () => {
    const res = await search({ dateFrom: 'not-a-date' });
    expect(res.status).toBe(400);
  });
});
