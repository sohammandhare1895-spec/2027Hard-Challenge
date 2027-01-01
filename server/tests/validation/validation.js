import test from 'node:test';
import assert from 'node:assert/strict';
import { getDayNumber, getDateFromDayNumber, isChallengeDate, getAllChallengeDates } from '../src/utils/dateUtils.js';
import { evaluateEntry, computeWorkoutGapMinutes, computePagesRead } from '../src/utils/validation.js';
import { computeAnalytics } from '../src/utils/analytics.js';

const defaultSettings = {
  noCheatMeals: true,
  noAlcohol: true,
  minWorkoutMinutes: 45,
  requireOutdoorWorkout: true,
  dailyWaterTargetLitres: 3.8,
  minReadingPages: 10,
  requireProgressPhoto: true,
  timezone: 'Asia/Kolkata',
};

test('2027 date helpers cover all 365 days accurately', () => {
  assert.equal(getDayNumber('2027-01-01'), 1);
  assert.equal(getDayNumber('2027-12-31'), 365);
  assert.equal(getDateFromDayNumber(1), '2027-01-01');
  assert.equal(getDateFromDayNumber(365), '2027-12-31');
  assert.equal(getAllChallengeDates().length, 365);
  assert.equal(isChallengeDate('2027-02-28'), true);
  assert.equal(isChallengeDate('2027-02-29'), false);
  assert.equal(isChallengeDate('2026-12-31'), false);
});

test('workout gap calculates cleanly even when entered out of order', () => {
  assert.equal(
    computeWorkoutGapMinutes(
      { startTime: '06:00', duration: 45 },
      { startTime: '18:00', duration: 50 }
    ),
    675
  );
  assert.equal(
    computeWorkoutGapMinutes(
      { startTime: '18:00', duration: 45 },
      { startTime: '06:00', duration: 45 }
    ),
    675
  );
});

test('reading page count computes inclusive page range', () => {
  assert.equal(computePagesRead({ startPage: 1, endPage: 10 }), 10);
  assert.equal(computePagesRead({ startPage: 25, endPage: 44 }), 20);
});

test('evaluateEntry accepts a complete valid day', () => {
  const result = evaluateEntry(
    {
      nutrition: { breakfast: 'Oats & eggs', cheatMeal: false, alcoholConsumed: false },
      workouts: {
        workout1: { type: 'Run', duration: 45, startTime: '06:00', location: 'outdoor' },
        workout2: { type: 'Strength', duration: 50, startTime: '18:00', location: 'indoor' },
      },
      hydration: { targetLitres: 3.8, consumedLitres: 4.0 },
      reading: { bookName: 'Atomic Habits', startPage: 1, endPage: 15 },
      photoMeta: { hasLocalPhoto: true },
    },
    defaultSettings
  );
  assert.equal(result.allValid, true);
  assert.equal(result.completionPercent, 100);
});

test('evaluateEntry rejects cheat meal, indoor-only workouts, low water, low pages, missing photo', () => {
  const result = evaluateEntry(
    {
      nutrition: { breakfast: 'Pizza', cheatMeal: true, alcoholConsumed: false },
      workouts: {
        workout1: { type: 'Gym', duration: 30, startTime: '06:00', location: 'indoor' },
        workout2: { type: 'Yoga', duration: 45, startTime: '18:00', location: 'indoor' },
      },
      hydration: { targetLitres: 3.8, consumedLitres: 2.0 },
      reading: { bookName: 'Atomic Habits', startPage: 1, endPage: 5 },
      photoMeta: { hasLocalPhoto: false },
    },
    defaultSettings
  );
  assert.equal(result.allValid, false);
  assert.equal(result.completionPercent, 0);
  assert.equal(result.incompleteSections.length, 5);
});

test('computeAnalytics tracks completed days and streaks', () => {
  const entries = [
    {
      date: '2027-01-01',
      status: 'completed',
      submitted: true,
      completionPercent: 100,
      hydration: { consumedLitres: 3.8 },
      workouts: { workout1: { duration: 45 }, workout2: { duration: 45 } },
      reading: { pagesRead: 15 },
      photoMeta: { hasLocalPhoto: true },
      nutrition: { breakfast: 'Clean' },
    },
  ];
  const analytics = computeAnalytics(entries, [], defaultSettings);
  assert.equal(analytics.daysCompleted, 1);
  assert.equal(analytics.daysRemaining, 364);
  assert.equal(analytics.totals.pagesRead, 15);
  assert.equal(analytics.totals.workoutHours, 1.5);
});
