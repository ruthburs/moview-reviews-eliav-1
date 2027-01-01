import type { Server } from 'node:http';
import { createApp } from './app';
import { connectDatabase, disconnectDatabase } from './config/database';
import type { Env } from './config/env';
import { createContainer } from './container';

export async function start(env: Env) {
  await connectDatabase(env.MONGODB_URI);
  const container = createContainer({ jwtSecret: env.JWT_SECRET, jwtExpiresIn: env.JWT_EXPIRES_IN });

  if (env.ADMIN_EMAIL && env.ADMIN_PASSWORD) {
    const created = await container.userService.ensureAdmin({
      name: env.ADMIN_NAME,
      email: env.ADMIN_EMAIL,
      password: env.ADMIN_PASSWORD,
    });
    if (created) console.log(`Created the first admin: ${env.ADMIN_EMAIL}`);
  }

  const app = createApp(container);
  const server = await new Promise<Server>((resolve, reject) => {
    const listening = app.listen(env.PORT, (error?: Error) => (error ? reject(error) : resolve(listening)));
  });
  console.log(`API:     http://localhost:${env.PORT}/api/v1`);
  console.log(`Swagger: http://localhost:${env.PORT}/api-docs`);

  const stop = async () => {
    await new Promise((resolve) => {
      server.close(resolve);
      server.closeIdleConnections();
    });
    await disconnectDatabase();
  };
  return { container, stop };
}

/** Finishes running requests before exiting on Ctrl+C or a stop request from the host. */
export function stopOnSignal(stop: () => Promise<void>): void {
  for (const signal of ['SIGINT', 'SIGTERM'] as const) {
    process.once(signal, () => {
      stop().then(
        () => process.exit(0),
        (error) => {
          console.error(error);
          process.exit(1);
        },
      );
    });
  }
}
