import { useState } from 'react';
import {
  Flame,
  Trophy,
  CalendarCheck2,
  Hourglass,
  ArrowRight,
  RefreshCw,
  Sun,
  Moon,
  AlertTriangle,
  UtensilsCrossed,
  Dumbbell,
  Droplets,
  BookOpen,
  Camera,
  CheckCircle2,
  Clock,
  Quote,
} from 'lucide-react';
import CircularGauge from '../components/CircularGauge';
import { formatCountdown, formatReadableDate } from '../lib/validation';
import { getQuoteForDay } from '../lib/quotes';

export default function DashboardPage({
  analytics,
  settings,
  todayEntry,
  books,
  secondsLeft,
  theme,
  onToggleTheme,
  onOpenJournal,
  onNavigate,
}) {
  const [quoteOffset, setQuoteOffset] = useState(0);
  const dayNum = analytics?.currentChallengeDay || 1;
  const quote = getQuoteForDay(dayNum, quoteOffset);

  const warningHours = Number(settings?.warningHoursBeforeMidnight ?? 3);
  const deadlineApproaching =
    analytics?.todayStatus !== 'completed' && secondsLeft > 0 && secondsLeft <= warningHours * 3600;

  const sectionStatus = todayEntry?.sectionStatus || {};
  const todayModules = [
    { key: 'nutrition', label: 'Nutrition Plan', icon: UtensilsCrossed, desc: settings?.noCheatMeals !== false ? 'Clean meals · No cheat / alcohol' : 'Meals logged' },
    { key: 'workouts', label: 'Two Workouts', icon: Dumbbell, desc: `2 × ${settings?.minWorkoutMinutes ?? 45} min (${settings?.requireOutdoorWorkout !== false ? '1 outdoor' : 'any'})` },
    { key: 'hydration', label: 'Hydration', icon: Droplets, desc: `${todayEntry?.hydration?.consumedLitres ?? 0} / ${settings?.dailyWaterTargetLitres ?? 3.8} L` },
    { key: 'reading', label: 'Reading', icon: BookOpen, desc: `${todayEntry?.reading?.pagesRead ?? 0} / ${settings?.minReadingPages ?? 10} pages` },
    { key: 'photo', label: 'Progress Photo', icon: Camera, desc: 'Private IndexedDB selfie' },
  ];

  const activeBook = books?.find((b) => b.status === 'reading') || books?.find((b) => b.status === 'planned');

  return (
    <div className="space-y-6 panel-enter">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-orange-500/12 border border-orange-500/25 font-mono text-[11px] uppercase tracking-[0.18em] text-tactical-orange mb-2.5">
            <span className="h-1.5 w-1.5 rounded-full bg-tactical-orange animate-ping" />
            <span>Mission Day {dayNum} of 365 · {analytics?.timezone || 'Asia/Kolkata'}</span>
          </div>
          <h1 className="font-display text-3xl md:text-4xl font-bold uppercase tracking-wide text-[var(--text-primary)] leading-tight">
            2027 Hard <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#FF5C1A] to-[#EF233C]">Challenge</span>
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {formatReadableDate(analytics?.today)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={onToggleTheme}
            className="btn-secondary text-xs py-2.5 px-3.5"
            aria-label="Toggle color theme"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
            <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
          </button>
          <button
            onClick={() => onOpenJournal(analytics?.today)}
            className="btn-tactical text-xs py-2.5 px-5"
          >
            {analytics?.todayStatus === 'completed' ? "View Today's Log" : "Execute Today's Challenge"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Deadline Warning Banner */}
      {deadlineApproaching && (
        <div className="cmd-card border-amber-500/45 bg-gradient-to-r from-amber-500/15 via-orange-500/10 to-red-500/15 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-amber-500/20 flex items-center justify-center shrink-0">
              <AlertTriangle className="h-5 w-5 text-amber-400" />
            </div>
            <div>
              <p className="font-display font-bold uppercase tracking-wider text-sm text-amber-400">
                Midnight Deadline Approaching
              </p>
              <p className="text-xs text-[var(--text-secondary)]">
                Complete and submit Day {dayNum} before 00:00 IST to protect your streak.
              </p>
            </div>
          </div>
          <div className="font-mono text-xl font-bold text-amber-400 tabular-nums px-3 py-1.5 rounded-lg bg-black/25 border border-amber-500/30">
            {formatCountdown(secondsLeft)}
          </div>
        </div>
      )}

      {/* Hero Row: Circular Gauge + Core KPI Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Progress Gauge Card */}
        <div className="xl:col-span-4 cmd-card hud-corners p-6 flex flex-col items-center justify-between text-center">
          <div className="w-full flex items-center justify-between mb-2">
            <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[var(--text-muted)]">
              Annual Completion
            </span>
            <span
              className={`px-2 py-0.5 rounded-full font-mono text-[10px] uppercase tracking-wider border ${
                analytics?.todayStatus === 'completed'
                  ? 'border-emerald-500/35 bg-emerald-500/15 text-emerald-400'
                  : analytics?.todayStatus === 'partial'
                  ? 'border-amber-500/35 bg-amber-500/15 text-amber-400'
                  : 'border-blue-500/35 bg-blue-500/15 text-blue-400'
              }`}
            >
              Today: {analytics?.todayStatus === 'completed' ? 'Completed' : analytics?.todayStatus === 'partial' ? 'In Progress' : 'Pending'}
            </span>
          </div>

          <div className="my-2">
            <CircularGauge
              value={analytics?.overallCompletionPercent || 0}
              size={220}
              strokeWidth={14}
              label="2027 COMPLETE"
              sublabel={`${analytics?.daysCompleted || 0} of 365 days`}
              accent={analytics?.todayStatus === 'completed' ? 'emerald' : 'orange'}
            />
          </div>

          <div className="w-full pt-4 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs">
            <div className="flex items-center gap-1.5 text-[var(--text-secondary)]">
              <Clock className="h-3.5 w-3.5 text-tactical-orange" />
              <span>Day Reset In</span>
            </div>
            <span className="font-mono font-bold text-[var(--text-primary)] tabular-nums">
              {formatCountdown(secondsLeft)}
            </span>
          </div>
        </div>

        {/* KPI Matrix */}
        <div className="xl:col-span-8 grid grid-cols-2 md:grid-cols-3 gap-4">
          {[
            {
              label: 'Current Day',
              value: `${dayNum}`,
              unit: '/ 365',
              icon: CalendarCheck2,
              accent: 'text-blue-400 bg-blue-500/12 border-blue-500/25',
            },
            {
              label: 'Days Completed',
              value: `${analytics?.daysCompleted ?? 0}`,
              unit: 'days',
              icon: CheckCircle2,
              accent: 'text-emerald-400 bg-emerald-500/12 border-emerald-500/25',
            },
            {
              label: 'Days Remaining',
              value: `${analytics?.daysRemaining ?? 365}`,
              unit: 'left',
              icon: Hourglass,
              accent: 'text-amber-400 bg-amber-500/12 border-amber-500/25',
            },
            {
              label: 'Current Streak',
              value: `${analytics?.currentStreak ?? 0}`,
              unit: 'days',
              icon: Flame,
              accent: 'text-tactical-orange bg-orange-500/12 border-orange-500/25',
            },
            {
              label: 'Longest Streak',
              value: `${analytics?.longestStreak ?? 0}`,
              unit: 'best',
              icon: Trophy,
              accent: 'text-red-400 bg-red-500/12 border-red-500/25',
            },
            {
              label: "Today's Readiness",
              value: `${analytics?.todayCompletionPercent ?? 0}`,
              unit: '%',
              icon: Clock,
              accent: 'text-cyan-400 bg-cyan-500/12 border-cyan-500/25',
            },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <div key={stat.label} className="cmd-card cmd-card-interactive p-5 flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                    {stat.label}
                  </span>
                  <div className={`h-8 w-8 rounded-lg border flex items-center justify-center ${stat.accent}`}>
                    <Icon className="h-4 w-4" />
                  </div>
                </div>
                <div className="mt-4 flex items-baseline gap-1.5">
                  <span className="font-display text-3xl md:text-4xl font-bold tracking-tight text-[var(--text-primary)] tabular-nums">
                    {stat.value}
                  </span>
                  <span className="text-xs font-mono text-[var(--text-muted)] uppercase">{stat.unit}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Today's Five Core Directives */}
      <div className="cmd-card p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
          <div>
            <h2 className="font-display text-lg font-bold uppercase tracking-wider text-[var(--text-primary)]">
              Today’s Five Directives
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Complete all 5 protocols and submit before midnight IST.
            </p>
          </div>
          <button
            onClick={() => onOpenJournal(analytics?.today)}
            className="text-xs font-mono uppercase tracking-wider text-tactical-orange hover:underline flex items-center gap-1"
          >
            Open Daily Journal <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {todayModules.map((mod) => {
            const Icon = mod.icon;
            const done = Boolean(sectionStatus[mod.key]);
            return (
              <button
                key={mod.key}
                onClick={() => onOpenJournal(analytics?.today)}
                className={`text-left p-4 rounded-xl border transition-all ${
                  done
                    ? 'border-emerald-500/35 bg-emerald-500/10'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-panel-alt)] hover:border-orange-500/40'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <div
                    className={`h-9 w-9 rounded-lg flex items-center justify-center ${
                      done ? 'bg-emerald-500/20 text-emerald-400' : 'bg-orange-500/12 text-tactical-orange'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <span
                    className={`h-2.5 w-2.5 rounded-full ${
                      done ? 'bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.8)]' : 'bg-slate-500/40'
                    }`}
                  />
                </div>
                <p className="font-display font-bold text-sm uppercase tracking-wide text-[var(--text-primary)]">
                  {mod.label}
                </p>
                <p className="mt-1 text-[11px] text-[var(--text-muted)] line-clamp-1">{mod.desc}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom Row: Motivational Quote + Active Reading Pulse */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 cmd-card hud-corners p-6 relative overflow-hidden">
          <div className="absolute -right-8 -bottom-8 opacity-[0.04] pointer-events-none">
            <Quote className="h-44 w-44" />
          </div>
          <div className="flex items-center justify-between mb-4">
            <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-tactical-orange">
              Daily Command Brief
            </span>
            <button
              onClick={() => setQuoteOffset((n) => n + 1)}
              className="p-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-tactical-orange transition-colors"
              title="Next quote"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
          </div>
          <blockquote className="font-display text-xl md:text-2xl font-semibold text-[var(--text-primary)] leading-snug">
            “{quote.text}”
          </blockquote>
          <p className="mt-3 font-mono text-xs uppercase tracking-widest text-[var(--text-muted)]">
            — {quote.author}
          </p>
        </div>

        <div className="lg:col-span-5 cmd-card p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-[var(--text-muted)]">
                Active Reading Objective
              </span>
              <button
                onClick={() => onNavigate('reading')}
                className="text-[11px] font-mono uppercase text-tactical-orange hover:underline"
              >
                Planner
              </button>
            </div>
            {activeBook ? (
              <div>
                <h3 className="font-display text-lg font-bold text-[var(--text-primary)] truncate">
                  {activeBook.title}
                </h3>
                <p className="text-xs text-[var(--text-secondary)]">{activeBook.author || 'Nonfiction'}</p>
                <div className="mt-4">
                  <div className="flex items-center justify-between text-xs font-mono mb-1.5">
                    <span>{activeBook.currentPage} / {activeBook.totalPages} pages</span>
                    <span className="text-tactical-orange">{activeBook.progressPercent}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-black/20 dark:bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#FF5C1A] to-[#EF233C]"
                      style={{ width: `${activeBook.progressPercent}%` }}
                    />
                  </div>
                  <p className="mt-2 text-[11px] text-[var(--text-muted)]">
                    Required pace: <span className="font-semibold text-[var(--text-primary)]">{activeBook.requiredDailyPace} pages/day</span> · Target {activeBook.targetDate}
                  </p>
                </div>
              </div>
            ) : (
              <div className="py-3">
                <p className="text-sm text-[var(--text-secondary)]">
                  No books scheduled yet. Add your first nonfiction book to auto-calculate daily reading targets.
                </p>
                <button
                  onClick={() => onNavigate('reading')}
                  className="mt-3 btn-secondary text-xs py-2 px-3.5"
                >
                  <BookOpen className="h-3.5 w-3.5" /> Add First Book
                </button>
              </div>
            )}
          </div>
          <div className="mt-4 pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs">
            <span className="text-[var(--text-muted)]">Total Pages Logged</span>
            <span className="font-mono font-bold text-[var(--text-primary)]">
              {analytics?.totals?.pagesRead ?? 0} pages
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
