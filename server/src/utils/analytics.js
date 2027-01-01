import {
  TOTAL_DAYS,
  CHALLENGE_YEAR,
  getAllChallengeDates,
  getDayNumber,
  getTodayParts,
} from './dateUtils.js';

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function computeAnalytics(entries = [], books = [], settings = {}) {
  const tz = settings.timezone || 'Asia/Kolkata';
  const todayInfo = getTodayParts(tz);
  const today = todayInfo.date;

  let currentChallengeDay = 1;
  let challengePhase = 'active';
  if (today < `${CHALLENGE_YEAR}-01-01`) {
    currentChallengeDay = 0;
    challengePhase = 'upcoming';
  } else if (today > `${CHALLENGE_YEAR}-12-31`) {
    currentChallengeDay = TOTAL_DAYS;
    challengePhase = 'ended';
  } else {
    currentChallengeDay = getDayNumber(today);
  }

  const entryMap = new Map(entries.map((e) => [e.date, e]));
  const allDates = getAllChallengeDates();

  let daysCompleted = 0;
  let partialDays = 0;
  let missedDays = 0;
  let totalWorkoutsCompleted = 0;
  let totalWorkoutMinutes = 0;
  let totalWaterConsumed = 0;
  let totalPagesRead = 0;
  let totalLocalPhotosMeta = 0;
  let nutritionLoggedDays = 0;
  let nutritionCleanDays = 0;
  let cheatMealDays = 0;
  let alcoholDays = 0;

  // Monthly accumulators
  const monthlyStats = Array.from({ length: 12 }, (_, idx) => ({
    month: idx + 1,
    name: MONTH_NAMES[idx],
    totalDays: 0,
    elapsedDays: 0,
    completed: 0,
    partial: 0,
    missed: 0,
    completionPercent: 0,
    workoutHours: 0,
    waterLitres: 0,
    pagesRead: 0,
  }));

  const heatmap = [];
  let runningStreak = 0;
  let longestStreak = 0;

  for (const date of allDates) {
    const dayNumber = getDayNumber(date);
    const mIdx = Number(date.slice(5, 7)) - 1;
    const mStat = monthlyStats[mIdx];
    mStat.totalDays += 1;

    const entry = entryMap.get(date);
    const isToday = date === today;
    const isFuture = date > today;
    const isPast = date < today;

    let displayStatus = 'future';
    if (entry?.submitted && entry?.status === 'completed') {
      displayStatus = 'completed';
      daysCompleted += 1;
      mStat.completed += 1;
      runningStreak += 1;
      if (runningStreak > longestStreak) longestStreak = runningStreak;
    } else if (isFuture) {
      displayStatus = 'future';
    } else if (isToday) {
      if (entry && (entry.completionPercent > 0 || entry.status === 'partial')) {
        displayStatus = 'partial';
        partialDays += 1;
        mStat.partial += 1;
      } else {
        displayStatus = 'today';
      }
      // Don't break runningStreak yet during today before midnight
    } else if (isPast) {
      runningStreak = 0;
      if (entry && (entry.completionPercent > 0 || entry.status === 'partial')) {
        displayStatus = 'partial';
        partialDays += 1;
        mStat.partial += 1;
      } else {
        displayStatus = 'missed';
        missedDays += 1;
        mStat.missed += 1;
      }
    }

    if (!isFuture) mStat.elapsedDays += 1;

    if (entry) {
      const w1 = Number(entry.workouts?.workout1?.duration || 0);
      const w2 = Number(entry.workouts?.workout2?.duration || 0);
      const minW = Number(settings.minWorkoutMinutes ?? 45);
      if (w1 >= minW) totalWorkoutsCompleted += 1;
      if (w2 >= minW) totalWorkoutsCompleted += 1;
      totalWorkoutMinutes += w1 + w2;
      mStat.workoutHours += (w1 + w2) / 60;

      const water = Number(entry.hydration?.consumedLitres || 0);
      totalWaterConsumed += water;
      mStat.waterLitres += water;

      const pages = Number(entry.reading?.pagesRead || 0);
      totalPagesRead += pages;
      mStat.pagesRead += pages;

      if (entry.photoMeta?.hasLocalPhoto) totalLocalPhotosMeta += 1;

      const n = entry.nutrition || {};
      const loggedMeal = Boolean(
        n.breakfast?.trim() || n.lunch?.trim() || n.eveningSnacks?.trim() || n.dinner?.trim() || n.otherFood?.trim()
      );
      if (loggedMeal) {
        nutritionLoggedDays += 1;
        if (!n.cheatMeal && !n.alcoholConsumed) nutritionCleanDays += 1;
      }
      if (n.cheatMeal) cheatMealDays += 1;
      if (n.alcoholConsumed) alcoholDays += 1;
    }

    heatmap.push({
      date,
      dayNumber,
      month: mIdx + 1,
      status: displayStatus,
      isToday,
      isFuture,
      completionPercent: entry?.completionPercent || 0,
      submitted: Boolean(entry?.submitted),
    });
  }

  // Compute current streak ending today (if completed) or yesterday (if today still in progress)
  let currentStreak = 0;
  if (challengePhase !== 'upcoming') {
    const startIdx = Math.min(currentChallengeDay, TOTAL_DAYS) - 1;
    let cursor = startIdx;
    const todayEntry = entryMap.get(allDates[startIdx]);
    if (!(todayEntry?.submitted && todayEntry?.status === 'completed')) {
      cursor -= 1;
    }
    while (cursor >= 0) {
      const e = entryMap.get(allDates[cursor]);
      if (e?.submitted && e?.status === 'completed') {
        currentStreak += 1;
        cursor -= 1;
      } else {
        break;
      }
    }
  }

  // Finalize monthly stats rounding
  for (const m of monthlyStats) {
    m.completionPercent = m.totalDays > 0 ? Math.round((m.completed / m.totalDays) * 100) : 0;
    m.elapsedCompletionPercent = m.elapsedDays > 0 ? Math.round((m.completed / m.elapsedDays) * 100) : 0;
    m.workoutHours = Number(m.workoutHours.toFixed(1));
    m.waterLitres = Number(m.waterLitres.toFixed(1));
  }

  // Daily consistency trend (last 30 active days or first 30 days of challenge)
  const sliceEnd = Math.max(14, Math.min(currentChallengeDay || 14, TOTAL_DAYS));
  const sliceStart = Math.max(0, sliceEnd - 30);
  const dailyTrend = heatmap.slice(sliceStart, sliceEnd).map((d) => ({
    date: d.date,
    label: `D${d.dayNumber}`,
    completion: d.completionPercent,
    completed: d.status === 'completed' ? 1 : 0,
  }));

  const daysRemaining = Math.max(0, TOTAL_DAYS - daysCompleted);
  const overallCompletionPercent = Number(((daysCompleted / TOTAL_DAYS) * 100).toFixed(1));
  const nutritionConsistencyPercent =
    nutritionLoggedDays > 0 ? Math.round((nutritionCleanDays / nutritionLoggedDays) * 100) : 0;

  const totalBooksCompleted = books.filter((b) => b.status === 'completed').length;

  const todayEntry = entryMap.get(today) || null;

  return {
    today,
    timezone: tz,
    serverNow: todayInfo.timeStr,
    challengeYear: CHALLENGE_YEAR,
    challengePhase,
    totalDays: TOTAL_DAYS,
    currentChallengeDay,
    daysCompleted,
    daysRemaining,
    partialDays,
    missedDays,
    currentStreak,
    longestStreak,
    overallCompletionPercent,
    todayStatus: todayEntry?.submitted && todayEntry?.status === 'completed'
      ? 'completed'
      : todayEntry && todayEntry.completionPercent > 0
      ? 'partial'
      : 'pending',
    todayCompletionPercent: todayEntry?.completionPercent || 0,
    totals: {
      workoutsCompleted: totalWorkoutsCompleted,
      workoutHours: Number((totalWorkoutMinutes / 60).toFixed(1)),
      waterConsumedLitres: Number(totalWaterConsumed.toFixed(2)),
      pagesRead: totalPagesRead,
      booksCompleted: totalBooksCompleted,
      totalBooks: books.length,
      progressPhotos: totalLocalPhotosMeta,
      nutritionLoggedDays,
      nutritionCleanDays,
      nutritionConsistencyPercent,
      cheatMealDays,
      alcoholDays,
    },
    monthlyStats,
    dailyTrend,
    heatmap,
  };
}
