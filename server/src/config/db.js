import mongoose from 'mongoose';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { env } from './env.js';

let memoryServer = null;
const EMBEDDED_URI = 'mongodb://127.0.0.1:27027/marap';

async function isUp(uri) {
  const conn = mongoose.createConnection(uri, { serverSelectionTimeoutMS: 800 });
  try { await conn.asPromise(); return true; } catch { return false; } finally { await conn.close().catch(() => {}); }
}

export async function connectDB() {
  let uri = env.mongoUri;
  if (!uri && (await isUp(EMBEDDED_URI))) {
    uri = EMBEDDED_URI; // an embedded mongod from a previous run is still up: reuse it
    console.log('[db] reusing embedded MongoDB already running on port 27027');
  }
  if (!uri) {
    // Embedded MongoDB for local development: a real mongod with data kept on disk.
    // Binary + data live in a short path under the user profile (Windows caps executable paths at 260 chars).
    process.env.MONGOMS_DOWNLOAD_DIR ||= path.join(os.homedir(), '.cache', 'mongodb-binaries');
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    const dbPath = process.env.MONGO_DATA_DIR || path.join(os.homedir(), '.marap-data', 'db');
    fs.mkdirSync(dbPath, { recursive: true });
    memoryServer = await MongoMemoryServer.create({ instance: { dbPath, storageEngine: 'wiredTiger', port: 27027 } });
    uri = memoryServer.getUri('marap');
    console.log(`[db] embedded MongoDB running, data in ${dbPath}`);
  }
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri);
  console.log('[db] connected');
}

export async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) await memoryServer.stop({ doCleanup: false });
}
