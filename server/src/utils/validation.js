function timeToMinutes(hhmm) {
  if (!hhmm || !/^\d{2}:\d{2}$/.test(hhmm)) return null;
  const [h, m] = hhmm.split(':').map(Number);
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
}

export function computeWorkoutGapMinutes(w1 = {}, w2 = {}) {
  const s1 = timeToMinutes(w1.startTime);
  const s2 = timeToMinutes(w2.startTime);
  const d1 = Number(w1.duration || 0);
  const d2 = Number(w2.duration || 0);
  if (s1 === null || s2 === null || d1 <= 0 || d2 <= 0) return null;
  const first = s1 <= s2 ? { start: s1, dur: d1 } : { start: s2, dur: d2 };
  const second = s1 <= s2 ? { start: s2, dur: d2 } : { start: s1, dur: d1 };
  const gap = second.start - (first.start + first.dur);
  return gap;
}

export function computePagesRead(reading = {}) {
  const start = Number(reading.startPage || 0);
  const end = Number(reading.endPage || 0);
  if (end > 0 && end >= start) {
    return start === 0 ? end : end - start + 1;
  }
  return Math.max(0, Number(reading.pagesRead || 0));
}

export function evaluateEntry(entry, settings) {
  const nutrition = entry.nutrition || {};
  const w1 = entry.workouts?.workout1 || {};
  const w2 = entry.workouts?.workout2 || {};
  const hydration = entry.hydration || {};
  const reading = entry.reading || {};
  const photoMeta = entry.photoMeta || {};

  const minWorkout = Number(settings.minWorkoutMinutes ?? 45);
  const waterTarget = Number(hydration.targetLitres || settings.dailyWaterTargetLitres || 3.8);
  const minPages = Number(settings.minReadingPages ?? 10);

  const errors = {
    nutrition: [],
    workouts: [],
    hydration: [],
    reading: [],
    photo: [],
  };

  // Section 1: Nutrition
  const hasMeal = Boolean(
    (nutrition.breakfast || '').trim() ||
      (nutrition.lunch || '').trim() ||
      (nutrition.eveningSnacks || '').trim() ||
      (nutrition.dinner || '').trim() ||
      (nutrition.otherFood || '').trim()
  );
  if (!hasMeal) errors.nutrition.push('Log at least one meal for the day.');
  if (settings.noCheatMeals !== false && nutrition.cheatMeal) {
    errors.nutrition.push('Cheat meal recorded — violates nutrition protocol.');
  }
  if (settings.noAlcohol !== false && nutrition.alcoholConsumed) {
    errors.nutrition.push('Alcohol consumed — violates discipline protocol.');
  }

  // Section 2: Workouts
  const w1Dur = Number(w1.duration || 0);
  const w2Dur = Number(w2.duration || 0);
  const w1Ok = w1Dur >= minWorkout && Boolean((w1.type || '').trim()) && Boolean(w1.location);
  const w2Ok = w2Dur >= minWorkout && Boolean((w2.type || '').trim()) && Boolean(w2.location);
  if (!w1.type?.trim()) errors.workouts.push('Workout 1 type is required.');
  if (w1Dur < minWorkout) errors.workouts.push(`Workout 1 must be at least ${minWorkout} minutes.`);
  if (!w1.location) errors.workouts.push('Select Outdoor or Indoor for Workout 1.');
  if (!w2.type?.trim()) errors.workouts.push('Workout 2 type is required.');
  if (w2Dur < minWorkout) errors.workouts.push(`Workout 2 must be at least ${minWorkout} minutes.`);
  if (!w2.location) errors.workouts.push('Select Outdoor or Indoor for Workout 2.');
  if (settings.requireOutdoorWorkout !== false) {
    const hasOutdoor = w1.location === 'outdoor' || w2.location === 'outdoor';
    if (!hasOutdoor) errors.workouts.push('At least one workout must be outdoors.');
  }
  const gapMinutes = computeWorkoutGapMinutes(w1, w2);
  if (w1Ok && w2Ok && gapMinutes !== null && gapMinutes < 0) {
    errors.workouts.push('Workout time slots overlap — adjust start times.');
  }

  // Section 3: Hydration
  const consumed = Number(hydration.consumedLitres || 0);
  if (consumed + 1e-6 < waterTarget) {
    const rem = Math.max(0, waterTarget - consumed).toFixed(2);
    errors.hydration.push(`Drink ${rem} L more water to reach ${waterTarget} L target.`);
  }

  // Section 4: Reading
  const pagesRead = computePagesRead(reading);
  if (!reading.bookName?.trim()) errors.reading.push('Book name is required.');
  if (pagesRead < minPages) {
    errors.reading.push(`Read at least ${minPages} pages (currently ${pagesRead}).`);
  }
  if (Number(reading.endPage || 0) > 0 && Number(reading.startPage || 0) > Number(reading.endPage || 0)) {
    errors.reading.push('Ending page cannot be less than starting page.');
  }

  // Section 5: Progress Photo
  if (settings.requireProgressPhoto !== false && !photoMeta.hasLocalPhoto) {
    errors.photo.push('Capture and save today’s private progress photo (stored locally in IndexedDB).');
  }

  const sectionStatus = {
    nutrition: errors.nutrition.length === 0,
    workouts: errors.workouts.length === 0,
    hydration: errors.hydration.length === 0,
    reading: errors.reading.length === 0,
    photo: errors.photo.length === 0,
  };

  const completedSections = Object.values(sectionStatus).filter(Boolean).length;
  const completionPercent = Math.round((completedSections / 5) * 100);
  const allValid = completedSections === 5;
  const incompleteSections = Object.entries(sectionStatus)
    .filter(([, ok]) => !ok)
    .map(([name]) => name);

  const hasAnyActivity =
    hasMeal ||
    w1Dur > 0 ||
    w2Dur > 0 ||
    consumed > 0 ||
    pagesRead > 0 ||
    Boolean(reading.bookName?.trim()) ||
    Boolean(photoMeta.hasLocalPhoto) ||
    Boolean(nutrition.notes?.trim());

  return {
    sectionStatus,
    completionPercent,
    allValid,
    incompleteSections,
    errors,
    gapMinutes,
    pagesRead,
    hasAnyActivity,
  };
}

export function sanitizeEntryPayload(raw = {}, settings = {}) {
  const nutrition = {
    breakfast: String(raw.nutrition?.breakfast ?? '').slice(0, 1000),
    lunch: String(raw.nutrition?.lunch ?? '').slice(0, 1000),
    eveningSnacks: String(raw.nutrition?.eveningSnacks ?? '').slice(0, 1000),
    dinner: String(raw.nutrition?.dinner ?? '').slice(0, 1000),
    otherFood: String(raw.nutrition?.otherFood ?? '').slice(0, 1000),
    cheatMeal: Boolean(raw.nutrition?.cheatMeal),
    alcoholConsumed: Boolean(raw.nutrition?.alcoholConsumed),
    notes: String(raw.nutrition?.notes ?? '').slice(0, 2000),
  };

  const cleanWorkout = (w = {}) => ({
    type: String(w.type ?? '').slice(0, 120),
    duration: Math.max(0, Math.min(720, Number(w.duration || 0))),
    startTime: /^\d{2}:\d{2}$/.test(String(w.startTime || '')) ? String(w.startTime) : '',
    location: ['outdoor', 'indoor', ''].includes(w.location) ? w.location : '',
    description: String(w.description ?? '').slice(0, 1000),
  });

  const w1 = cleanWorkout(raw.workouts?.workout1);
  const w2 = cleanWorkout(raw.workouts?.workout2);
  const gapMinutes = computeWorkoutGapMinutes(w1, w2);

  const targetLitres = Math.max(
    0.5,
    Math.min(15, Number(raw.hydration?.targetLitres ?? settings.dailyWaterTargetLitres ?? 3.8))
  );
  const consumedLitres = Math.max(0, Math.min(20, Number(raw.hydration?.consumedLitres || 0)));
  const logs = Array.isArray(raw.hydration?.logs)
    ? raw.hydration.logs.slice(-100).map((l) => ({
        amountLitres: Number(l.amountLitres || 0),
        timestamp: l.timestamp ? new Date(l.timestamp) : new Date(),
      }))
    : [];

  const readingRaw = {
    bookId: String(raw.reading?.bookId ?? '').slice(0, 100),
    bookName: String(raw.reading?.bookName ?? '').slice(0, 200),
    author: String(raw.reading?.author ?? '').slice(0, 150),
    startPage: Math.max(0, Math.min(5000, Number(raw.reading?.startPage || 0))),
    endPage: Math.max(0, Math.min(5000, Number(raw.reading?.endPage || 0))),
    pagesRead: Math.max(0, Math.min(5000, Number(raw.reading?.pagesRead || 0))),
    dailyLearning: String(raw.reading?.dailyLearning ?? '').slice(0, 3000),
    importantQuotes: String(raw.reading?.importantQuotes ?? '').slice(0, 2000),
    application: String(raw.reading?.application ?? '').slice(0, 2000),
  };
  readingRaw.pagesRead = computePagesRead(readingRaw);

  const photoMeta = {
    hasLocalPhoto: Boolean(raw.photoMeta?.hasLocalPhoto),
    capturedAt: raw.photoMeta?.capturedAt ? new Date(raw.photoMeta.capturedAt) : null,
    storage: 'indexeddb-local',
  };

  return {
    nutrition,
    workouts: { workout1: w1, workout2: w2, gapMinutes },
    hydration: {
      targetLitres: Number(targetLitres.toFixed(2)),
      consumedLitres: Number(consumedLitres.toFixed(2)),
      logs,
    },
    reading: readingRaw,
    photoMeta,
  };
}
