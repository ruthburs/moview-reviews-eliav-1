import 'dotenv/config';
import { parseEnv } from './config/env';
import { start, stopOnSignal } from './start';

async function main() {
  const { stop } = await start(parseEnv(process.env));
  stopOnSignal(stop);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
