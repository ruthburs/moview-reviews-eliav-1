/**
 * Runs the API with a temporary MongoDB, sample movies and a demo admin, so it can be tried
 * without installing or configuring anything. All data disappears when it stops.
 */
import { randomBytes } from 'node:crypto';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { parseEnv } from '../config/env';
import { start, stopOnSignal } from '../start';
import { addSampleMovies } from './sample-movies';

async function main() {
  const database = await MongoMemoryServer.create();
  try {
    const { container, stop } = await start(
      parseEnv({
        PORT: process.env.PORT,
        MONGODB_URI: database.getUri('movie-reviews'),
        JWT_SECRET: randomBytes(48).toString('hex'),
        ADMIN_NAME: 'Demo Admin',
        ADMIN_EMAIL: 'admin@example.com',
        ADMIN_PASSWORD: 'demo-admin-1',
      }),
    );
    await addSampleMovies(container.movieService);
    console.log('Temporary database: data is lost on exit. The demo admin login is in the README.');
    stopOnSignal(async () => {
      await stop();
      await database.stop();
    });
  } catch (error) {
    await database.stop();
    throw error;
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
