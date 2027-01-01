import { ConflictError } from '../../src/errors/app-error';
import { MovieRepository, type MovieFilter } from '../../src/repositories/movie.repository';
import { useTestDatabase } from '../helpers/database';
import { heat, inception, waltz } from '../helpers/movies';

describe('MovieRepository', () => {
  useTestDatabase();
  const movies = new MovieRepository();
  const defaults = { page: 1, limit: 20, sortBy: 'title', order: 'asc' } as const;
  const titles = async (filter: MovieFilter) =>
    (await movies.search({ ...defaults, ...filter })).items.map((m) => m.title);

  it('starts with no rating', async () => {
    expect(await movies.create(inception)).toMatchObject({ ...inception, averageRating: null, reviewCount: 0 });
  });

  it('treats same title, year and director as a duplicate, ignoring case', async () => {
    await movies.create(inception);
    await expect(movies.create({ ...inception, title: 'INCEPTION' })).rejects.toBeInstanceOf(ConflictError);
    await expect(movies.create({ ...inception, releaseYear: 2024 })).resolves.toBeDefined();
  });

  describe('search', () => {
    beforeEach(async () => {
      for (const movie of [inception, waltz, heat]) await movies.create(movie);
    });

    it.each<[string, MovieFilter, string[]]>([
      ['title, partial and case-insensitive', { search: 'incep' }, ['Inception']],
      ['Hebrew text', { search: 'באשיר' }, [waltz.title]],
      ['words in the description', { search: 'thief' }, ['Heat', 'Inception']],
      ['actor', { actor: 'pacino' }, ['Heat']],
      ['director', { director: 'nolan' }, ['Inception']],
      ['genre', { genre: 'thriller' }, ['Heat', 'Inception']],
      ['years', { yearFrom: 1995, yearTo: 2008 }, ['Heat', waltz.title]],
      ['several filters together', { genre: 'thriller', yearFrom: 2000 }, ['Inception']],
      ['regex characters, literally', { search: '.*' }, []],
    ])('finds by %s', async (_name, filter, expected) => {
      expect((await titles(filter)).sort()).toEqual([...expected].sort());
    });

    it('sorts and pages', async () => {
      const result = await movies.search({ page: 2, limit: 1, sortBy: 'releaseYear', order: 'desc' });
      expect(result.total).toBe(3);
      expect(result.items.map((m) => m.title)).toEqual([waltz.title]);
    });
  });

  describe('applyRatingChange', () => {
    it('keeps the average correct under simultaneous changes', async () => {
      const { id } = await movies.create(inception);
      const ratings = [10, 9, 7, 8, 1, 4, 10];
      await Promise.all(ratings.map((rating) => movies.applyRatingChange(id, { sum: rating, count: 1 })));
      expect(await movies.findById(id)).toMatchObject({ averageRating: 7, reviewCount: 7 });

      await movies.applyRatingChange(id, { sum: -4, count: -1 });
      expect(await movies.findById(id)).toMatchObject({ averageRating: 7.5, reviewCount: 6 });
    });

    it('rounds to two decimals and returns to null when no reviews remain', async () => {
      const { id } = await movies.create(inception);
      await movies.applyRatingChange(id, { sum: 20, count: 3 });
      expect(await movies.findById(id)).toMatchObject({ averageRating: 6.67 });
      await movies.applyRatingChange(id, { sum: -20, count: -3 });
      expect(await movies.findById(id)).toMatchObject({ averageRating: null, reviewCount: 0 });
    });

    it('reports a missing movie', async () => {
      expect(await movies.applyRatingChange('665f1c2ab4d3e8a1c0f9d321', { sum: 1, count: 1 })).toBe(false);
    });
  });
});
