const User = require('../src/models/User');
const { signToken } = require('../src/utils/jwt');

let counter = 0;

/** Create a user directly in the database and return { user, token }. */
async function createUser(overrides = {}) {
  counter += 1;
  const user = await User.create({
    name: `User ${counter}`,
    email: `user${counter}@example.com`,
    password: 'Secret@123',
    ...overrides,
  });
  return { user, token: signToken(user) };
}

async function createAdmin(overrides = {}) {
  return createUser({ role: 'admin', ...overrides });
}

const DAY = 24 * 60 * 60 * 1000;

/** Valid event payload with sensible, future defaults. */
function eventPayload(overrides = {}) {
  counter += 1;
  return {
    eventCode: `EVT-${counter}`,
    name: 'Tech Conference',
    venue: 'Bangalore Convention Centre',
    category: 'conference',
    dateTime: new Date(Date.now() + 7 * DAY).toISOString(),
    ticketPrice: 500,
    seatsAvailable: 100,
    ...overrides,
  };
}

module.exports = { createUser, createAdmin, eventPayload, DAY };
