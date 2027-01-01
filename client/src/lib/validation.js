export const CHALLENGE_YEAR = 2027;
export const TOTAL_DAYS = 365;
export const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
export const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function getDayNumber(dateStr) {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return 0;
  const [y, m, d] = dateStr.split('-').map(Number);
  return Math.floor((Date.UTC(y, m - 1, d) - Date.UTC(CHALLENGE_YEAR, 0, 1)) / 86400000) + 1;
}

export function formatReadableDate(dateStr) {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function formatCountdown(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = String(Math.floor(s / 3600)).padStart(2, '0');
  const m = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
  const sec = String(s % 60).padStart(2, '0');
  return `${h}:${m}:${sec}`;
}

export function formatGap(minutes) {
  if (minutes === null || minutes === undefined) return 'Enter both start times & durations';
  if (minutes < 0) return `Overlap of ${Math.abs(minutes)} min — fix schedule`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min gap`;
  if (m === 0) return `${h} hr gap`;
  return `${h} hr ${m} min gap`;
}

function timeToMinutes(hhmm) {
  if (!hhmm || !/^\d{2}:\d{2}$/.test(hhmm)) return null;
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

export function computeWorkoutGap(w1 = {}, w2 = {}) {
  const s1 = timeToMinutes(w1.startTime);
  const s2 = timeToMinutes(w2.startTime);
  const d1 = Number(w1.duration || 0);
  const d2 = Number(w2.duration || 0);
  if (s1 === null || s2 === null || d1 <= 0 || d2 <= 0) return null;
  const first = s1 <= s2 ? { start: s1, dur: d1 } : { start: s2, dur: d2 };
  const second = s1 <= s2 ? { start: s2, dur: d2 } : { start: s1, dur: d1 };
  return second.start - (first.start + first.dur);
}

export function computePagesRead(reading = {}) {
  const s = Number(reading.startPage || 0);
  const e = Number(reading.endPage || 0);
  if (e > 0 && e >= s) return s === 0 ? e : e - s + 1;
  return Math.max(0, Number(reading.pagesRead || 0));
}

export function evaluateClientEntry(entry, settings = {}, hasLocalPhoto = false) {
  const n = entry.nutrition || {};
  const w1 = entry.workouts?.workout1 || {};
  const w2 = entry.workouts?.workout2 || {};
  const h = entry.hydration || {};
  const r = entry.reading || {};

  const minWorkout = Number(settings.minWorkoutMinutes ?? 45);
  const waterTarget = Number(h.targetLitres || settings.dailyWaterTargetLitres || 3.8);
  const minPages = Number(settings.minReadingPages ?? 10);

  const errors = { nutrition: [], workouts: [], hydration: [], reading: [], photo: [] };

  const hasMeal = Boolean(
    n.breakfast?.trim() || n.lunch?.trim() || n.eveningSnacks?.trim() || n.dinner?.trim() || n.otherFood?.trim()
  );
  if (!hasMeal) errors.nutrition.push('Log at least one meal.');
  if (settings.noCheatMeals !== false && n.cheatMeal) errors.nutrition.push('Cheat meal must be No.');
  if (settings.noAlcohol !== false && n.alcoholConsumed) errors.nutrition.push('Alcohol consumed must be No.');

  const d1 = Number(w1.duration || 0);
  const d2 = Number(w2.duration || 0);
  if (!w1.type?.trim()) errors.workouts.push('Workout 1 type required.');
  if (d1 < minWorkout) errors.workouts.push(`Workout 1 needs at least ${minWorkout} min.`);
  if (!w1.location) errors.workouts.push('Select Outdoor/Indoor for Workout 1.');
  if (!w2.type?.trim()) errors.workouts.push('Workout 2 type required.');
  if (d2 < minWorkout) errors.workouts.push(`Workout 2 needs at least ${minWorkout} min.`);
  if (!w2.location) errors.workouts.push('Select Outdoor/Indoor for Workout 2.');
  if (settings.requireOutdoorWorkout !== false && w1.location !== 'outdoor' && w2.location !== 'outdoor') {
    errors.workouts.push('At least one workout must be Outdoor.');
  }
  const gap = computeWorkoutGap(w1, w2);
  if (gap !== null && gap < 0) errors.workouts.push('Workout times overlap.');

  const consumed = Number(h.consumedLitres || 0);
  if (consumed + 1e-6 < waterTarget) {
    errors.hydration.push(`${Math.max(0, waterTarget - consumed).toFixed(2)} L remaining.`);
  }

  const pagesRead = computePagesRead(r);
  if (!r.bookName?.trim()) errors.reading.push('Book name required.');
  if (Number(r.endPage || 0) > 0 && Number(r.startPage || 0) > Number(r.endPage || 0)) {
    errors.reading.push('Ending page must be ≥ starting page.');
  } else if (pagesRead < minPages) {
    errors.reading.push(`Read at least ${minPages} pages (${pagesRead} so far).`);
  }

  const photoOk = hasLocalPhoto || Boolean(entry.photoMeta?.hasLocalPhoto);
  if (settings.requireProgressPhoto !== false && !photoOk) {
    errors.photo.push('Capture and save today’s progress photo.');
  }

  const sectionStatus = {
    nutrition: errors.nutrition.length === 0,
    workouts: errors.workouts.length === 0,
    hydration: errors.hydration.length === 0,
    reading: errors.reading.length === 0,
    photo: errors.photo.length === 0,
  };
  const doneCount = Object.values(sectionStatus).filter(Boolean).length;
  return {
    sectionStatus,
    errors,
    doneCount,
    completionPercent: Math.round((doneCount / 5) * 100),
    allValid: doneCount === 5,
    gapMinutes: gap,
    pagesRead,
    remainingWater: Math.max(0, waterTarget - consumed),
  };
}
