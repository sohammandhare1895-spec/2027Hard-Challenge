import { useMemo, useState } from 'react';
import { CalendarDays, CheckCircle2, Clock, XCircle, Circle } from 'lucide-react';
import { MONTH_NAMES } from '../lib/validation';

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

function buildMonthGrid(year, monthIndex) {
  const firstDay = new Date(Date.UTC(year, monthIndex, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  const cells = [];
  for (let i = 0; i < firstDay; i += 1) cells.push(null);
  for (let d = 1; d <= daysInMonth; d += 1) {
    const mStr = String(monthIndex + 1).padStart(2, '0');
    const dStr = String(d).padStart(2, '0');
    cells.push(`${year}-${mStr}-${dStr}`);
  }
  return cells;
}

export default function CalendarPage({ analytics, onOpenJournal }) {
  const [selectedMonth, setSelectedMonth] = useState('all'); // 'all' or 1..12

  const dayMap = useMemo(() => {
    const map = new Map();
    for (const h of analytics?.heatmap || []) {
      map.set(h.date, h);
    }
    return map;
  }, [analytics]);

  const counts = useMemo(() => {
    const c = { completed: 0, partial: 0, missed: 0, future: 0, today: 0 };
    for (const h of analytics?.heatmap || []) {
      if (h.isToday) c.today += 1;
      if (h.status === 'completed') c.completed += 1;
      else if (h.status === 'partial') c.partial += 1;
      else if (h.status === 'missed') c.missed += 1;
      else if (h.status === 'future') c.future += 1;
    }
    return c;
  }, [analytics]);

  const monthsToRender =
    selectedMonth === 'all'
      ? Array.from({ length: 12 }, (_, i) => i)
      : [Number(selectedMonth) - 1];

  const getCellStyle = (info) => {
    if (!info) return '';
    // Blue strictly highlights current date, with subtle inner tint if completed/partial
    if (info.isToday) {
      if (info.status === 'completed') {
        return 'bg-emerald-500/30 border-2 border-blue-500 text-white shadow-[0_0_12px_rgba(59,130,246,0.55)] font-bold';
      }
      return 'bg-blue-500/25 border-2 border-blue-500 text-blue-300 shadow-[0_0_14px_rgba(59,130,246,0.6)] font-bold';
    }
    if (info.status === 'completed') {
      return 'bg-emerald-500/22 border border-emerald-500/45 text-emerald-300 hover:bg-emerald-500/35';
    }
    if (info.status === 'partial') {
      return 'bg-amber-500/22 border border-amber-500/45 text-amber-300 hover:bg-amber-500/35';
    }
    if (info.status === 'missed') {
      return 'bg-red-500/20 border border-red-500/40 text-red-300 hover:bg-red-500/35';
    }
    return 'bg-slate-500/10 border border-[var(--border-subtle)] text-[var(--text-muted)] hover:border-slate-400/50';
  };

  return (
    <div className="space-y-6 panel-enter">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-tactical-orange mb-1">
            Full-Year Tactical Operations Grid
          </p>
          <h1 className="font-display text-3xl font-bold uppercase tracking-wide text-[var(--text-primary)]">
            2027 Calendar
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Click any date from January 1 to December 31, 2027 to open that day’s journal.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <CalendarDays className="h-4 w-4 text-tactical-orange" />
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="cmd-input w-auto py-2 px-3 text-xs font-mono uppercase"
          >
            <option value="all">All 12 Months</option>
            {MONTH_NAMES.map((m, idx) => (
              <option key={m} value={idx + 1}>
                {m} 2027
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Legend Bar */}
      <div className="cmd-card p-4 flex flex-wrap items-center gap-4 text-xs">
        <span className="inline-flex items-center gap-2">
          <span className="h-3.5 w-3.5 rounded bg-emerald-500/30 border border-emerald-500" />
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
          <span>Completed ({counts.completed})</span>
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-3.5 w-3.5 rounded bg-amber-500/30 border border-amber-500" />
          <Clock className="h-3.5 w-3.5 text-amber-400" />
          <span>Partial ({counts.partial})</span>
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-3.5 w-3.5 rounded bg-red-500/30 border border-red-500" />
          <XCircle className="h-3.5 w-3.5 text-red-400" />
          <span>Missed ({counts.missed})</span>
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-3.5 w-3.5 rounded bg-slate-500/20 border border-slate-500/50" />
          <Circle className="h-3.5 w-3.5 text-slate-400" />
          <span>Future ({counts.future})</span>
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-3.5 w-3.5 rounded bg-blue-500/30 border-2 border-blue-500" />
          <span className="font-semibold text-blue-400">Current Date (Today)</span>
        </span>
      </div>

      {/* Month Grids */}
      <div
        className={`grid gap-4 ${
          selectedMonth === 'all' ? 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3' : 'grid-cols-1 max-w-2xl'
        }`}
      >
        {monthsToRender.map((mIdx) => {
          const cells = buildMonthGrid(2027, mIdx);
          const mStat = analytics?.monthlyStats?.[mIdx];
          return (
            <div key={mIdx} className="cmd-card p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-display font-bold uppercase tracking-wider text-sm text-[var(--text-primary)]">
                  {MONTH_NAMES[mIdx]} 2027
                </h3>
                <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--text-secondary)]">
                  {mStat?.completed ?? 0}/{mStat?.totalDays ?? 30} · {mStat?.completionPercent ?? 0}%
                </span>
              </div>

              <div className="grid grid-cols-7 gap-1 mb-1">
                {WEEKDAYS.map((w, i) => (
                  <div
                    key={i}
                    className="text-center font-mono text-[10px] font-semibold text-[var(--text-muted)] py-1"
                  >
                    {w}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1.5">
                {cells.map((dateStr, i) => {
                  if (!dateStr) return <div key={`empty-${i}`} />;
                  const day = Number(dateStr.slice(8, 10));
                  const info = dayMap.get(dateStr) || {
                    date: dateStr,
                    status: 'future',
                    completionPercent: 0,
                    dayNumber: 0,
                  };
                  return (
                    <button
                      key={dateStr}
                      onClick={() => onOpenJournal(dateStr)}
                      title={`Day ${info.dayNumber} · ${dateStr} · ${info.status.toUpperCase()} (${info.completionPercent}%)`}
                      className={`aspect-square rounded-lg text-xs font-mono flex flex-col items-center justify-center transition-all hover:scale-105 ${getCellStyle(
                        info
                      )}`}
                    >
                      <span>{day}</span>
                      {info.completionPercent > 0 && info.status !== 'completed' && (
                        <span className="text-[8px] leading-none opacity-80">{info.completionPercent}%</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
