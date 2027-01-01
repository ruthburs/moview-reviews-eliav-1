import { z } from 'zod';
import { REVIEW_SORT_FIELDS } from '../types/domain';
import { atLeastOneField, atLeastOneFieldMessage, objectId, pagination, sortOrder } from './common.schema';

const reviewFields = z.strictObject({
  rating: z.number().int().min(1).max(10),
  text: z.string().trim().min(1).max(5000),
});

export const createReviewBody = reviewFields.openapi('CreateReviewRequest', {
  example: { rating: 9, text: 'Clever, tense and beautifully made.' },
});

export const updateReviewBody = reviewFields
  .partial()
  .refine(atLeastOneField, atLeastOneFieldMessage)
  .openapi('UpdateReviewRequest', { example: { rating: 8 } });

export const movieIdParams = z.strictObject({ movieId: objectId });

export const listReviewsQuery = pagination
  .extend({ sortBy: z.enum(REVIEW_SORT_FIELDS).default('createdAt'), order: sortOrder })
  .strict();
