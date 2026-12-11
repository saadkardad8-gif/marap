// Creates the demo accounts listed in client/src/lib/accounts.js and their player documents.
// Same code as the admin dashboard's "demo accounts" button. Safe to run again.
//
//   node scripts/seed-demo-accounts.mjs
import { readFileSync } from 'node:fs';
import { seedDemoAccounts } from '../client/src/lib/demoSeed.js';

const env = Object.fromEntries(readFileSync(new URL('../client/.env.pages', import.meta.url), 'utf8')
  .split(/\r?\n/).filter((l) => l && !l.startsWith('#')).map((l) => l.split(/=(.*)/s).slice(0, 2)));

await seedDemoAccounts({ apiKey: env.VITE_FIREBASE_API_KEY, projectId: env.VITE_FIREBASE_PROJECT_ID },
  (r) => console.log(`${r.created ? 'created' : 'updated'}  ${r.username.padEnd(12)} ${r.xp} XP`));
