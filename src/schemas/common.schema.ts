import { extendZodWithOpenApi } from '@asteasolutions/zod-to-openapi';
import { z } from 'zod';

// Adds `.openapi()` to zod, so that validation and Swagger docs share one definition.
extendZodWithOpenApi(z);

export const objectId = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, 'must be a valid id')
  .openapi({ example: '665f1c2ab4d3e8a1c0f9d321' });

export const idParams = z.strictObject({ id: objectId });

export const pagination = z.object({
  page: z.coerce.number().int().min(1).max(100000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const sortOrder = z.enum(['asc', 'desc']).default('desc');

export const atLeastOneField = (value: object) => Object.keys(value).length > 0;
export const atLeastOneFieldMessage = { message: 'at least one field must be provided' };
