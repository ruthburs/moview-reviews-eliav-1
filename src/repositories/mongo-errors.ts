import { ConflictError } from '../errors/app-error';

const DUPLICATE_KEY = 11000;

/** Turns a unique-index violation into a 409; rethrows anything else. */
export function rethrowDuplicate(message: string) {
  return (error: unknown): never => {
    if (error instanceof Error && 'code' in error && error.code === DUPLICATE_KEY) {
      throw new ConflictError(message);
    }
    throw error;
  };
}
