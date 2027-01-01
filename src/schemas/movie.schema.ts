import { z } from 'zod';
import { GENRES, MOVIE_SORT_FIELDS } from '../types/domain';
import { atLeastOneField, atLeastOneFieldMessage, pagination, sortOrder } from './common.schema';

const FIRST_FILM_YEAR = 1888;
const MAX_YEARS_AHEAD = 10; // announced films

const unique = <T>(items: T[]) => [...new Set(items)];
const name = z.string().trim().min(1).max(120);
const searchText = z.string().trim().min(1).max(100);

const movieFields = z.strictObject({
  title: z.string().trim().min(1).max(200),
  releaseYear: z
    .number()
    .int()
    .min(FIRST_FILM_YEAR)
    .refine((year) => year <= new Date().getFullYear() + MAX_YEARS_AHEAD, 'is too far in the future'),
  genres: z.array(z.enum(GENRES)).min(1).max(GENRES.length).transform(unique),
  director: name,
  cast: z.array(name).max(100).transform(unique),
  description: z.string().trim().max(5000),
});

export const createMovieBody = movieFields.openapi('CreateMovieRequest', {
  example: {
    title: 'Inception',
    releaseYear: 2010,
    genres: ['sci-fi', 'thriller'],
    director: 'Christopher Nolan',
    cast: ['Leonardo DiCaprio', 'Elliot Page'],
    description: 'A thief steals secrets through dreams.',
  },
});

export const updateMovieBody = movieFields
  .partial()
  .refine(atLeastOneField, atLeastOneFieldMessage)
  .openapi('UpdateMovieRequest', { example: { description: 'An updated description.' } });

export const listMoviesQuery = pagination
  .extend({
    search: searchText.optional().openapi({ description: 'Text in the title, description, director or cast' }),
    genre: z.enum(GENRES).optional(),
    director: searchText.optional(),
    actor: searchText.optional(),
    yearFrom: z.coerce.number().int().optional(),
    yearTo: z.coerce.number().int().optional(),
    minRating: z.coerce.number().min(1).max(10).optional(),
    sortBy: z.enum(MOVIE_SORT_FIELDS).default('createdAt'),
    order: sortOrder,
  })
  .strict()
  .refine(({ yearFrom, yearTo }) => yearFrom === undefined || yearTo === undefined || yearFrom <= yearTo, {
    message: 'must not be after yearTo',
    path: ['yearFrom'],
  });
