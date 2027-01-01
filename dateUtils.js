export const DEFAULT_TIMEZONE = process.env.CHALLENGE_TIMEZONE || 'Asia/Kolkata';
export const CHALLENGE_YEAR = Number(process.env.CHALLENGE_YEAR || 2027);
export const TOTAL_DAYS = 365;
export const START_DATE = `${CHALLENGE_YEAR}-01-01`;
export const END_DATE = `${CHALLENGE_YEAR}-12-31`;

export function isValidDateStr(dateStr) {
  if (typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function isChallengeDate(dateStr) {
  return isValidDateStr(dateStr) && dateStr >= START_DATE && dateStr <= END_DATE;
}

export function getTodayParts(timezone = DEFAULT_TIMEZONE, now = new Date()) {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
  const parts = {};
  for (const part of formatter.formatToParts(now)) {
    if (part.type !== 'literal') parts[part.type] = part.value;
  }
  const hour = parts.hour === '24' ? '00' : parts.hour;
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    hour: Number(hour),
    minute: Number(parts.minute),
    second: Number(parts.second),
    timeStr: `${hour}:${parts.minute}:${parts.second}`,
  };
}

export function getDayNumber(dateStr) {
  if (!isValidDateStr(dateStr)) return 0;
  const [y, m, d] = dateStr.split('-').map(Number);
  const target = Date.UTC(y, m - 1, d);
  const start = Date.UTC(CHALLENGE_YEAR, 0, 1);
  return Math.floor((target - start) / 86400000) + 1;
}

export function getDateFromDayNumber(dayNum) {
  const d = new Date(Date.UTC(CHALLENGE_YEAR, 0, dayNum));
  return d.toISOString().slice(0, 10);
}

export function getAllChallengeDates() {
  const dates = [];
  for (let i = 1; i <= TOTAL_DAYS; i += 1) {
    dates.push(getDateFromDayNumber(i));
  }
  return dates;
}

export function getSecondsUntilMidnight(timezone = DEFAULT_TIMEZONE, now = new Date()) {
  const p = getTodayParts(timezone, now);
  const elapsed = p.hour * 3600 + p.minute * 60 + p.second;
  return Math.max(0, 86400 - elapsed);
}

export function diffDays(fromDateStr, toDateStr) {
  const [fy, fm, fd] = fromDateStr.split('-').map(Number);
  const [ty, tm, td] = toDateStr.split('-').map(Number);
  return Math.floor((Date.UTC(ty, tm - 1, td) - Date.UTC(fy, fm - 1, fd)) / 86400000);
}
