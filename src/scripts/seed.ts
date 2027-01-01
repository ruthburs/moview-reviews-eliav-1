import 'dotenv/config';
import { connectDatabase, disconnectDatabase } from '../config/database';
import { parseEnv } from '../config/env';
import { createContainer } from '../container';
import { addSampleMovies } from './sample-movies';

async function main() {
  const env = parseEnv(process.env);
  await connectDatabase(env.MONGODB_URI);
  try {
    const { movieService } = createContainer({ jwtSecret: env.JWT_SECRET, jwtExpiresIn: env.JWT_EXPIRES_IN });
    console.log(`Added ${await addSampleMovies(movieService)} sample movies`);
  } finally {
    await disconnectDatabase();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
