import { ConflictError } from '../../src/errors/app-error';
import { UserRepository } from '../../src/repositories/user.repository';
import { useTestDatabase } from '../helpers/database';

describe('UserRepository', () => {
  useTestDatabase();
  const users = new UserRepository();
  const data = { name: 'Dana', email: 'dana@example.com', passwordHash: 'hash', role: 'user' as const };

  it('only exposes the password hash through the explicit lookup', async () => {
    const created = await users.create(data);
    expect(created).not.toHaveProperty('passwordHash');
    expect(await users.findById(created.id)).not.toHaveProperty('passwordHash');
    expect(await users.findByEmailWithPassword(data.email)).toMatchObject({ passwordHash: 'hash' });
  });

  it('enforces unique emails, even for simultaneous registrations', async () => {
    const results = await Promise.allSettled([users.create(data), users.create(data)]);
    const rejected = results.filter((r) => r.status === 'rejected');
    expect(rejected).toHaveLength(1);
    expect((rejected[0] as PromiseRejectedResult).reason).toBeInstanceOf(ConflictError);
  });

  it('pages through users and counts by role', async () => {
    for (const n of [1, 2, 3]) await users.create({ ...data, email: `u${n}@example.com` });
    const page = await users.list({ page: 2, limit: 2 });
    expect(page.total).toBe(3);
    expect(page.items).toHaveLength(1);
    expect(await users.countByRole('user')).toBe(3);
    expect(await users.countByRole('admin')).toBe(0);
  });
});
