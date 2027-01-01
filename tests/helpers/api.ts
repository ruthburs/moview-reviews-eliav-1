import type { Express } from 'express';
import request from 'supertest';
import { createApp } from '../../src/app';
import { createContainer } from '../../src/container';

export const PASSWORD = 'correct-horse-1';

export function createTestApp(options: { authRateLimit?: number } = {}) {
  const container = createContainer({
    jwtSecret: 'test-secret-test-secret-test-secret!',
    jwtExpiresIn: '1h',
    bcryptRounds: 4,
  });
  return { container, app: createApp(container, { authRateLimit: options.authRateLimit ?? 10000 }) };
}

export interface Session {
  id: string;
  auth: { Authorization: string };
}

export async function registerUser(app: Express, name: string): Promise<Session> {
  const res = await request(app)
    .post('/api/v1/auth/register')
    .send({ name, email: `${name.toLowerCase()}@example.com`, password: PASSWORD })
    .expect(201);
  return { id: res.body.data.user.id, auth: { Authorization: `Bearer ${res.body.data.token}` } };
}

export async function createAdmin({ app, container }: ReturnType<typeof createTestApp>): Promise<Session> {
  const email = 'root@example.com';
  await container.userService.ensureAdmin({ name: 'Root', email, password: PASSWORD });
  const res = await request(app).post('/api/v1/auth/login').send({ email, password: PASSWORD }).expect(200);
  return { id: res.body.data.user.id, auth: { Authorization: `Bearer ${res.body.data.token}` } };
}
