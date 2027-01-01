import { z } from 'zod';
import { ROLES } from '../types/domain';
import { pagination } from './common.schema';

const BCRYPT_MAX_BYTES = 72;

const email = z.string().trim().toLowerCase().max(254).pipe(z.email());

export const registerBody = z
  .strictObject({
    name: z.string().trim().min(1).max(80),
    email,
    password: z
      .string()
      .min(8)
      .refine((value) => Buffer.byteLength(value) <= BCRYPT_MAX_BYTES, 'must be at most 72 bytes'),
  })
  .openapi('RegisterRequest', {
    example: { name: 'Dana Levi', email: 'dana@example.com', password: 'correct-horse-1' },
  });

export const loginBody = z
  .strictObject({ email, password: z.string().min(1).max(200) })
  .openapi('LoginRequest', { example: { email: 'dana@example.com', password: 'correct-horse-1' } });

export const changeRoleBody = z
  .strictObject({ role: z.enum(ROLES) })
  .openapi('ChangeRoleRequest', { example: { role: 'admin' } });

export const listUsersQuery = pagination.strict();
