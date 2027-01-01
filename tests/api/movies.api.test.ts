import request from 'supertest';
import { createAdmin, createTestApp, registerUser, type Session } from '../helpers/api';
import { useTestDatabase } from '../helpers/database';
import { heat, inception } from '../helpers/movies';

describe('Movies API', () => {
  useTestDatabase();
  const testApp = createTestApp();
  const { app } = testApp;
  let admin: Session;

  beforeEach(async () => {
    admin = await createAdmin(testApp);
  });

  const create = (body: object, actor = admin) =>
    request(app).post('/api/v1/movies').set(actor.auth).send(body);

  it('supports the full movie lifecycle', async () => {
    const created = await create(inception).expect(201);
    const url = `/api/v1/movies/${created.body.data.id}`;
    expect(created.headers.location).toBe(url);

    const shown = await request(app).get(url).expect(200);
    expect(shown.body.data).toMatchObject({ ...inception, averageRating: null, reviewCount: 0 });

    const edited = await request(app).patch(url).set(admin.auth).send({ director: 'C. Nolan' }).expect(200);
    expect(edited.body.data).toMatchObject({ ...inception, director: 'C. Nolan' });

    await request(app).delete(url).set(admin.auth).expect(204);
    await request(app).get(url).expect(404);
    await request(app).patch(url).set(admin.auth).send({ title: 'X' }).expect(404);
    await request(app).delete(url).set(admin.auth).expect(404);
  });

  it('allows only admins to change movies', async () => {
    const dana = await registerUser(app, 'Dana');
    const { id } = (await create(inception).expect(201)).body.data;
    await create(heat, dana).expect(403);
    await request(app).patch(`/api/v1/movies/${id}`).set(dana.auth).send({ title: 'X' }).expect(403);
    await request(app).delete(`/api/v1/movies/${id}`).set(dana.auth).expect(403);
    await request(app).post('/api/v1/movies').send(heat).expect(401);
  });

  it('searches publicly, with pagination details', async () => {
    await create(inception).expect(201);
    await create(heat).expect(201);
    const res = await request(app).get('/api/v1/movies').query({ genre: 'thriller', limit: 1, sortBy: 'title', order: 'asc' });
    expect(res.status).toBe(200);
    expect(res.body.data.map((m: { title: string }) => m.title)).toEqual(['Heat']);
    expect(res.body.pagination).toEqual({ page: 1, limit: 1, total: 2, totalPages: 2 });
  });

  it('rejects invalid input', async () => {
    await create({ ...inception, releaseYear: 1200 }).expect(400);
    await create({ ...inception, averageRating: 10 }).expect(400);
    await request(app).get('/api/v1/movies/not-an-id').expect(400);
    await request(app).get('/api/v1/movies?sortBy=password').expect(400);
  });

  it('rejects duplicates on create and on edit', async () => {
    await create(inception).expect(201);
    await create(inception).expect(409);
    const { id } = (await create(heat).expect(201)).body.data;
    const { title, releaseYear, director } = inception;
    await request(app).patch(`/api/v1/movies/${id}`).set(admin.auth).send({ title, releaseYear, director }).expect(409);
  });
});
