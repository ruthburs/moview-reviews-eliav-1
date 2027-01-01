import { z } from 'zod';
import { objectId } from '../schemas/common.schema';
import { GENRES, ROLES } from '../types/domain';

// The shapes the API returns. API tests check real responses against these.

const timestamp = z.iso.datetime().openapi({ example: '2027-01-01T10:00:00.000Z' });
const entity = { id: objectId, createdAt: timestamp, updatedAt: timestamp };

export const userResponse = z
  .strictObject({ ...entity, name: z.string(), email: z.string(), role: z.enum(ROLES) })
  .openapi('User');

export const authResponse = z
  .strictObject({ token: z.string().openapi({ description: 'JWT to send as a Bearer token' }), user: userResponse })
  .openapi('AuthResult');

export const movieResponse = z
  .strictObject({
    ...entity,
    title: z.string(),
    releaseYear: z.number().int(),
    genres: z.array(z.enum(GENRES)),
    director: z.string(),
    cast: z.array(z.string()),
    description: z.string(),
    averageRating: z.number().nullable().openapi({ description: 'null while there are no reviews', example: 8.25 }),
    reviewCount: z.number().int().openapi({ example: 4 }),
  })
  .openapi('Movie');

export const reviewResponse = z
  .strictObject({
    ...entity,
    movieId: objectId,
    author: z.strictObject({ id: z.string(), name: z.string() }),
    rating: z.number().int(),
    text: z.string(),
  })
  .openapi('Review');

export const errorResponse = z
  .strictObject({
    error: z.strictObject({
      code: z.string().openapi({ example: 'VALIDATION_ERROR' }),
      message: z.string(),
      details: z.array(z.strictObject({ field: z.string(), message: z.string() })).optional(),
    }),
  })
  .openapi('Error');

export const paginationResponse = z
  .strictObject({
    page: z.number().int(),
    limit: z.number().int(),
    total: z.number().int(),
    totalPages: z.number().int(),
  })
  .openapi('Pagination');

export const single = <T extends z.ZodType>(item: T) => z.strictObject({ data: item });
export const paged = <T extends z.ZodType>(item: T) =>
  z.strictObject({ data: z.array(item), pagination: paginationResponse });
