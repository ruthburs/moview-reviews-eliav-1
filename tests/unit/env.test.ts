import { parseEnv } from '../../src/config/env';

const valid = { MONGODB_URI: 'mongodb://localhost/db', JWT_SECRET: 'x'.repeat(32) };

describe('parseEnv', () => {
  it('applies defaults', () => {
    expect(parseEnv(valid)).toMatchObject({ PORT: 3000, JWT_EXPIRES_IN: '1h' });
  });

  it('treats empty admin values as not provided', () => {
    expect(parseEnv({ ...valid, ADMIN_EMAIL: '', ADMIN_PASSWORD: '' }).ADMIN_EMAIL).toBeUndefined();
  });

  it.each([
    ['a short JWT secret', { JWT_SECRET: 'short' }, /JWT_SECRET/],
    ['a missing database uri', { MONGODB_URI: undefined }, /MONGODB_URI/],
    ['an admin email without a password', { ADMIN_EMAIL: 'a@b.co' }, /ADMIN_EMAIL/],
  ])('rejects %s', (_name, override, message) => {
    expect(() => parseEnv({ ...valid, ...override })).toThrow(message);
  });
});
