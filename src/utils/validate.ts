import type { z } from 'zod';
import { ValidationError } from '../errors/app-error';

/** Returns the parsed (trimmed, coerced, defaulted) input or throws a 400 with field details. */
export function validate<T extends z.ZodType>(schema: T, input: unknown): z.output<T> {
  const result = schema.safeParse(input ?? {});
  if (result.success) return result.data;
  throw new ValidationError(
    result.error.issues.map((issue) => ({
      field: issue.path.join('.') || '(root)',
      message: issue.message,
    })),
  );
}
