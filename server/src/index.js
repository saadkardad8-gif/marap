import { env } from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';
import { createApp } from './app.js';
import { seedDatabase } from './data/seed.js';

await connectDB();
await seedDatabase(); // only seeds an empty database
const server = createApp().listen(env.port, () => console.log(`[api] http://localhost:${env.port}`));

const shutdown = async () => {
  server.close();
  await disconnectDB();
  process.exit(0);
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
