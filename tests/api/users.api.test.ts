import request from 'supertest';
import { createAdmin, createTestApp, registerUser, type Session } from '../helpers/api';
import { useTestDatabase } from '../helpers/database';

describe('Users API', () => {
  useTestDatabase();
  const testApp = createTestApp();
  const { app, container } = testApp;
  let admin: Session;
  let dana: Session;

  beforeEach(async () => {
    admin = await createAdmin(testApp);
    dana = await registerUser(app, 'Dana');
  });

  const setRole = (actor: Session, id: string, role: string) =>
    request(app).patch(`/api/v1/users/${id}/role`).set(actor.auth).send({ role });
  const remove = (actor: Session, id: string) => request(app).delete(`/api/v1/users/${id}`).set(actor.auth);

  it('lets only admins list users', async () => {
    const res = await request(app).get('/api/v1/users').set(admin.auth).expect(200);
    expect(res.body.pagination.total).toBe(2);
    await request(app).get('/api/v1/users').set(dana.auth).expect(403);
    await request(app).get('/api/v1/users').expect(401);
  });

  it('lets users see themselves but not others', async () => {
    await request(app).get(`/api/v1/users/${dana.id}`).set(dana.auth).expect(200);
    await request(app).get(`/api/v1/users/${admin.id}`).set(dana.auth).expect(403);
  });

  it('applies a role change immediately, to tokens already issued', async () => {
    await setRole(dana, dana.id, 'admin').expect(403);
    await setRole(admin, dana.id, 'admin').expect(200);
    await request(app).get('/api/v1/users').set(dana.auth).expect(200);
  });

  it('never leaves the system without an admin', async () => {
    await setRole(admin, admin.id, 'user').expect(409);
    await remove(admin, admin.id).expect(409);
    await setRole(admin, dana.id, 'admin').expect(200);
    await setRole(admin, admin.id, 'user').expect(200);
  });

  it('lets users delete only their own account, which ends their session', async () => {
    await remove(dana, admin.id).expect(403);
    await remove(dana, dana.id).expect(204);
    await request(app).get('/api/v1/auth/me').set(dana.auth).expect(401);
    await remove(admin, dana.id).expect(404);
  });

  it('creates the initial admin only when there is none', async () => {
    const extra = { name: 'Extra', email: 'extra@example.com', password: 'another-pass-1' };
    await expect(container.userService.ensureAdmin(extra)).resolves.toBe(false);
  });
});
