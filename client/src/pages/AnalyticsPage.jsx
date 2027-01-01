import { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import {
  Dumbbell,
  Clock,
  Droplets,
  BookOpen,
  Library,
  Camera,
  Flame,
  Trophy,
  XCircle,
  UtensilsCrossed,
} from 'lucide-react';
import { getAllLocalPhotos } from '../lib/indexedDb';

const HEAT_COLORS = {
  completed: 'bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.5)]',
  partial: 'bg-amber-400',
  missed: 'bg-red-500/80',
  today: 'bg-blue-500 ring-2 ring-blue-300',
  future: 'bg-slate-500/15',
};

export default function AnalyticsPage({ analytics, onOpenJournal }) {
  const [localPhotoCount, setLocalPhotoCount] = useState(analytics?.totals?.progressPhotos ?? 0);

  useEffect(() => {
    getAllLocalPhotos()
      .then((list) => setLocalPhotoCount(list.length))
      .catch(() => {});
  }, [analytics]);

  const t = analytics?.totals || {};
  const nutritionPie = [
    { name: 'Clean Days', value: t.nutritionCleanDays || 0, color: '#10B981' },
    {
      name: 'Violations',
      value: Math.max(0, (t.nutritionLoggedDays || 0) - (t.nutritionCleanDays || 0)),
      color: '#EF233C',
    },
  ];
  const hasNutritionData = nutritionPie[0].value > 0 || nutritionPie[1].value > 0;

  const kpis = [
    { label: 'Workouts Done', value: t.workoutsCompleted ?? 0, icon: Dumbbell, color: 'text-tactical-orange' },
    { label: 'Workout Hours', value: `${t.workoutHours ?? 0}h`, icon: Clock, color: 'text-amber-400' },
    { label: 'Water Consumed', value: `${t.waterConsumedLitres ?? 0}L`, icon: Droplets, color: 'text-sky-400' },
    { label: 'Pages Read', value: t.pagesRead ?? 0, icon: BookOpen, color: 'text-violet-400' },
    { label: 'Books Completed', value: t.booksCompleted ?? 0, icon: Library, color: 'text-emerald-400' },
    { label: 'Progress Photos', value: localPhotoCount, icon: Camera, color: 'text-pink-400' },
    { label: 'Current Streak', value: `${analytics?.currentStreak ?? 0}d`, icon: Flame, color: 'text-orange-400' },
    { label: 'Longest Streak', value: `${analytics?.longestStreak ?? 0}d`, icon: Trophy, color: 'text-yellow-400' },
    { label: 'Missed Days', value: analytics?.missedDays ?? 0, icon: XCircle, color: 'text-red-400' },
    { label: 'Nutrition Clean %', value: `${t.nutritionConsistencyPercent ?? 0}%`, icon: UtensilsCrossed, color: 'text-emerald-400' },
  ];

  return (
    <div className="space-y-6 panel-enter">
      <div>
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-tactical-orange mb-1">
          Telemetry & Performance Metrics
        </p>
        <h1 className="font-display text-3xl font-bold uppercase tracking-wide text-[var(--text-primary)]">
          Analytics Command
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Complete breakdown of consistency, nutrition, training volume, hydration, and reading across 2027.
        </p>
      </div>

      {/* KPI Matrix */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="cmd-card p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                  {k.label}
                </span>
                <Icon className={`h-4 w-4 ${k.color}`} />
              </div>
              <p className="font-display text-2xl font-bold text-[var(--text-primary)] tabular-nums">
                {k.value}
              </p>
            </div>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Monthly Completion % */}
        <div className="xl:col-span-7 cmd-card p-6">
          <h2 className="font-display text-lg font-bold uppercase tracking-wider text-[var(--text-primary)] mb-1">
            Monthly Completion Percentage
          </h2>
          <p className="text-xs text-[var(--text-muted)] mb-5">
            Completed days as a percentage of each month in 2027.
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics?.monthlyStats || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={11} unit="%" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0e1015',
                    border: '1px solid rgba(255,92,26,0.35)',
                    borderRadius: '10px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="completionPercent" name="Completion %" fill="#FF5C1A" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Nutrition Consistency */}
        <div className="xl:col-span-5 cmd-card p-6 flex flex-col">
          <h2 className="font-display text-lg font-bold uppercase tracking-wider text-[var(--text-primary)] mb-1">
            Nutrition Consistency
          </h2>
          <p className="text-xs text-[var(--text-muted)] mb-4">
            Clean meals vs cheat meal / alcohol violations ({t.nutritionLoggedDays || 0} days logged).
          </p>
          <div className="flex-1 min-h-[210px] flex items-center justify-center">
            {hasNutritionData ? (
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie
                    data={nutritionPie}
                    cx="50%"
                    cy="50%"
                    innerRadius={58}
                    outerRadius={84}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {nutritionPie.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0e1015',
                      border: '1px solid rgba(255,92,26,0.35)',
                      borderRadius: '10px',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="font-mono text-xs text-[var(--text-muted)] text-center">
                Log meals in your Daily Journal to populate Nutrition Consistency.
              </p>
            )}
          </div>
          <div className="flex justify-center gap-6 text-xs font-mono pt-2 border-t border-[var(--border-subtle)]">
            <span className="flex items-center gap-1.5 text-emerald-400">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
              Clean: {t.nutritionCleanDays || 0}
            </span>
            <span className="flex items-center gap-1.5 text-red-400">
              <span className="h-2.5 w-2.5 rounded-full bg-red-500" />
              Cheat/Alc: {(t.cheatMealDays || 0) + (t.alcoholDays || 0)}
            </span>
          </div>
        </div>
      </div>

      {/* Daily Consistency Trend */}
      <div className="cmd-card p-6">
        <h2 className="font-display text-lg font-bold uppercase tracking-wider text-[var(--text-primary)] mb-1">
          Daily Consistency Chart
        </h2>
        <p className="text-xs text-[var(--text-muted)] mb-5">
          Daily completion percentage across your recent active window.
        </p>
        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={analytics?.dailyTrend || []}>
              <defs>
                <linearGradient id="consistencyGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#FF5C1A" stopOpacity={0.5} />
                  <stop offset="95%" stopColor="#EF233C" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
              <XAxis dataKey="label" stroke="#94a3b8" fontSize={11} />
              <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={11} unit="%" />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0e1015',
                  border: '1px solid rgba(255,92,26,0.35)',
                  borderRadius: '10px',
                  fontSize: '12px',
                }}
              />
              <Area
                type="monotone"
                dataKey="completion"
                name="Daily Score %"
                stroke="#FF5C1A"
                strokeWidth={2.5}
                fillOpacity={1}
                fill="url(#consistencyGrad)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Yearly 365-Day Heatmap */}
      <div className="cmd-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold uppercase tracking-wider text-[var(--text-primary)]">
              2027 Yearly Tactical Heatmap (365 Days)
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              Click any cell to inspect or complete that date’s journal.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-[var(--text-muted)]">
            <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" /> Done</span>
            <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-amber-400" /> Partial</span>
            <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-red-500" /> Missed</span>
            <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-blue-500" /> Today</span>
            <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-slate-500/20" /> Future</span>
          </div>
        </div>

        <div className="overflow-x-auto pb-2">
          <div className="grid grid-flow-col grid-rows-7 gap-1.5 w-max">
            {(analytics?.heatmap || []).map((cell) => (
              <button
                key={cell.date}
                onClick={() => onOpenJournal?.(cell.date)}
                title={`Day ${cell.dayNumber} (${cell.date}) · ${cell.status.toUpperCase()} · ${cell.completionPercent}%`}
                className={`h-3.5 w-3.5 rounded-[3px] transition-transform hover:scale-150 ${
                  HEAT_COLORS[cell.status] || HEAT_COLORS.future
                }`}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
