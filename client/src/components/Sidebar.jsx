import {
  LayoutDashboard,
  CalendarDays,
  Crosshair,
  BookOpen,
  Camera,
  BarChart3,
  ShieldCheck,
  Settings,
  Flame,
  Sun,
  Moon,
  X,
} from 'lucide-react';

export const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'calendar', label: '2027 Calendar', icon: CalendarDays },
  { id: 'today', label: "Today's Challenge", icon: Crosshair },
  { id: 'reading', label: 'Reading Planner', icon: BookOpen },
  { id: 'gallery', label: 'Progress Gallery', icon: Camera },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'rules', label: 'Challenge Rules', icon: ShieldCheck },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function Sidebar({
  activePage,
  onNavigate,
  mobileOpen,
  onCloseMobile,
  analytics,
  theme,
  onToggleTheme,
}) {
  const streak = analytics?.currentStreak ?? 0;
  const dayNum = analytics?.currentChallengeDay ?? 1;
  const completed = analytics?.daysCompleted ?? 0;

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`fixed top-0 left-0 z-50 h-screen w-[272px] flex flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-panel)] transition-transform duration-300 lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Emblem */}
        <div className="flex items-center justify-between px-5 py-5 border-b border-[var(--border-subtle)]">
          <button
            onClick={() => {
              onNavigate('dashboard');
              onCloseMobile?.();
            }}
            className="flex items-center gap-3 text-left group"
          >
            <div className="relative h-10 w-10 rounded-xl bg-gradient-to-br from-[#FF5C1A] to-[#EF233C] flex items-center justify-center shadow-lg shadow-orange-600/30 shrink-0">
              <span className="font-display font-bold text-white text-sm tracking-tighter">27</span>
              <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 border-2 border-[var(--bg-panel)]" />
            </div>
            <div>
              <h1 className="font-display font-bold text-base tracking-wider uppercase text-[var(--text-primary)] leading-tight group-hover:text-tactical-orange transition-colors">
                2027 Hard
              </h1>
              <p className="font-mono text-[10px] tracking-[0.2em] uppercase text-tactical-orange">
                Challenge HQ
              </p>
            </div>
          </button>
          <button
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Live Mission Status Strip */}
        <div className="mx-4 mt-4 p-3 rounded-xl border border-orange-500/20 bg-gradient-to-r from-orange-500/10 to-red-500/5">
          <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider text-[var(--text-secondary)]">
            <span>Day {dayNum || 1} / 365</span>
            <span className="text-tactical-orange font-semibold">{completed} Done</span>
          </div>
          <div className="mt-2 h-1.5 rounded-full bg-black/20 dark:bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#FF5C1A] to-[#EF233C] transition-all duration-500"
              style={{ width: `${Math.min(100, (completed / 365) * 100)}%` }}
            />
          </div>
          <div className="mt-2.5 flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
            <Flame className="h-4 w-4 text-tactical-orange" />
            <span>{streak} Day Active Streak</span>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              activePage === item.id || (item.id === 'today' && activePage === 'journal-today');
            return (
              <button
                key={item.id}
                onClick={() => {
                  onNavigate(item.id);
                  onCloseMobile?.();
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all relative group ${
                  active
                    ? 'bg-gradient-to-r from-orange-500/18 to-red-500/10 text-[var(--text-primary)] border border-orange-500/30'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] border border-transparent'
                }`}
              >
                {active && (
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 h-6 w-1 rounded-r-full bg-tactical-orange shadow-[0_0_12px_rgba(255,92,26,0.9)]" />
                )}
                <Icon
                  className={`h-[18px] w-[18px] shrink-0 transition-colors ${
                    active ? 'text-tactical-orange' : 'text-[var(--text-muted)] group-hover:text-[var(--text-primary)]'
                  }`}
                />
                <span className="truncate font-display tracking-wide uppercase text-[13px] font-semibold">
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Footer Theme Switch */}
        <div className="p-4 border-t border-[var(--border-subtle)] space-y-2.5">
          <button
            onClick={onToggleTheme}
            className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-primary)] hover:border-orange-500/40 transition-colors"
          >
            <span className="flex items-center gap-2">
              {theme === 'dark' ? (
                <Moon className="h-4 w-4 text-tactical-orange" />
              ) : (
                <Sun className="h-4 w-4 text-amber-500" />
              )}
              <span>{theme === 'dark' ? 'Tactical Dark' : 'Daylight Mode'}</span>
            </span>
            <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
              Toggle
            </span>
          </button>
          <p className="font-mono text-[10px] text-center tracking-widest uppercase text-[var(--text-muted)]">
            IST (Asia/Kolkata) · 2027
          </p>
        </div>
      </aside>
    </>
  );
}
