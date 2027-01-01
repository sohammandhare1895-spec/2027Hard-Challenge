import crypto from 'node:crypto';
import { DailyEntry } from '../models/DailyEntry.js';
import { Book } from '../models/Book.js';
import { Settings } from '../models/Settings.js';
import { getDbState, readFallbackData, writeFallbackData } from '../config/db.js';
import { getDayNumber } from '../utils/dateUtils.js';

export const DEFAULT_SETTINGS = {
  key: 'default',
  nutritionPlanName: 'Clean Whole-Food Protocol',
  noCheatMeals: true,
  noAlcohol: true,
  workoutCount: 2,
  minWorkoutMinutes: 45,
  requireOutdoorWorkout: true,
  dailyWaterTargetLitres: 3.8,
  minReadingPages: 10,
  requireProgressPhoto: true,
  reminderTime: '21:00',
  warningHoursBeforeMidnight: 3,
  theme: 'dark',
  timezone: 'Asia/Kolkata',
  athleteName: 'Operator',
};

function isMongo() {
  return getDbState().mode === 'mongodb';
}

function toPlain(doc) {
  if (!doc) return null;
  if (typeof doc.toObject === 'function') {
    const obj = doc.toObject();
    if (obj._id) obj._id = String(obj._id);
    return obj;
  }
  return structuredClone(doc);
}

// ---------- SETTINGS ----------
export async function getSettings() {
  if (isMongo()) {
    let doc = await Settings.findOne({ key: 'default' });
    if (!doc) {
      doc = await Settings.create(DEFAULT_SETTINGS);
    }
    return toPlain(doc);
  }
  const data = await readFallbackData();
  if (!data.settings) {
    data.settings = { ...DEFAULT_SETTINGS, updatedAt: new Date().toISOString() };
    await writeFallbackData(data);
  }
  return toPlain(data.settings);
}

export async function updateSettings(patch) {
  const allowed = {};
  const fields = [
    'nutritionPlanName',
    'noCheatMeals',
    'noAlcohol',
    'workoutCount',
    'minWorkoutMinutes',
    'requireOutdoorWorkout',
    'dailyWaterTargetLitres',
    'minReadingPages',
    'requireProgressPhoto',
    'reminderTime',
    'warningHoursBeforeMidnight',
    'theme',
    'timezone',
    'athleteName',
  ];
  for (const key of fields) {
    if (patch[key] !== undefined) allowed[key] = patch[key];
  }

  if (isMongo()) {
    const doc = await Settings.findOneAndUpdate(
      { key: 'default' },
      { $set: allowed, $setOnInsert: DEFAULT_SETTINGS },
      { new: true, upsert: true, runValidators: true }
    );
    return toPlain(doc);
  }
  const data = await readFallbackData();
  data.settings = {
    ...DEFAULT_SETTINGS,
    ...(data.settings || {}),
    ...allowed,
    updatedAt: new Date().toISOString(),
  };
  await writeFallbackData(data);
  return toPlain(data.settings);
}

// ---------- DAILY ENTRIES ----------
export async function listEntries() {
  if (isMongo()) {
    const docs = await DailyEntry.find().sort({ date: 1 }).lean();
    return docs.map((d) => ({ ...d, _id: String(d._id) }));
  }
  const data = await readFallbackData();
  return [...data.entries].sort((a, b) => a.date.localeCompare(b.date));
}

export async function getEntryByDate(date) {
  if (isMongo()) {
    const doc = await DailyEntry.findOne({ date }).lean();
    return doc ? { ...doc, _id: String(doc._id) } : null;
  }
  const data = await readFallbackData();
  return data.entries.find((e) => e.date === date) || null;
}

export async function upsertEntry(date, payload) {
  const record = {
    ...payload,
    date,
    dayNumber: getDayNumber(date),
  };

  if (isMongo()) {
    const doc = await DailyEntry.findOneAndUpdate(
      { date },
      { $set: record },
      { new: true, upsert: true, runValidators: true }
    );
    return toPlain(doc);
  }
  const data = await readFallbackData();
  const idx = data.entries.findIndex((e) => e.date === date);
  const nowIso = new Date().toISOString();
  if (idx >= 0) {
    data.entries[idx] = { ...data.entries[idx], ...record, updatedAt: nowIso };
    await writeFallbackData(data);
    return toPlain(data.entries[idx]);
  }
  const created = { _id: crypto.randomUUID(), ...record, createdAt: nowIso, updatedAt: nowIso };
  data.entries.push(created);
  await writeFallbackData(data);
  return toPlain(created);
}

// ---------- BOOKS ----------
export async function listBooks() {
  if (isMongo()) {
    const docs = await Book.find().sort({ startDate: 1, createdAt: -1 }).lean();
    return docs.map((b) => ({ ...b, _id: String(b._id) }));
  }
  const data = await readFallbackData();
  return [...data.books].sort((a, b) => (a.startDate || '').localeCompare(b.startDate || ''));
}

export async function getBookById(id) {
  if (isMongo()) {
    const doc = await Book.findById(id).lean();
    return doc ? { ...doc, _id: String(doc._id) } : null;
  }
  const data = await readFallbackData();
  return data.books.find((b) => String(b._id) === String(id)) || null;
}

export async function createBook(payload) {
  if (isMongo()) {
    const doc = await Book.create(payload);
    return toPlain(doc);
  }
  const data = await readFallbackData();
  const nowIso = new Date().toISOString();
  const book = { _id: crypto.randomUUID(), ...payload, createdAt: nowIso, updatedAt: nowIso };
  data.books.push(book);
  await writeFallbackData(data);
  return toPlain(book);
}

export async function updateBook(id, patch) {
  if (isMongo()) {
    const doc = await Book.findByIdAndUpdate(id, { $set: patch }, { new: true, runValidators: true });
    return toPlain(doc);
  }
  const data = await readFallbackData();
  const idx = data.books.findIndex((b) => String(b._id) === String(id));
  if (idx === -1) return null;
  data.books[idx] = { ...data.books[idx], ...patch, updatedAt: new Date().toISOString() };
  await writeFallbackData(data);
  return toPlain(data.books[idx]);
}

export async function deleteBook(id) {
  if (isMongo()) {
    const doc = await Book.findByIdAndDelete(id);
    return Boolean(doc);
  }
  const data = await readFallbackData();
  const before = data.books.length;
  data.books = data.books.filter((b) => String(b._id) !== String(id));
  if (data.books.length === before) return false;
  await writeFallbackData(data);
  return true;
}

// ---------- RESET & RESTORE ----------
export async function resetAllData() {
  if (isMongo()) {
    await Promise.all([DailyEntry.deleteMany({}), Book.deleteMany({}), Settings.deleteMany({})]);
    await Settings.create(DEFAULT_SETTINGS);
    return true;
  }
  await writeFallbackData({
    entries: [],
    books: [],
    settings: { ...DEFAULT_SETTINGS, updatedAt: new Date().toISOString() },
  });
  return true;
}

export async function restoreAllData({ entries = [], books = [], settings = null }) {
  if (isMongo()) {
    await Promise.all([DailyEntry.deleteMany({}), Book.deleteMany({})]);
    if (Array.isArray(entries) && entries.length > 0) {
      const cleaned = entries.map(({ _id, __v, ...rest }) => rest);
      await DailyEntry.insertMany(cleaned, { ordered: false });
    }
    if (Array.isArray(books) && books.length > 0) {
      const cleaned = books.map(({ __v, ...rest }) => rest);
      await Book.insertMany(cleaned, { ordered: false });
    }
    if (settings) {
      await updateSettings(settings);
    }
    return { entriesCount: entries.length, booksCount: books.length };
  }
  await writeFallbackData({
    entries: Array.isArray(entries) ? entries : [],
    books: Array.isArray(books) ? books : [],
    settings: settings ? { ...DEFAULT_SETTINGS, ...settings } : { ...DEFAULT_SETTINGS },
  });
  return { entriesCount: entries.length, booksCount: books.length };
}
