const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');

const validUser = {
  name: 'Syed Junaid',
  email: 'syed@example.com',
  password: 'Secret@123',
};

async function register(overrides = {}) {
  return request(app).post('/api/auth/register').send({ ...validUser, ...overrides });
}

describe('POST /api/auth/register', () => {
  it('registers a user, hashes the password and returns a token', async () => {
    const res = await register();

    expect(res.status).toBe(201);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toMatchObject({
      name: validUser.name,
      email: validUser.email,
      role: 'user',
    });
    expect(res.body.user.password).toBeUndefined();

    const stored = await User.findOne({ email: validUser.email });
    expect(stored).not.toBeNull();
    expect(stored.password).not.toBe(validUser.password);
  });

  it('never allows self-registration as an admin', async () => {
    const res = await register({ role: 'admin' });
    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('user');
  });

  it('rejects a duplicate email with 409', async () => {
    await register();
    const res = await register({ name: 'Someone Else' });

    expect(res.status).toBe(409);
    expect(res.body.message).toMatch(/email/i);
  });

  it('rejects a malformed payload with 400 and details', async () => {
    const res = await register({ email: 'not-an-email', password: '123' });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Validation failed');
    expect(res.body.details.length).toBeGreaterThan(0);
  });
});

describe('POST /api/auth/login', () => {
  beforeEach(async () => {
    await register();
  });

  it('returns a token for valid credentials', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: validUser.email, password: validUser.password });

    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user.email).toBe(validUser.email);
  });

  it('rejects a wrong password with 401', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: validUser.email, password: 'wrong-password' });

    expect(res.status).toBe(401);
  });

  it('rejects an unknown email with 401', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: validUser.password });

    expect(res.status).toBe(401);
  });
});

describe('GET /api/auth/me (protected)', () => {
  it('returns the current user for a valid token', async () => {
    const { body } = await register();

    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${body.token}`);

    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe(validUser.email);
  });

  it('rejects a request without a token', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  it('rejects an invalid token', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer not-a-real-token');

    expect(res.status).toBe(401);
  });
});
