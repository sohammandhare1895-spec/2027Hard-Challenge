import { useCallback, useEffect, useState } from 'react';
import { Menu, RefreshCw, Flame } from 'lucide-react';
import Sidebar from './components/Sidebar';
import { ToastBanner, CelebrationModal } from './components/Toast';
import DashboardPage from './pages/DashboardPage';
import CalendarPage from './pages/CalendarPage';
import JournalPage from './pages/JournalPage';
import ReadingPlannerPage from './pages/ReadingPlannerPage';
import GalleryPage from './pages/GalleryPage';
import AnalyticsPage from './pages/AnalyticsPage';
import RulesPage from './pages/RulesPage';
import SettingsPage from './pages/SettingsPage';
import { api } from './lib/api';
import { formatCountdown } from './lib/validation';

export default function App() {
  const [activePage, setActivePage] = useState('dashboard');
  const [journalDate, setJournalDate] = useState('2027-01-01');
  const [mobileOpen, setMobileOpen] = useState(false);

  const [theme, setTheme] = useState(() => localStorage.getItem('hc2027-theme') || 'dark');
  const [analytics, setAnalytics] = useState(null);
  const [settings, setSettings] = useState(null);
  const [todayEntry, setTodayEntry] = useState(null);
  const [books, setBooks] = useState([]);
  const [dbInfo, setDbInfo] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState('');

  const [toast, setToast] = useState(null);
  const [celebration, setCelebration] = useState(null);

  const showToast = useCallback((type, message) => {
    setToast({ type, message });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(t);
  }, [toast]);

  // Apply Dark / Light Mode class cleanly
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    localStorage.setItem('hc2027-theme', theme);
  }, [theme]);

  const loadDashboard = useCallback(async () => {
    try {
      const data = await api.getDashboard();
      setAnalytics(data.analytics);
      setSettings(data.settings);
      setTodayEntry(data.todayEntry);
      setBooks(data.books || []);
      setDbInfo(data.db);
      setSecondsLeft(data.secondsUntilMidnight || 0);
      setJournalDate((prev) => (prev === '2027-01-01' && data.analytics?.today ? data.analytics.today : prev));
      setApiError('');
    } catch (err) {
      setApiError(err.message || 'Cannot reach backend API server on port 5000.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  // Live 1-second countdown toward midnight IST
  useEffect(() => {
    const id = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const handleToggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    api.updateSettings({ theme: next }).catch(() => {});
  };

  const handleNavigate = (pageId) => {
    if (pageId === 'today') {
      setJournalDate(analytics?.today || '2027-01-01');
      setActivePage('journal');
    } else {
      setActivePage(pageId);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenJournal = (dateStr) => {
    if (!dateStr) return;
    setJournalDate(dateStr);
    setActivePage('journal');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen ambient-glow flex">
      <Sidebar
        activePage={activePage === 'journal' && journalDate === analytics?.today ? 'today' : activePage}
        onNavigate={handleNavigate}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        analytics={analytics}
        theme={theme}
        onToggleTheme={handleToggleTheme}
      />

      <div className="flex-1 lg:pl-[272px] flex flex-col min-h-screen w-full">
        {/* Top Mobile / Global HUD Header */}
        <header className="sticky top-0 z-30 h-16 px-4 md:px-8 flex items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-panel)]/85 backdrop-blur-xl">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)]"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden sm:flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-[var(--text-muted)]">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              <span>Day {analytics?.currentChallengeDay || 1}/365</span>
              <span className="opacity-40">|</span>
              <span className="tabular-nums">Reset {formatCountdown(secondsLeft)}</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-500/12 border border-orange-500/25 font-mono text-xs font-bold text-tactical-orange">
              <Flame className="h-3.5 w-3.5" />
              <span>{analytics?.currentStreak ?? 0} Streak</span>
            </div>
            <button
              onClick={loadDashboard}
              className="p-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-tactical-orange transition-colors"
              title="Refresh data"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Main View */}
        <main className="flex-1 px-4 md:px-8 py-6 md:py-8 max-w-[1440px] w-full mx-auto">
          {loading ? (
            <div className="cmd-card p-14 text-center space-y-3">
              <div className="mx-auto h-10 w-10 rounded-full border-2 border-tactical-orange border-t-transparent animate-spin" />
              <p className="font-mono text-xs uppercase tracking-widest text-[var(--text-muted)]">
                Initializing Command Center...
              </p>
            </div>
          ) : apiError ? (
            <div className="cmd-card border-red-500/40 p-8 text-center space-y-4">
              <h2 className="font-display text-xl font-bold uppercase text-red-400">
                Backend Server Unreachable
              </h2>
              <p className="text-sm text-[var(--text-secondary)] max-w-lg mx-auto">{apiError}</p>
              <p className="font-mono text-xs text-[var(--text-muted)]">
                Start the server with: <code className="text-tactical-orange">npm run dev</code>
              </p>
              <button onClick={loadDashboard} className="btn-tactical text-xs">
                Retry Connection
              </button>
            </div>
          ) : (
            <>
              {activePage === 'dashboard' && (
                <DashboardPage
                  analytics={analytics}
                  settings={settings}
                  todayEntry={todayEntry}
                  books={books}
                  secondsLeft={secondsLeft}
                  theme={theme}
                  onToggleTheme={handleToggleTheme}
                  onOpenJournal={handleOpenJournal}
                  onNavigate={handleNavigate}
                />
              )}

              {activePage === 'calendar' && (
                <CalendarPage analytics={analytics} onOpenJournal={handleOpenJournal} />
              )}

              {activePage === 'journal' && (
                <JournalPage
                  date={journalDate}
                  settings={settings}
                  books={books}
                  secondsLeft={secondsLeft}
                  onBack={() => setActivePage('calendar')}
                  onToast={showToast}
                  onSubmitted={loadDashboard}
                  onCelebrate={(message, streak) => setCelebration({ message, streak })}
                />
              )}

              {activePage === 'reading' && (
                <ReadingPlannerPage
                  books={books}
                  today={analytics?.today}
                  onRefresh={loadDashboard}
                  onToast={showToast}
                />
              )}

              {activePage === 'gallery' && (
                <GalleryPage onOpenJournal={handleOpenJournal} onToast={showToast} />
              )}

              {activePage === 'analytics' && (
                <AnalyticsPage analytics={analytics} onOpenJournal={handleOpenJournal} />
              )}

              {activePage === 'rules' && (
                <RulesPage settings={settings} onNavigate={handleNavigate} />
              )}

              {activePage === 'settings' && (
                <SettingsPage
                  settings={settings}
                  dbInfo={dbInfo}
                  theme={theme}
                  onToggleTheme={handleToggleTheme}
                  onSettingsUpdated={() => loadDashboard()}
                  onToast={showToast}
                />
              )}
            </>
          )}
        </main>
      </div>

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
      <CelebrationModal
        message={celebration?.message}
        streak={celebration?.streak}
        onClose={() => {
          setCelebration(null);
          setActivePage('dashboard');
          loadDashboard();
        }}
      />
    </div>
  );
}
