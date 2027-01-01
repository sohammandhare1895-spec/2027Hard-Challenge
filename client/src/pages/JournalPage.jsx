import { useEffect, useMemo, useState } from 'react';
import {
  UtensilsCrossed,
  Dumbbell,
  Droplets,
  BookOpen,
  Camera,
  CheckCircle2,
  AlertTriangle,
  Save,
  Send,
  ArrowLeft,
  Lock,
  Plus,
  RotateCcw,
  Clock,
  ShieldAlert,
} from 'lucide-react';
import { api } from '../lib/api';
import {
  getLocalPhoto,
  saveOfflineDraft,
  getOfflineDraft,
  deleteOfflineDraft,
} from '../lib/indexedDb';
import {
  evaluateClientEntry,
  formatCountdown,
  formatGap,
  formatReadableDate,
  getDayNumber,
  computePagesRead,
} from '../lib/validation';
import WebcamCapture from '../components/WebcamCapture';

function emptyEntry(waterTarget = 3.8) {
  return {
    nutrition: {
      breakfast: '',
      lunch: '',
      eveningSnacks: '',
      dinner: '',
      otherFood: '',
      cheatMeal: false,
      alcoholConsumed: false,
      notes: '',
    },
    workouts: {
      workout1: { type: '', duration: 0, startTime: '', location: '', description: '' },
      workout2: { type: '', duration: 0, startTime: '', location: '', description: '' },
      gapMinutes: null,
    },
    hydration: {
      targetLitres: waterTarget,
      consumedLitres: 0,
      logs: [],
    },
    reading: {
      bookId: '',
      bookName: '',
      author: '',
      startPage: 0,
      endPage: 0,
      pagesRead: 0,
      dailyLearning: '',
      importantQuotes: '',
      application: '',
    },
    photoMeta: {
      hasLocalPhoto: false,
      capturedAt: null,
      storage: 'indexeddb-local',
    },
  };
}

function SectionHeader({ number, title, icon: Icon, valid, errors }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[var(--border-subtle)] mb-5">
      <div className="flex items-center gap-3">
        <div
          className={`h-10 w-10 rounded-xl flex items-center justify-center border ${
            valid
              ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-400'
              : 'bg-orange-500/12 border-orange-500/30 text-tactical-orange'
          }`}
        >
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[var(--text-muted)]">
            Section 0{number}
          </span>
          <h2 className="font-display text-lg font-bold uppercase tracking-wide text-[var(--text-primary)]">
            {title}
          </h2>
        </div>
      </div>

      <div className="flex items-center gap-2">
        {valid ? (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono bg-emerald-500/12 border border-emerald-500/35 text-emerald-400">
            <CheckCircle2 className="h-3.5 w-3.5" /> Complete
          </span>
        ) : (
          <span
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono bg-amber-500/12 border border-amber-500/35 text-amber-400"
            title={errors?.join(' • ')}
          >
            <AlertTriangle className="h-3.5 w-3.5" /> Incomplete
          </span>
        )}
      </div>
    </div>
  );
}

export default function JournalPage({
  date,
  settings,
  books,
  secondsLeft,
  onBack,
  onToast,
  onSubmitted,
  onCelebrate,
}) {
  const [form, setForm] = useState(() => emptyEntry(settings?.dailyWaterTargetLitres || 3.8));
  const [meta, setMeta] = useState({
    isFuture: false,
    isToday: true,
    submitted: false,
    submittedAt: null,
    status: 'not_started',
  });
  const [savedPhoto, setSavedPhoto] = useState(null);
  const [loading, setLoading] = useState(true);
  const [savingDraft, setSavingDraft] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitIssues, setSubmitIssues] = useState([]);
  const [restoredFromOffline, setRestoredFromOffline] = useState(false);

  const dayNumber = getDayNumber(date);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setSubmitIssues([]);
      setRestoredFromOffline(false);
      try {
        const [res, localPhoto, offlineDraft] = await Promise.all([
          api.getEntry(date),
          getLocalPhoto(date).catch(() => null),
          getOfflineDraft(date).catch(() => null),
        ]);
        if (!active) return;

        setSavedPhoto(localPhoto);
        const serverEntry = res.entry;
        const isLocked = Boolean(serverEntry?.submitted && serverEntry?.status === 'completed');

        setMeta({
          isFuture: res.isFuture,
          isToday: res.isToday,
          submitted: isLocked,
          submittedAt: serverEntry?.submittedAt || null,
          status: serverEntry?.status || 'not_started',
        });

        const base = emptyEntry(settings?.dailyWaterTargetLitres || 3.8);
        if (serverEntry) {
          const merged = {
            nutrition: { ...base.nutrition, ...(serverEntry.nutrition || {}) },
            workouts: {
              workout1: { ...base.workouts.workout1, ...(serverEntry.workouts?.workout1 || {}) },
              workout2: { ...base.workouts.workout2, ...(serverEntry.workouts?.workout2 || {}) },
              gapMinutes: serverEntry.workouts?.gapMinutes ?? null,
            },
            hydration: {
              ...base.hydration,
              ...(serverEntry.hydration || {}),
              targetLitres: serverEntry.hydration?.targetLitres || settings?.dailyWaterTargetLitres || 3.8,
            },
            reading: { ...base.reading, ...(serverEntry.reading || {}) },
            photoMeta: {
              hasLocalPhoto: Boolean(localPhoto || serverEntry.photoMeta?.hasLocalPhoto),
              capturedAt: localPhoto?.capturedAt || serverEntry.photoMeta?.capturedAt || null,
              storage: 'indexeddb-local',
            },
          };
          setForm(merged);
        } else if (offlineDraft?.draft && !isLocked) {
          setForm({
            ...base,
            ...offlineDraft.draft,
            photoMeta: {
              hasLocalPhoto: Boolean(localPhoto),
              capturedAt: localPhoto?.capturedAt || null,
              storage: 'indexeddb-local',
            },
          });
          setRestoredFromOffline(true);
        } else {
          base.photoMeta.hasLocalPhoto = Boolean(localPhoto);
          base.photoMeta.capturedAt = localPhoto?.capturedAt || null;
          setForm(base);
        }
      } catch (err) {
        onToast?.('error', err.message || 'Failed to load daily journal.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [date]);

  // Persist offline draft automatically into IndexedDB when unlocked
  useEffect(() => {
    if (loading || meta.submitted || meta.isFuture) return;
    const t = setTimeout(() => {
      saveOfflineDraft(date, form).catch(() => {});
    }, 800);
    return () => clearTimeout(t);
  }, [form, date, loading, meta.submitted, meta.isFuture]);

  const evaluation = useMemo(
    () => evaluateClientEntry(form, settings || {}, Boolean(savedPhoto)),
    [form, settings, savedPhoto]
  );

  const locked = meta.submitted;
  const warningHours = Number(settings?.warningHoursBeforeMidnight ?? 3);
  const deadlineApproaching =
    meta.isToday && !locked && secondsLeft > 0 && secondsLeft <= warningHours * 3600;

  const updateNutrition = (field, value) =>
    setForm((prev) => ({ ...prev, nutrition: { ...prev.nutrition, [field]: value } }));

  const updateWorkout = (which, field, value) =>
    setForm((prev) => ({
      ...prev,
      workouts: {
        ...prev.workouts,
        [which]: { ...prev.workouts[which], [field]: value },
      },
    }));

  const addWater = (litres) => {
    setForm((prev) => {
      const next = Number((Number(prev.hydration.consumedLitres || 0) + litres).toFixed(2));
      const logs = [...(prev.hydration.logs || []), { amountLitres: litres, timestamp: new Date().toISOString() }];
      return {
        ...prev,
        hydration: { ...prev.hydration, consumedLitres: Math.min(20, next), logs },
      };
    });
  };

  const handleSelectBook = (bookId) => {
    const book = books?.find((b) => b._id === bookId);
    if (!book) {
      setForm((prev) => ({ ...prev, reading: { ...prev.reading, bookId: '' } }));
      return;
    }
    const startPage = Math.min(book.totalPages, (book.currentPage || 0) + 1);
    const minPages = Number(settings?.minReadingPages ?? 10);
    const endPage = Math.min(book.totalPages, startPage + minPages - 1);
    setForm((prev) => ({
      ...prev,
      reading: {
        ...prev.reading,
        bookId: book._id,
        bookName: book.title,
        author: book.author || '',
        startPage,
        endPage,
        pagesRead: computePagesRead({ startPage, endPage }),
      },
    }));
  };

  const updateReading = (field, value) => {
    setForm((prev) => {
      const nextReading = { ...prev.reading, [field]: value };
      nextReading.pagesRead = computePagesRead(nextReading);
      return { ...prev, reading: nextReading };
    });
  };

  const handleSaveDraft = async () => {
    setSavingDraft(true);
    setSubmitIssues([]);
    try {
      await saveOfflineDraft(date, form);
      const payload = {
        ...form,
        photoMeta: {
          hasLocalPhoto: Boolean(savedPhoto),
          capturedAt: savedPhoto?.capturedAt || null,
          storage: 'indexeddb-local',
        },
      };
      const res = await api.saveDraft(date, payload);
      setMeta((m) => ({ ...m, status: res.entry.status }));
      onToast?.('info', res.message || 'Draft saved to database & IndexedDB.');
      onSubmitted?.();
    } catch (err) {
      onToast?.('error', err.message || 'Draft saved offline in IndexedDB (server sync failed).');
    } finally {
      setSavingDraft(false);
    }
  };

  const handleSubmitChallenge = async () => {
    setSubmitting(true);
    setSubmitIssues([]);
    const payload = {
      ...form,
      photoMeta: {
        hasLocalPhoto: Boolean(savedPhoto),
        capturedAt: savedPhoto?.capturedAt || null,
        storage: 'indexeddb-local',
      },
    };
    try {
      const res = await api.submitEntry(date, payload);
      await deleteOfflineDraft(date).catch(() => {});
      setMeta({
        isFuture: false,
        isToday: meta.isToday,
        submitted: true,
        submittedAt: res.entry.submittedAt,
        status: 'completed',
      });
      onSubmitted?.();
      onCelebrate?.(res.message, res.analytics?.currentStreak || 1);
    } catch (err) {
      if (err.data?.validationErrors) {
        const list = [];
        for (const [sec, errs] of Object.entries(err.data.validationErrors)) {
          if (Array.isArray(errs) && errs.length > 0) {
            list.push({ section: sec, messages: errs });
          }
        }
        setSubmitIssues(list);
      }
      onToast?.('warning', err.message || 'Complete all 5 sections before submitting.');
      onSubmitted?.();
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="cmd-card p-12 text-center font-mono text-sm text-[var(--text-muted)]">
        Loading Day {dayNumber} journal...
      </div>
    );
  }

  const waterTarget = Number(form.hydration.targetLitres || settings?.dailyWaterTargetLitres || 3.8);
  const waterPct = Math.min(100, Math.round((Number(form.hydration.consumedLitres || 0) / waterTarget) * 100));

  return (
    <div className="space-y-6 pb-28 panel-enter">
      {/* Top Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <button
            onClick={onBack}
            className="mt-1 p-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-orange-500/40"
            aria-label="Back"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-tactical-orange">
                Day {dayNumber} of 365
              </span>
              {locked && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono uppercase bg-emerald-500/15 border border-emerald-500/35 text-emerald-400">
                  <Lock className="h-3 w-3" /> Submitted & Completed
                </span>
              )}
              {meta.isFuture && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono uppercase bg-slate-500/15 border border-slate-500/35 text-slate-300">
                  Future Date · Submit Locked
                </span>
              )}
              {restoredFromOffline && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono uppercase bg-blue-500/15 border border-blue-500/35 text-blue-400">
                  Restored Offline Draft
                </span>
              )}
            </div>
            <h1 className="font-display text-2xl md:text-3xl font-bold uppercase tracking-wide text-[var(--text-primary)]">
              {formatReadableDate(date)}
            </h1>
          </div>
        </div>

        {/* 5-Section Mini Readiness Indicator */}
        <div className="cmd-card px-4 py-3 flex items-center gap-3">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
              Readiness
            </p>
            <p className="font-display text-lg font-bold text-[var(--text-primary)]">
              {evaluation.doneCount}/5 <span className="text-xs text-tactical-orange">{evaluation.completionPercent}%</span>
            </p>
          </div>
          <div className="flex gap-1.5">
            {['nutrition', 'workouts', 'hydration', 'reading', 'photo'].map((k) => (
              <span
                key={k}
                title={`${k}: ${evaluation.sectionStatus[k] ? 'Complete' : 'Incomplete'}`}
                className={`h-3 w-6 rounded-full transition-colors ${
                  evaluation.sectionStatus[k]
                    ? 'bg-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.7)]'
                    : 'bg-slate-600/35'
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Deadline Approaching Warning */}
      {deadlineApproaching && (
        <div className="flex items-center justify-between gap-3 p-4 rounded-xl border border-amber-500/40 bg-amber-500/12">
          <div className="flex items-center gap-2.5 text-amber-400 text-sm font-medium">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            <span>Deadline approaching! Submit before midnight IST ({settings?.timezone || 'Asia/Kolkata'}).</span>
          </div>
          <span className="font-mono font-bold text-amber-400 tabular-nums">{formatCountdown(secondsLeft)}</span>
        </div>
      )}

      {/* Submission Validation Report */}
      {submitIssues.length > 0 && (
        <div className="cmd-card border-red-500/40 bg-red-500/10 p-5 space-y-2.5">
          <div className="flex items-center gap-2 text-red-400 font-display font-bold uppercase tracking-wide text-sm">
            <ShieldAlert className="h-5 w-5" />
            <span>Incomplete Activities — Entry Saved For Review, Not Counted Completed</span>
          </div>
          <ul className="space-y-1.5 text-xs text-red-200/90 pl-7 list-disc">
            {submitIssues.map((item) => (
              <li key={item.section}>
                <strong className="uppercase">{item.section}:</strong> {item.messages.join(' ')}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* SECTION 1: NUTRITION */}
      <section className="cmd-card p-6">
        <SectionHeader
          number={1}
          title="Nutrition Plan"
          icon={UtensilsCrossed}
          valid={evaluation.sectionStatus.nutrition}
          errors={evaluation.errors.nutrition}
        />
        <p className="text-xs text-[var(--text-muted)] mb-4">
          Active plan: <strong className="text-[var(--text-primary)]">{settings?.nutritionPlanName || 'Clean Whole-Food Protocol'}</strong>
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            ['breakfast', 'Breakfast', 'e.g., 4 boiled eggs, oats, berries'],
            ['lunch', 'Lunch', 'e.g., Grilled chicken, brown rice, broccoli'],
            ['eveningSnacks', 'Evening Snacks', 'e.g., Almonds, whey shake, apple'],
            ['dinner', 'Dinner', 'e.g., Paneer/fish, sautéed vegetables'],
            ['otherFood', 'Other Food / Drinks', 'e.g., Black coffee, green tea'],
          ].map(([key, label, placeholder]) => (
            <div key={key} className={key === 'otherFood' ? 'md:col-span-2' : ''}>
              <label className="block font-mono text-[11px] uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
                {label}
              </label>
              <input
                type="text"
                disabled={locked}
                value={form.nutrition[key]}
                onChange={(e) => updateNutrition(key, e.target.value)}
                placeholder={placeholder}
                className="cmd-input"
              />
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-5">
          <div className="p-4 rounded-xl bg-[var(--bg-panel-alt)] border border-[var(--border-subtle)] flex items-center justify-between">
            <div>
              <p className="font-semibold text-sm text-[var(--text-primary)]">Cheat Meal?</p>
              <p className="text-[11px] text-[var(--text-muted)]">
                {settings?.noCheatMeals !== false ? 'Required: No cheat meals' : 'Tracking only'}
              </p>
            </div>
            <div className="flex gap-1.5">
              {[false, true].map((val) => (
                <button
                  key={String(val)}
                  type="button"
                  disabled={locked}
                  onClick={() => updateNutrition('cheatMeal', val)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-mono font-bold uppercase border transition-colors ${
                    form.nutrition.cheatMeal === val
                      ? val
                        ? 'bg-red-500/25 border-red-500 text-red-300'
                        : 'bg-emerald-500/25 border-emerald-500 text-emerald-300'
                      : 'border-[var(--border-subtle)] text-[var(--text-muted)]'
                  }`}
                >
                  {val ? 'Yes' : 'No'}
                </button>
              ))}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[var(--bg-panel-alt)] border border-[var(--border-subtle)] flex items-center justify-between">
            <div>
              <p className="font-semibold text-sm text-[var(--text-primary)]">Alcohol Consumed?</p>
              <p className="text-[11px] text-[var(--text-muted)]">
                {settings?.noAlcohol !== false ? 'Required: Zero alcohol' : 'Tracking only'}
              </p>
            </div>
            <div className="flex gap-1.5">
              {[false, true].map((val) => (
                <button
                  key={String(val)}
                  type="button"
                  disabled={locked}
                  onClick={() => updateNutrition('alcoholConsumed', val)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-mono font-bold uppercase border transition-colors ${
                    form.nutrition.alcoholConsumed === val
                      ? val
                        ? 'bg-red-500/25 border-red-500 text-red-300'
                        : 'bg-emerald-500/25 border-emerald-500 text-emerald-300'
                      : 'border-[var(--border-subtle)] text-[var(--text-muted)]'
                  }`}
                >
                  {val ? 'Yes' : 'No'}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-4">
          <label className="block font-mono text-[11px] uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
            Additional Notes
          </label>
          <textarea
            rows={2}
            disabled={locked}
            value={form.nutrition.notes}
            onChange={(e) => updateNutrition('notes', e.target.value)}
            placeholder="Energy levels, hunger, meal prep observations..."
            className="cmd-input"
          />
        </div>
      </section>

      {/* SECTION 2: TWO 45-MINUTE WORKOUTS */}
      <section className="cmd-card p-6">
        <SectionHeader
          number={2}
          title={`Two ${settings?.minWorkoutMinutes ?? 45}-Minute Workouts`}
          icon={Dumbbell}
          valid={evaluation.sectionStatus.workouts}
          errors={evaluation.errors.workouts}
        />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {['workout1', 'workout2'].map((key, idx) => {
            const w = form.workouts[key];
            return (
              <div
                key={key}
                className="p-4 rounded-xl bg-[var(--bg-panel-alt)] border border-[var(--border-subtle)] space-y-3.5"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-display font-bold uppercase tracking-wider text-sm text-tactical-orange">
                    Workout 0{idx + 1}
                  </h3>
                  <span className="font-mono text-[10px] text-[var(--text-muted)]">
                    Min {settings?.minWorkoutMinutes ?? 45} min
                  </span>
                </div>

                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)] mb-1">
                    Workout Type
                  </label>
                  <input
                    type="text"
                    disabled={locked}
                    value={w.type}
                    onChange={(e) => updateWorkout(key, 'type', e.target.value)}
                    placeholder={idx === 0 ? 'e.g., Running, Brisk Walk, Cycling' : 'e.g., Strength Training, HIIT'}
                    className="cmd-input"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)] mb-1">
                      Duration (min)
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="720"
                      disabled={locked}
                      value={w.duration || ''}
                      onChange={(e) => updateWorkout(key, 'duration', Number(e.target.value))}
                      placeholder="45"
                      className="cmd-input font-mono"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)] mb-1">
                      Start Time
                    </label>
                    <input
                      type="time"
                      disabled={locked}
                      value={w.startTime}
                      onChange={(e) => updateWorkout(key, 'startTime', e.target.value)}
                      className="cmd-input font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
                    Environment
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {['outdoor', 'indoor'].map((loc) => (
                      <button
                        key={loc}
                        type="button"
                        disabled={locked}
                        onClick={() => updateWorkout(key, 'location', loc)}
                        className={`py-2 rounded-lg text-xs font-mono uppercase font-bold border transition-colors ${
                          w.location === loc
                            ? loc === 'outdoor'
                              ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                              : 'bg-blue-500/20 border-blue-500 text-blue-300'
                            : 'border-[var(--border-subtle)] text-[var(--text-muted)]'
                        }`}
                      >
                        {loc}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)] mb-1">
                    Description
                  </label>
                  <textarea
                    rows={2}
                    disabled={locked}
                    value={w.description}
                    onChange={(e) => updateWorkout(key, 'description', e.target.value)}
                    placeholder="Distance, sets/reps, weather, intensity..."
                    className="cmd-input"
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Time Gap Tracker */}
        <div
          className={`mt-4 p-3.5 rounded-xl border flex flex-wrap items-center justify-between gap-2 text-xs ${
            evaluation.gapMinutes !== null && evaluation.gapMinutes < 0
              ? 'border-red-500/40 bg-red-500/10 text-red-300'
              : 'border-[var(--border-subtle)] bg-[var(--bg-panel-alt)] text-[var(--text-secondary)]'
          }`}
        >
          <span className="inline-flex items-center gap-2 font-mono uppercase">
            <Clock className="h-4 w-4 text-tactical-orange" />
            Time Gap Between Workouts:
          </span>
          <strong className="font-mono text-[var(--text-primary)]">{formatGap(evaluation.gapMinutes)}</strong>
        </div>

        {evaluation.errors.workouts.length > 0 && (
          <div className="mt-3 text-xs text-amber-400 space-y-0.5">
            {evaluation.errors.workouts.map((e, i) => (
              <p key={i}>• {e}</p>
            ))}
          </div>
        )}
      </section>

      {/* SECTION 3: HYDRATION */}
      <section className="cmd-card p-6">
        <SectionHeader
          number={3}
          title="Hydration Protocol"
          icon={Droplets}
          valid={evaluation.sectionStatus.hydration}
          errors={evaluation.errors.hydration}
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 space-y-4">
            {/* Animated Wave Liquid Bar */}
            <div className="relative h-14 rounded-2xl border border-sky-500/30 bg-[#08101a] overflow-hidden">
              <div
                className="absolute inset-y-0 left-0 bg-gradient-to-r from-sky-600 via-cyan-500 to-blue-500 transition-all duration-700 ease-out"
                style={{ width: `${waterPct}%` }}
              >
                <div className="water-wave" />
              </div>
              <div className="relative z-10 h-full px-5 flex items-center justify-between text-white font-mono text-sm font-bold drop-shadow">
                <span>{Number(form.hydration.consumedLitres || 0).toFixed(2)} L / {waterTarget.toFixed(2)} L</span>
                <span>{waterPct}%</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              {[
                { label: '+250 ml', val: 0.25 },
                { label: '+500 ml', val: 0.5 },
                { label: '+1 Litre', val: 1 },
              ].map((btn) => (
                <button
                  key={btn.label}
                  type="button"
                  disabled={locked}
                  onClick={() => addWater(btn.val)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-sky-500/35 bg-sky-500/12 text-sky-400 font-mono text-xs font-bold hover:bg-sky-500/25 transition-colors disabled:opacity-45"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {btn.label}
                </button>
              ))}
              <button
                type="button"
                disabled={locked}
                onClick={() =>
                  setForm((prev) => ({
                    ...prev,
                    hydration: { ...prev.hydration, consumedLitres: 0, logs: [] },
                  }))
                }
                className="btn-secondary text-xs py-2.5 px-3.5"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 grid grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl bg-[var(--bg-panel-alt)] border border-[var(--border-subtle)]">
              <label className="block font-mono text-[10px] uppercase text-[var(--text-muted)] mb-1">
                Actual (L)
              </label>
              <input
                type="number"
                step="0.05"
                min="0"
                max="20"
                disabled={locked}
                value={form.hydration.consumedLitres}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    hydration: { ...prev.hydration, consumedLitres: Math.max(0, Number(e.target.value)) },
                  }))
                }
                className="cmd-input font-mono font-bold"
              />
            </div>
            <div className="p-3.5 rounded-xl bg-[var(--bg-panel-alt)] border border-[var(--border-subtle)]">
              <p className="font-mono text-[10px] uppercase text-[var(--text-muted)] mb-1">Remaining</p>
              <p
                className={`font-display text-2xl font-bold ${
                  evaluation.remainingWater === 0 ? 'text-emerald-400' : 'text-sky-400'
                }`}
              >
                {evaluation.remainingWater === 0 ? 'DONE!' : `${evaluation.remainingWater.toFixed(2)} L`}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 4: READING */}
      <section className="cmd-card p-6">
        <SectionHeader
          number={4}
          title={`Daily Reading (Min ${settings?.minReadingPages ?? 10} Pages)`}
          icon={BookOpen}
          valid={evaluation.sectionStatus.reading}
          errors={evaluation.errors.reading}
        />

        {books && books.length > 0 && (
          <div className="mb-4">
            <label className="block font-mono text-[11px] uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
              Quick-Fill from Reading Planner
            </label>
            <select
              disabled={locked}
              value={form.reading.bookId || ''}
              onChange={(e) => handleSelectBook(e.target.value)}
              className="cmd-input"
            >
              <option value="">— Select a planned book (or type manually below) —</option>
              {books.map((b) => (
                <option key={b._id} value={b._id}>
                  {b.title} ({b.currentPage}/{b.totalPages} pages · target {b.requiredDailyPace}/day)
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block font-mono text-[11px] uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
              Book Name
            </label>
            <input
              type="text"
              disabled={locked}
              value={form.reading.bookName}
              onChange={(e) => updateReading('bookName', e.target.value)}
              placeholder="e.g., Can't Hurt Me"
              className="cmd-input"
            />
          </div>
          <div>
            <label className="block font-mono text-[11px] uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
              Author Name
            </label>
            <input
              type="text"
              disabled={locked}
              value={form.reading.author}
              onChange={(e) => updateReading('author', e.target.value)}
              placeholder="e.g., David Goggins"
              className="cmd-input"
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 mt-4">
          <div>
            <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)] mb-1">
              Starting Page
            </label>
            <input
              type="number"
              min="0"
              disabled={locked}
              value={form.reading.startPage || ''}
              onChange={(e) => updateReading('startPage', Number(e.target.value))}
              className="cmd-input font-mono"
            />
          </div>
          <div>
            <label className="block font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)] mb-1">
              Ending Page
            </label>
            <input
              type="number"
              min="0"
              disabled={locked}
              value={form.reading.endPage || ''}
              onChange={(e) => updateReading('endPage', Number(e.target.value))}
              className="cmd-input font-mono"
            />
          </div>
          <div className="p-2.5 rounded-xl bg-[var(--bg-panel-alt)] border border-[var(--border-subtle)] flex flex-col justify-center items-center">
            <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">Pages Read</span>
            <span
              className={`font-display text-2xl font-bold ${
                evaluation.pagesRead >= (settings?.minReadingPages ?? 10)
                  ? 'text-emerald-400'
                  : 'text-tactical-orange'
              }`}
            >
              {evaluation.pagesRead}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 mt-4">
          <div>
            <label className="block font-mono text-[11px] uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
              Daily Learning
            </label>
            <textarea
              rows={2}
              disabled={locked}
              value={form.reading.dailyLearning}
              onChange={(e) => updateReading('dailyLearning', e.target.value)}
              placeholder="Key insight from today's chapter..."
              className="cmd-input"
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block font-mono text-[11px] uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
                Important Quotes
              </label>
              <textarea
                rows={2}
                disabled={locked}
                value={form.reading.importantQuotes}
                onChange={(e) => updateReading('importantQuotes', e.target.value)}
                placeholder="Quote worth remembering..."
                className="cmd-input"
              />
            </div>
            <div>
              <label className="block font-mono text-[11px] uppercase tracking-wider text-[var(--text-secondary)] mb-1.5">
                How I Will Apply Today’s Learning
              </label>
              <textarea
                rows={2}
                disabled={locked}
                value={form.reading.application}
                onChange={(e) => updateReading('application', e.target.value)}
                placeholder="Concrete action I will take tomorrow..."
                className="cmd-input"
              />
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 5: PROGRESS PHOTO */}
      <section className="cmd-card p-6">
        <SectionHeader
          number={5}
          title="Daily Progress Photo"
          icon={Camera}
          valid={evaluation.sectionStatus.photo}
          errors={evaluation.errors.photo}
        />
        <WebcamCapture
          date={date}
          dayNumber={dayNumber}
          savedPhoto={savedPhoto}
          disabled={locked}
          onPhotoSaved={(record) => {
            setSavedPhoto(record);
            setForm((prev) => ({
              ...prev,
              photoMeta: { hasLocalPhoto: true, capturedAt: record.capturedAt, storage: 'indexeddb-local' },
            }));
            onToast?.('success', 'Progress photo saved privately in IndexedDB.');
          }}
          onPhotoDeleted={() => {
            setSavedPhoto(null);
            setForm((prev) => ({
              ...prev,
              photoMeta: { hasLocalPhoto: false, capturedAt: null, storage: 'indexeddb-local' },
            }));
            onToast?.('info', 'Local progress photo removed.');
          }}
        />
      </section>

      {/* Sticky Submission Command Bar */}
      <div className="fixed bottom-0 left-0 lg:left-[272px] right-0 z-30 border-t border-[var(--border-subtle)] bg-[var(--bg-panel)]/95 backdrop-blur-xl px-4 md:px-8 py-3.5 shadow-[0_-10px_30px_rgba(0,0,0,0.4)]">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-xs font-mono">
            <span className="text-[var(--text-secondary)]">
              {evaluation.doneCount}/5 Complete
            </span>
            {meta.isToday && !locked && (
              <span className={deadlineApproaching ? 'text-amber-400 font-bold' : 'text-[var(--text-muted)]'}>
                Reset in {formatCountdown(secondsLeft)}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            {!locked && (
              <button
                type="button"
                onClick={handleSaveDraft}
                disabled={savingDraft || submitting}
                className="btn-secondary text-xs py-2.5 px-4 flex-1 sm:flex-none"
              >
                <Save className="h-4 w-4" />
                {savingDraft ? 'Saving...' : 'Save Draft'}
              </button>
            )}

            <button
              type="button"
              onClick={handleSubmitChallenge}
              disabled={locked || meta.isFuture || submitting}
              className="btn-tactical text-xs py-2.5 px-5 flex-1 sm:flex-none"
            >
              {locked ? (
                <>
                  <CheckCircle2 className="h-4 w-4" /> Day Completed
                </>
              ) : meta.isFuture ? (
                <>
                  <Lock className="h-4 w-4" /> Future Date Locked
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  {submitting ? 'Validating...' : 'Submit Daily Challenge'}
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
