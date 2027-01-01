import request from 'supertest';
import { createAdmin, createTestApp, registerUser, type Session } from '../helpers/api';
import { useTestDatabase } from '../helpers/database';
import { inception } from '../helpers/movies';

describe('Reviews API', () => {
  useTestDatabase();
  const testApp = createTestApp();
  const { app } = testApp;
  let admin: Session;
  let dana: Session;
  let avi: Session;
  let movieUrl: string;

  beforeEach(async () => {
    [admin, dana, avi] = await Promise.all([
      createAdmin(testApp), registerUser(app, 'Dana'), registerUser(app, 'Avi'),
    ]);
    const created = await request(app).post('/api/v1/movies').set(admin.auth).send(inception).expect(201);
    movieUrl = `/api/v1/movies/${created.body.data.id}`;
  });

  const review = (actor: Session, rating: number, text = 'Worth watching') =>
    request(app).post(`${movieUrl}/reviews`).set(actor.auth).send({ rating, text });
  const movieRating = async () => {
    const { averageRating, reviewCount } = (await request(app).get(movieUrl).expect(200)).body.data;
    return { averageRating, reviewCount };
  };

  it('shows average rating and review count through the full review lifecycle', async () => {
    expect(await movieRating()).toEqual({ averageRating: null, reviewCount: 0 });

    const first = await review(dana, 9).expect(201);
    expect(first.body.data).toMatchObject({ rating: 9, author: { id: dana.id, name: 'Dana' } });
    await review(avi, 6).expect(201);
    expect(await movieRating()).toEqual({ averageRating: 7.5, reviewCount: 2 });

    const url = `/api/v1/reviews/${first.body.data.id}`;
    expect(first.headers.location).toBe(url);
    const edited = await request(app).patch(url).set(dana.auth).send({ rating: 10 }).expect(200);
    expect(edited.body.data).toMatchObject({ rating: 10, text: 'Worth watching' });
    expect(await movieRating()).toEqual({ averageRating: 8, reviewCount: 2 });

    await request(app).delete(url).set(dana.auth).expect(204);
    await request(app).get(url).expect(404);
    expect(await movieRating()).toEqual({ averageRating: 6, reviewCount: 1 });
  });

  it('lists reviews publicly, sorted and paged', async () => {
    await review(dana, 9).expect(201);
    await review(avi, 6).expect(201);
    const res = await request(app).get(`${movieUrl}/reviews?sortBy=rating&order=asc&limit=1`).expect(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0]).toMatchObject({ rating: 6, author: { name: 'Avi' } });
    expect(res.body.pagination).toMatchObject({ total: 2, totalPages: 2 });
  });

  it('enforces who may write, edit and delete', async () => {
    await request(app).post(`${movieUrl}/reviews`).send({ rating: 5, text: 'x' }).expect(401);
    const url = `/api/v1/reviews/${(await review(dana, 9).expect(201)).body.data.id}`;
    await review(dana, 3).expect(409);
    await request(app).patch(url).set(avi.auth).send({ rating: 1 }).expect(403);
    await request(app).delete(url).set(avi.auth).expect(403);
    await request(app).patch(url).set(admin.auth).send({ rating: 1 }).expect(403);
    await request(app).delete(url).set(admin.auth).expect(204);
  });

  it.each([
    { rating: 0, text: 'x' }, { rating: 11, text: 'x' }, { rating: 7.5, text: 'x' }, { rating: '7', text: 'x' },
    { text: 'x' }, { rating: 7 }, { rating: 7, text: '  ' }, { rating: 7, text: 'x', author: 'someone' },
  ])('rejects %j', async (body) => {
    await request(app).post(`${movieUrl}/reviews`).set(dana.auth).send(body).expect(400);
  });

  it('answers 404 for reviews of an unknown movie', async () => {
    const unknown = '/api/v1/movies/665f1c2ab4d3e8a1c0f9d321/reviews';
    await request(app).get(unknown).expect(404);
    await request(app).post(unknown).set(dana.auth).send({ rating: 5, text: 'x' }).expect(404);
  });

  it('deletes the reviews of a deleted movie', async () => {
    const { id } = (await review(dana, 9).expect(201)).body.data;
    await request(app).delete(movieUrl).set(admin.auth).expect(204);
    await request(app).get(`/api/v1/reviews/${id}`).expect(404);
  });

  it('deletes the reviews of a deleted user and corrects the rating', async () => {
    await review(dana, 10).expect(201);
    await review(avi, 4).expect(201);
    await request(app).delete(`/api/v1/users/${dana.id}`).set(dana.auth).expect(204);
    expect(await movieRating()).toEqual({ averageRating: 4, reviewCount: 1 });
  });
});
