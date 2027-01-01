import request from 'supertest';
import { createTestApp, PASSWORD } from '../helpers/api';
import { useTestDatabase } from '../helpers/database';

describe('Auth API', () => {
  useTestDatabase();
  const { app } = createTestApp();
  const dana = { name: 'Dana', email: 'dana@example.com', password: PASSWORD };
  const register = (body: object) => request(app).post('/api/v1/auth/register').send(body);
  const login = (body: object) => request(app).post('/api/v1/auth/login').send(body);

  it('registers, logs in with any email casing, and returns the profile', async () => {
    const registered = await register(dana).expect(201);
    expect(registered.body.data.user).toMatchObject({ name: 'Dana', email: dana.email, role: 'user' });
    expect(JSON.stringify(registered.body)).not.toMatch(/password/i);

    const loggedIn = await login({ email: 'DANA@example.com', password: PASSWORD }).expect(200);
    const me = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${loggedIn.body.data.token}`)
      .expect(200);
    expect(me.body.data.email).toBe(dana.email);
  });

  it('does not let anyone register as an admin', async () => {
    const res = await register({ ...dana, role: 'admin' }).expect(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('reports every invalid field', async () => {
    const res = await register({ name: ' ', email: 'nope', password: 'short' }).expect(400);
    expect(res.body.error.details.map((d: { field: string }) => d.field)).toEqual(['name', 'email', 'password']);
  });

  it('rejects a duplicate email', async () => {
    await register(dana).expect(201);
    await register({ ...dana, email: 'Dana@Example.com' }).expect(409);
  });

  it('rejects bad credentials and query-operator injection', async () => {
    await register(dana).expect(201);
    await login({ email: dana.email, password: 'wrong-password' }).expect(401);
    await login({ email: { $ne: null }, password: { $ne: null } }).expect(400);
  });

  it.each([undefined, 'Bearer', 'Bearer nonsense', 'Basic abc'])('rejects Authorization: %s', async (header) => {
    const req = request(app).get('/api/v1/auth/me');
    if (header) req.set('Authorization', header);
    const res = await req.expect(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('limits repeated login attempts', async () => {
    const { app: limited } = createTestApp({ authRateLimit: 2 });
    const attempt = () => request(limited).post('/api/v1/auth/login').send({ email: 'a@b.co', password: 'x' });
    await attempt().expect(401);
    await attempt().expect(401);
    const res = await attempt().expect(429);
    expect(res.body.error.code).toBe('TOO_MANY_REQUESTS');
  });

  it('returns consistent errors for bad JSON and unknown routes', async () => {
    const badJson = await request(app)
      .post('/api/v1/auth/login').set('Content-Type', 'application/json').send('{oops').expect(400);
    expect(badJson.body.error.code).toBe('INVALID_JSON');
    const unknown = await request(app).get('/api/v1/nothing').expect(404);
    expect(unknown.body.error.code).toBe('ROUTE_NOT_FOUND');
  });

  it('reports health', async () => {
    await request(app).get('/health').expect(200, { status: 'ok', database: 'connected' });
  });

});
