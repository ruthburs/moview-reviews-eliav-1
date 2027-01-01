import { createMovieBody, listMoviesQuery, updateMovieBody } from '../../src/schemas/movie.schema';
import { inception } from '../helpers/movies';

describe('movie schemas', () => {
  it('trims text and removes repeated genres and actors', () => {
    const parsed = createMovieBody.parse({
      ...inception, title: '  Inception ', genres: ['drama', 'drama'], cast: ['A', ' A ', 'B'],
    });
    expect(parsed).toMatchObject({ title: 'Inception', genres: ['drama'], cast: ['A', 'B'] });
  });

  it.each([
    ['blank title', { title: '   ' }],
    ['year before cinema existed', { releaseYear: 1700 }],
    ['year far in the future', { releaseYear: new Date().getFullYear() + 50 }],
    ['year as text', { releaseYear: '2010' }],
    ['no genres', { genres: [] }],
    ['unknown genre', { genres: ['cooking'] }],
    ['client-supplied rating', { averageRating: 10 }],
  ])('rejects %s', (_name, override) => {
    expect(createMovieBody.safeParse({ ...inception, ...override }).success).toBe(false);
  });

  it('accepts partial updates but not empty ones', () => {
    expect(updateMovieBody.safeParse({ title: 'New' }).success).toBe(true);
    expect(updateMovieBody.safeParse({}).success).toBe(false);
  });

  it('applies list defaults and rejects bad ranges', () => {
    expect(listMoviesQuery.parse({})).toMatchObject({ page: 1, limit: 20, sortBy: 'createdAt', order: 'desc' });
    expect(listMoviesQuery.safeParse({ yearFrom: '2010', yearTo: '2000' }).success).toBe(false);
    expect(listMoviesQuery.safeParse({ limit: '1000' }).success).toBe(false);
  });
});
