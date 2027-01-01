import request from 'supertest';
import {
  authResponse, errorResponse, movieResponse, paged, reviewResponse, single, userResponse,
} from '../../src/docs/responses';
import { createAdmin, createTestApp, PASSWORD } from '../helpers/api';
import { useTestDatabase } from '../helpers/database';
import { inception } from '../helpers/movies';

describe('API documentation', () => {
  useTestDatabase();
  const testApp = createTestApp();
  const { app } = testApp;
  const methods = ['get', 'post', 'patch', 'delete'] as const;

  it('serves Swagger UI', async () => {
    const res = await request(app).get('/api-docs/').expect(200);
    expect(res.text).toContain('swagger-ui');
  });

  it('documents only routes that exist, with the right protection', async () => {
    const { body: doc } = await request(app).get('/api-docs.json').expect(200);
    let checked = 0;
    for (const [path, item] of Object.entries<Record<string, { security?: unknown }>>(doc.paths)) {
      for (const method of methods.filter((m) => item[m])) {
        const url = `/api/v1${path.replace(/\{\w+\}/g, '665f1c2ab4d3e8a1c0f9d321')}`;
        const res = await request(app)[method](url);
        expect([method, path, res.body.error?.code]).not.toContain('ROUTE_NOT_FOUND');
        expect([method, path, res.status === 401]).toEqual([method, path, Boolean(item[method]?.security)]);
        checked += 1;
      }
    }
    expect(checked).toBe(17);
  });

  it('describes real responses exactly', async () => {
    const admin = await createAdmin(testApp);
    const get = async (url: string) => (await request(app).get(`/api/v1${url}`).set(admin.auth)).body;
    const post = async (url: string, body: object) =>
      (await request(app).post(`/api/v1${url}`).set(admin.auth).send(body)).body;

    single(authResponse).parse(await post('/auth/register', { name: 'Dana', email: 'd@example.com', password: PASSWORD }));
    const movie = single(movieResponse).parse(await post('/movies', inception)).data;
    single(reviewResponse).parse(await post(`/movies/${movie.id}/reviews`, { rating: 7, text: 'ok' }));
    paged(movieResponse).parse(await get('/movies'));
    paged(reviewResponse).parse(await get(`/movies/${movie.id}/reviews`));
    paged(userResponse).parse(await get('/users'));
    errorResponse.parse(await get('/movies/bad-id'));
  });
});
