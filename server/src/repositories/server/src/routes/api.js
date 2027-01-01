import express from 'express';
import {
  getSettings,
  updateSettings,
  listEntries,
  getEntryByDate,
  upsertEntry,
  listBooks,
  getBookById,
  createBook,
  updateBook,
  deleteBook,
  resetAllData,
  restoreAllData,
} from '../repositories/dataStore.js';
import {
  isChallengeDate,
  getDayNumber,
  getTodayParts,
  getSecondsUntilMidnight,
  diffDays,
  TOTAL_DAYS,
} from '../utils/dateUtils.js';
import { evaluateEntry, sanitizeEntryPayload } from '../utils/validation.js';
import { computeAnalytics } from '../utils/analytics.js';
import { getDbState } from '../config/db.js';

const router = express.Router();

const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

function enrichBook(book, today) {
  const totalPages = Math.max(1, Number(book.totalPages || 1));
  const currentPage = Math.max(0, Math.min(totalPages, Number(book.currentPage || 0)));
  const remainingPages = Math.max(0, totalPages - currentPage);
  const totalSpanDays = Math.max(1, diffDays(book.startDate, book.targetDate) + 1);
  const dailyTargetPages = Math.ceil(totalPages / totalSpanDays);
  const remainingDays = Math.max(1, diffDays(today > book.startDate ? today : book.startDate, book.targetDate) + 1);
  const requiredDailyPace = remainingPages > 0 ? Math.ceil(remainingPages / remainingDays) : 0;
  const progressPercent = Math.round((currentPage / totalPages) * 100);
  const isOverdue = book.status !== 'completed' && book.targetDate < today;

  return {
    ...book,
    remainingPages,
    totalSpanDays,
    dailyTargetPages,
    remainingDays,
    requiredDailyPace,
    progressPercent,
    isOverdue,
  };
}

// Health Check
router.get(
  '/health',
  asyncHandler(async (_req, res) => {
    const db = getDbState();
    const settings = await getSettings();
    const tz = settings.timezone || 'Asia/Kolkata';
    const now = getTodayParts(tz);
    res.json({
      ok: true,
      service: '2027-hard-challenge-api',
      db,
      timezone: tz,
      serverDate: now.date,
      serverTime: now.timeStr,
      secondsUntilMidnight: getSecondsUntilMidnight(tz),
    });
  })
);

// Dashboard Bundle
router.get(
  '/dashboard',
  asyncHandler(async (_req, res) => {
    const [settings, entries, books] = await Promise.all([getSettings(), listEntries(), listBooks()]);
    const analytics = computeAnalytics(entries, books, settings);
    const tz = settings.timezone || 'Asia/Kolkata';
    const todayEntry = entries.find((e) => e.date === analytics.today) || null;
    const secondsUntilMidnight = getSecondsUntilMidnight(tz);
    const activeBooks = books.map((b) => enrichBook(b, analytics.today));

    res.json({
      analytics,
      settings,
      todayEntry,
      books: activeBooks,
      secondsUntilMidnight,
      db: getDbState(),
    });
  })
);

// Analytics
router.get(
  '/analytics',
  asyncHandler(async (_req, res) => {
    const [settings, entries, books] = await Promise.all([getSettings(), listEntries(), listBooks()]);
    const analytics = computeAnalytics(entries, books, settings);
    res.json({ analytics, settings });
  })
);

// List All Entries
router.get(
  '/entries',
  asyncHandler(async (_req, res) => {
    const entries = await listEntries();
    res.json({ entries });
  })
);

// Get Single Entry
router.get(
  '/entries/:date',
  asyncHandler(async (req, res) => {
    const { date } = req.params;
    if (!isChallengeDate(date)) {
      return res.status(400).json({ error: 'Invalid challenge date. Must be within 2027-01-01 to 2027-12-31.' });
    }
    const settings = await getSettings();
    const tz = settings.timezone || 'Asia/Kolkata';
    const today = getTodayParts(tz).date;
    const entry = await getEntryByDate(date);
    const evaluation = evaluateEntry(
      entry || { hydration: { targetLitres: settings.dailyWaterTargetLitres } },
      settings
    );
    res.json({
      date,
      dayNumber: getDayNumber(date),
      isFuture: date > today,
      isToday: date === today,
      isPast: date < today,
      today,
      entry,
      evaluation,
      settings,
    });
  })
);

// Save Draft
router.put(
  '/entries/:date/draft',
  asyncHandler(async (req, res) => {
    const { date } = req.params;
    if (!isChallengeDate(date)) {
      return res.status(400).json({ error: 'Invalid challenge date.' });
    }
    const settings = await getSettings();
    const existing = await getEntryByDate(date);
    if (existing?.submitted && existing?.status === 'completed') {
      return res.status(409).json({
        error: 'This day is already completed and locked. Duplicate edits are prevented.',
      });
    }

    const sanitized = sanitizeEntryPayload(req.body, settings);
    const evaluation = evaluateEntry(sanitized, settings);

    const status = evaluation.hasAnyActivity ? 'partial' : 'not_started';
    const saved = await upsertEntry(date, {
      ...sanitized,
      status,
      submitted: false,
      submittedAt: null,
      sectionStatus: evaluation.sectionStatus,
      completionPercent: evaluation.completionPercent,
    });

    res.json({
      message: `Draft saved for Day ${getDayNumber(date)} (${date}).`,
      entry: saved,
      evaluation,
    });
  })
);

// Submit Daily Challenge
router.post(
  '/entries/:date/submit',
  asyncHandler(async (req, res) => {
    const { date } = req.params;
    if (!isChallengeDate(date)) {
      return res.status(400).json({ error: 'Invalid challenge date.' });
    }
    const settings = await getSettings();
    const tz = settings.timezone || 'Asia/Kolkata';
    const today = getTodayParts(tz).date;

    if (date > today) {
      return res.status(400).json({
        error: 'Future dates cannot be submitted. Return on that day to complete your challenge.',
      });
    }

    const existing = await getEntryByDate(date);
    if (existing?.submitted && existing?.status === 'completed') {
      return res.status(409).json({
        error: `Day ${getDayNumber(date)} has already been submitted and completed. Duplicate submissions are blocked.`,
      });
    }

    const sanitized = sanitizeEntryPayload(req.body, settings);
    const evaluation = evaluateEntry(sanitized, settings);

    if (!evaluation.allValid) {
      // Preserve incomplete entry for review, do NOT mark as completed
      const preserved = await upsertEntry(date, {
        ...sanitized,
        status: evaluation.hasAnyActivity ? 'partial' : 'missed',
        submitted: false,
        submittedAt: null,
        sectionStatus: evaluation.sectionStatus,
        completionPercent: evaluation.completionPercent,
      });

      return res.status(422).json({
        error: 'Daily challenge incomplete. Your progress has been saved for review, but this day is NOT marked completed.',
        incompleteSections: evaluation.incompleteSections,
        validationErrors: evaluation.errors,
        entry: preserved,
        evaluation,
      });
    }

    const saved = await upsertEntry(date, {
      ...sanitized,
      status: 'completed',
      submitted: true,
      submittedAt: new Date(),
      sectionStatus: evaluation.sectionStatus,
      completionPercent: 100,
    });

    // Update linked Reading Planner book progress automatically if selected
    if (sanitized.reading.bookId && sanitized.reading.endPage > 0) {
      try {
        const book = await getBookById(sanitized.reading.bookId);
        if (book) {
          const nextPage = Math.min(book.totalPages, Math.max(book.currentPage || 0, sanitized.reading.endPage));
          const completed = nextPage >= book.totalPages;
          await updateBook(sanitized.reading.bookId, {
            currentPage: nextPage,
            status: completed ? 'completed' : 'reading',
            completedAt: completed ? new Date() : book.completedAt,
          });
        }
      } catch {
        // Non-fatal if book was removed
      }
    }

    const [entries, books] = await Promise.all([listEntries(), listBooks()]);
    const analytics = computeAnalytics(entries, books, settings);
    const dayNum = getDayNumber(date);
    const remaining = Math.max(0, TOTAL_DAYS - analytics.daysCompleted);

    res.json({
      message: `Day ${dayNum} Completed! ${remaining} days remaining. Keep going!`,
      entry: saved,
      evaluation,
      analytics,
    });
  })
);

// ---------- READING PLANNER BOOKS ----------
router.get(
  '/books',
  asyncHandler(async (_req, res) => {
    const [settings, books] = await Promise.all([getSettings(), listBooks()]);
    const today = getTodayParts(settings.timezone || 'Asia/Kolkata').date;
    res.json({ books: books.map((b) => enrichBook(b, today)), today });
  })
);

router.post(
  '/books',
  asyncHandler(async (req, res) => {
    const settings = await getSettings();
    const today = getTodayParts(settings.timezone || 'Asia/Kolkata').date;
    const { title, author, category, totalPages, currentPage, startDate, targetDate, status, notes, color } =
      req.body || {};

    if (!title || !String(title).trim()) {
      return res.status(400).json({ error: 'Book title is required.' });
    }
    const pages = Number(totalPages);
    if (!Number.isFinite(pages) || pages < 1 || pages > 5000) {
      return res.status(400).json({ error: 'Total pages must be between 1 and 5000.' });
    }
    if (!isChallengeDate(startDate) || !isChallengeDate(targetDate)) {
      return res.status(400).json({ error: 'Start and target dates must be valid 2027 dates.' });
    }
    if (targetDate < startDate) {
      return res.status(400).json({ error: 'Target completion date must be on or after the start date.' });
    }

    const cur = Math.max(0, Math.min(pages, Number(currentPage || 0)));
    const resolvedStatus =
      cur >= pages ? 'completed' : status && ['planned', 'reading', 'completed'].includes(status) ? status : cur > 0 ? 'reading' : 'planned';

    const book = await createBook({
      title: String(title).trim(),
      author: String(author || '').trim(),
      category: category || 'self-improvement',
      totalPages: pages,
      currentPage: resolvedStatus === 'completed' ? pages : cur,
      startDate,
      targetDate,
      status: resolvedStatus,
      completedAt: resolvedStatus === 'completed' ? new Date() : null,
      notes: String(notes || '').trim(),
      color: color || '#FF5C1A',
    });

    res.status(201).json({ book: enrichBook(book, today) });
  })
);

router.put(
  '/books/:id',
  asyncHandler(async (req, res) => {
    const settings = await getSettings();
    const today = getTodayParts(settings.timezone || 'Asia/Kolkata').date;
    const existing = await getBookById(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Book not found.' });

    const patch = {};
    if (req.body.title !== undefined) patch.title = String(req.body.title).trim();
    if (req.body.author !== undefined) patch.author = String(req.body.author).trim();
    if (req.body.category !== undefined) patch.category = req.body.category;
    if (req.body.notes !== undefined) patch.notes = String(req.body.notes).trim();
    if (req.body.color !== undefined) patch.color = req.body.color;

    const totalPages = req.body.totalPages !== undefined ? Number(req.body.totalPages) : existing.totalPages;
    if (!Number.isFinite(totalPages) || totalPages < 1) {
      return res.status(400).json({ error: 'Total pages must be a positive number.' });
    }
    patch.totalPages = totalPages;

    const startDate = req.body.startDate ?? existing.startDate;
    const targetDate = req.body.targetDate ?? existing.targetDate;
    if (!isChallengeDate(startDate) || !isChallengeDate(targetDate) || targetDate < startDate) {
      return res.status(400).json({ error: 'Invalid reading timeline dates.' });
    }
    patch.startDate = startDate;
    patch.targetDate = targetDate;

    let currentPage = req.body.currentPage !== undefined ? Number(req.body.currentPage) : existing.currentPage;
    currentPage = Math.max(0, Math.min(totalPages, currentPage));
    patch.currentPage = currentPage;

    if (req.body.status && ['planned', 'reading', 'completed'].includes(req.body.status)) {
      patch.status = req.body.status;
      if (req.body.status === 'completed') {
        patch.currentPage = totalPages;
        patch.completedAt = existing.completedAt || new Date();
      } else {
        patch.completedAt = null;
      }
    } else if (currentPage >= totalPages) {
      patch.status = 'completed';
      patch.completedAt = existing.completedAt || new Date();
    } else if (currentPage > 0) {
      patch.status = 'reading';
      patch.completedAt = null;
    }

    const updated = await updateBook(req.params.id, patch);
    res.json({ book: enrichBook(updated, today) });
  })
);

router.delete(
  '/books/:id',
  asyncHandler(async (req, res) => {
    const ok = await deleteBook(req.params.id);
    if (!ok) return res.status(404).json({ error: 'Book not found.' });
    res.json({ deleted: true });
  })
);

// ---------- SETTINGS ----------
router.get(
  '/settings',
  asyncHandler(async (_req, res) => {
    const settings = await getSettings();
    res.json({ settings });
  })
);

router.put(
  '/settings',
  asyncHandler(async (req, res) => {
    const patch = { ...req.body };
    if (patch.dailyWaterTargetLitres !== undefined) {
      const v = Number(patch.dailyWaterTargetLitres);
      if (!Number.isFinite(v) || v < 0.5 || v > 10) {
        return res.status(400).json({ error: 'Daily water target must be between 0.5 and 10 litres.' });
      }
      patch.dailyWaterTargetLitres = Number(v.toFixed(2));
    }
    if (patch.minWorkoutMinutes !== undefined) {
      const v = Number(patch.minWorkoutMinutes);
      if (!Number.isFinite(v) || v < 10 || v > 180) {
        return res.status(400).json({ error: 'Minimum workout duration must be between 10 and 180 minutes.' });
      }
      patch.minWorkoutMinutes = Math.round(v);
    }
    if (patch.minReadingPages !== undefined) {
      const v = Number(patch.minReadingPages);
      if (!Number.isFinite(v) || v < 1 || v > 200) {
        return res.status(400).json({ error: 'Minimum reading pages must be between 1 and 200.' });
      }
      patch.minReadingPages = Math.round(v);
    }
    if (patch.reminderTime !== undefined && !/^\d{2}:\d{2}$/.test(patch.reminderTime)) {
      return res.status(400).json({ error: 'Reminder time must be in HH:MM format.' });
    }
    const settings = await updateSettings(patch);
    res.json({ settings, message: 'Settings updated.' });
  })
);

// ---------- EXPORT / RESTORE / RESET ----------
router.get(
  '/export/json',
  asyncHandler(async (_req, res) => {
    const [settings, entries, books] = await Promise.all([getSettings(), listEntries(), listBooks()]);
    const payload = {
      app: '2027 Hard Challenge',
      exportedAt: new Date().toISOString(),
      note: 'Private progress photos are stored strictly in browser IndexedDB and never uploaded to this server.',
      settings,
      entries,
      books,
    };
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename="2027-hard-challenge-backup.json"');
    res.send(JSON.stringify(payload, null, 2));
  })
);

router.get(
  '/export/csv',
  asyncHandler(async (_req, res) => {
    const entries = await listEntries();
    const esc = (v) => `"${String(v ?? '').replaceAll('"', '""')}"`;
    const headers = [
      'Date',
      'Day',
      'Status',
      'Submitted',
      'Completion%',
      'Breakfast',
      'Lunch',
      'EveningSnacks',
      'Dinner',
      'CheatMeal',
      'Alcohol',
      'Workout1Type',
      'Workout1Min',
      'Workout1Location',
      'Workout2Type',
      'Workout2Min',
      'Workout2Location',
      'WorkoutGapMin',
      'WaterConsumedL',
      'WaterTargetL',
      'BookName',
      'PagesRead',
      'HasLocalPhoto',
    ];
    const rows = entries.map((e) => [
      e.date,
      e.dayNumber,
      e.status,
      e.submitted,
      e.completionPercent,
      e.nutrition?.breakfast,
      e.nutrition?.lunch,
      e.nutrition?.eveningSnacks,
      e.nutrition?.dinner,
      e.nutrition?.cheatMeal,
      e.nutrition?.alcoholConsumed,
      e.workouts?.workout1?.type,
      e.workouts?.workout1?.duration,
      e.workouts?.workout1?.location,
      e.workouts?.workout2?.type,
      e.workouts?.workout2?.duration,
      e.workouts?.workout2?.location,
      e.workouts?.gapMinutes ?? '',
      e.hydration?.consumedLitres ?? 0,
      e.hydration?.targetLitres ?? 3.8,
      e.reading?.bookName,
      e.reading?.pagesRead ?? 0,
      e.photoMeta?.hasLocalPhoto ?? false,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="2027-hard-challenge-progress.csv"');
    res.send(csv);
  })
);

router.post(
  '/restore',
  asyncHandler(async (req, res) => {
    const { entries, books, settings } = req.body || {};
    if (!Array.isArray(entries) || !Array.isArray(books)) {
      return res.status(400).json({ error: 'Invalid backup file. Expected arrays for entries and books.' });
    }
    const result = await restoreAllData({ entries, books, settings });
    res.json({ message: 'Backup restored successfully.', ...result });
  })
);

router.post(
  '/reset',
  asyncHandler(async (req, res) => {
    if (req.body?.confirm !== 'RESET 2027') {
      return res.status(400).json({ error: 'Confirmation phrase must be exactly "RESET 2027".' });
    }
    await resetAllData();
    res.json({ message: 'All server challenge data has been reset.' });
  })
);

export default router;
