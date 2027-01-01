import jwt from 'jsonwebtoken';
import { ConflictError, UnauthorizedError } from '../../src/errors/app-error';
import type { UserRepository } from '../../src/repositories/user.repository';
import { AuthService } from '../../src/services/auth.service';
import type { PasswordHasher } from '../../src/services/password-hasher';
import { TokenService } from '../../src/services/token.service';
import type { UserWithPassword } from '../../src/types/domain';

const SECRET = 's'.repeat(32);

const dana: UserWithPassword = {
  id: '665f1c2ab4d3e8a1c0f9d321',
  name: 'Dana',
  email: 'dana@example.com',
  role: 'user',
  passwordHash: 'hashed:secret-password',
  createdAt: new Date(),
  updatedAt: new Date(),
};

function setup() {
  const users = {
    create: jest.fn(async (data) => ({ ...dana, ...data })),
    findById: jest.fn().mockResolvedValue(dana),
    findByEmailWithPassword: jest.fn().mockResolvedValue(dana),
  };
  const hasher: jest.Mocked<PasswordHasher> = {
    hash: jest.fn(async (plain) => `hashed:${plain}`),
    compare: jest.fn(async (plain, hash) => hash === `hashed:${plain}`),
  };
  const tokens = new TokenService(SECRET, '1h');
  const service = new AuthService(users as unknown as UserRepository, hasher, tokens);
  return { users, hasher, tokens, service };
}

describe('AuthService', () => {
  describe('register', () => {
    it('stores a hash, always with the "user" role, and returns a working token', async () => {
      const { service, users, tokens } = setup();
      const result = await service.register({ name: 'Dana', email: dana.email, password: 'secret-password' });
      expect(users.create).toHaveBeenCalledWith({
        name: 'Dana', email: dana.email, passwordHash: 'hashed:secret-password', role: 'user',
      });
      expect(tokens.verify(result.token)).toBe(dana.id);
    });

    it('passes on a duplicate email as a conflict', async () => {
      const { service, users } = setup();
      users.create.mockRejectedValueOnce(new ConflictError('taken'));
      await expect(
        service.register({ name: 'Dana', email: dana.email, password: 'secret-password' }),
      ).rejects.toBeInstanceOf(ConflictError);
    });
  });

  describe('login', () => {
    it('never returns the password hash', async () => {
      const { service } = setup();
      const result = await service.login({ email: dana.email, password: 'secret-password' });
      expect(result.user).not.toHaveProperty('passwordHash');
    });

    it('gives the same error for a wrong password and an unknown email', async () => {
      const { service, users, hasher } = setup();
      const wrongPassword = await service.login({ email: dana.email, password: 'nope' }).catch((e) => e);
      users.findByEmailWithPassword.mockResolvedValueOnce(null);
      hasher.compare.mockClear();
      const unknownEmail = await service.login({ email: 'x@example.com', password: 'nope' }).catch((e) => e);

      expect(wrongPassword).toBeInstanceOf(UnauthorizedError);
      expect(unknownEmail.message).toBe(wrongPassword.message);
      // Same amount of work, so response time does not reveal which emails exist.
      expect(hasher.compare).toHaveBeenCalledTimes(1);
    });
  });

  describe('authenticate', () => {
    it('reads the current role from the database, not from the token', async () => {
      const { service, users, tokens } = setup();
      users.findById.mockResolvedValueOnce({ ...dana, role: 'admin' });
      await expect(service.authenticate(tokens.issue(dana.id))).resolves.toMatchObject({ role: 'admin' });
    });

    it('rejects the token of a deleted user', async () => {
      const { service, users, tokens } = setup();
      users.findById.mockResolvedValueOnce(null);
      await expect(service.authenticate(tokens.issue(dana.id))).rejects.toBeInstanceOf(UnauthorizedError);
    });
  });
});

describe('TokenService', () => {
  const tokens = new TokenService(SECRET, '1h');

  it.each([
    ['garbage', 'not-a-token'],
    ['another secret', jwt.sign({}, 'z'.repeat(32), { subject: dana.id })],
    ['an expired token', jwt.sign({}, SECRET, { subject: dana.id, expiresIn: -1 })],
    ['another algorithm', jwt.sign({}, SECRET, { subject: dana.id, algorithm: 'HS512' })],
    ['an unsigned token', jwt.sign({}, '', { subject: dana.id, algorithm: 'none' })],
  ])('rejects %s', (_name, token) => {
    expect(() => tokens.verify(token)).toThrow(UnauthorizedError);
  });
});
