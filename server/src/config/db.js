import fs from 'node:fs/promises';
import path from 'node:path';
import mongoose from 'mongoose';

const DEFAULT_FALLBACK_FILE = path.resolve(process.cwd(), '.data', 'fallback-store.json');

let dbState = {
  mode: 'disconnected', // 'mongodb' | 'local-json-fallback'
  uri: '',
  lastError: null,
  fallbackFile: DEFAULT_FALLBACK_FILE,
};

export function getDbState() {
  return {
    mode: dbState.mode,
    connected: dbState.mode === 'mongodb' ? mongoose.connection.readyState === 1 : true,
    lastError: dbState.lastError,
  };
}

export async function connectDatabase() {
  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/2027_hard_challenge';
  const allowFallback = String(process.env.FALLBACK_TO_JSON || 'true').toLowerCase() !== 'false';
  dbState.uri = uri;

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 3500,
    });
    dbState.mode = 'mongodb';
    dbState.lastError = null;
    console.log(`[DB] Connected to MongoDB: ${uri.replace(/\/\/([^:]+):([^@]+)@/, '//***:***@')}`);
    return dbState;
  } catch (err) {
    dbState.lastError = err.message;
    if (!allowFallback) {
      throw new Error(`MongoDB connection failed and FALLBACK_TO_JSON=false: ${err.message}`);
    }
    await ensureFallbackFile();
    dbState.mode = 'local-json-fallback';
    console.warn(`[DB] MongoDB unreachable (${err.message}). Running in local JSON fallback mode at ${dbState.fallbackFile}`);
    return dbState;
  }
}

export async function ensureFallbackFile() {
  const dir = path.dirname(dbState.fallbackFile);
  await fs.mkdir(dir, { recursive: true });
  try {
    await fs.access(dbState.fallbackFile);
  } catch {
    const initial = { entries: [], books: [], settings: null };
    await fs.writeFile(dbState.fallbackFile, JSON.stringify(initial, null, 2), 'utf8');
  }
}

export async function readFallbackData() {
  await ensureFallbackFile();
  const raw = await fs.readFile(dbState.fallbackFile, 'utf8');
  const parsed = JSON.parse(raw);
  return {
    entries: Array.isArray(parsed.entries) ? parsed.entries : [],
    books: Array.isArray(parsed.books) ? parsed.books : [],
    settings: parsed.settings || null,
  };
}

export async function writeFallbackData(data) {
  await ensureFallbackFile();
  const tmpFile = `${dbState.fallbackFile}.tmp`;
  await fs.writeFile(tmpFile, JSON.stringify(data, null, 2), 'utf8');
  await fs.rename(tmpFile, dbState.fallbackFile);
}
