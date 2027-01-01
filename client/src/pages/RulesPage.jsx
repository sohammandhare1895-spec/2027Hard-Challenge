import {
  ShieldCheck,
  UtensilsCrossed,
  Ban,
  WineOff,
  Dumbbell,
  Trees,
  Droplets,
  BookOpen,
  Camera,
  Clock,
  Settings,
  Info,
} from 'lucide-react';

export default function RulesPage({ settings, onNavigate }) {
  const rules = [
    {
      num: '01',
      title: 'Follow Your Selected Nutrition Plan',
      detail: `Active Protocol: ${settings?.nutritionPlanName || 'Clean Whole-Food Protocol'}. Record every meal honestly each day.`,
      icon: UtensilsCrossed,
      active: true,
    },
    {
      num: '02',
      title: 'Zero Cheat Meals',
      detail: 'No unplanned indulgences, junk food, or fast-food detours during the 365-day cycle.',
      icon: Ban,
      active: settings?.noCheatMeals !== false,
    },
    {
      num: '03',
      title: 'Zero Alcohol',
      detail: 'Complete sobriety throughout the challenge to protect sleep, recovery, and clarity.',
      icon: WineOff,
      active: settings?.noAlcohol !== false,
    },
    {
      num: '04',
      title: `Two ${settings?.minWorkoutMinutes ?? 45}-Minute Workouts`,
      detail: `Complete two distinct workout sessions daily, each lasting at least ${settings?.minWorkoutMinutes ?? 45} minutes.`,
      icon: Dumbbell,
      active: true,
    },
    {
      num: '05',
      title: 'At Least One Outdoor Workout',
      detail: 'No matter the weather, at least one session must be executed outdoors.',
      icon: Trees,
      active: settings?.requireOutdoorWorkout !== false,
    },
    {
      num: '06',
      title: `Daily Hydration Target: ${settings?.dailyWaterTargetLitres ?? 3.8} Litres`,
      detail: 'Hit your configured hydration goal every single day before midnight.',
      icon: Droplets,
      active: true,
    },
    {
      num: '07',
      title: `Read ${settings?.minReadingPages ?? 10}+ Pages Daily`,
      detail: 'Nonfiction or self-improvement books only. Record key learnings, quotes, and real-world application.',
      icon: BookOpen,
      active: true,
    },
    {
      num: '08',
      title: 'Capture One Private Progress Photo',
      detail: 'Snap a daily selfie via live webcam. Stored strictly in your browser IndexedDB — never uploaded.',
      icon: Camera,
      active: settings?.requireProgressPhoto !== false,
    },
    {
      num: '09',
      title: 'Submit Before Midnight (IST)',
      detail: `All 5 sections must be validated and submitted before 00:00 ${settings?.timezone || 'Asia/Kolkata'}. Reminder set for ${settings?.reminderTime || '21:00'}.`,
      icon: Clock,
      active: true,
    },
  ];

  return (
    <div className="space-y-6 panel-enter">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-tactical-orange mb-1">
            Standard Operating Protocol
          </p>
          <h1 className="font-display text-3xl font-bold uppercase tracking-wide text-[var(--text-primary)]">
            Challenge Rules
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            The nine non-negotiable standards governing January 1 to December 31, 2027.
          </p>
        </div>

        <button onClick={() => onNavigate('settings')} className="btn-secondary text-xs py-2.5 px-4">
          <Settings className="h-4 w-4" /> Configure Targets
        </button>
      </div>

      {/* Safety Notice */}
      <div className="cmd-card border-blue-500/35 bg-blue-500/10 p-4 flex items-start gap-3">
        <Info className="h-5 w-5 text-blue-400 shrink-0 mt-0.5" />
        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
          <strong className="text-[var(--text-primary)]">Safety & Configurability:</strong> All health-related targets
          (hydration litres, workout durations, outdoor requirement, reading minimums) can be safely customized in{' '}
          <button onClick={() => onNavigate('settings')} className="text-tactical-orange underline">
            Settings
          </button>{' '}
          if you need to adapt to recovery days, medical advice, or travel.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {rules.map((r) => {
          const Icon = r.icon;
          return (
            <div key={r.num} className="cmd-card cmd-card-interactive p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <div className="h-10 w-10 rounded-xl bg-orange-500/12 border border-orange-500/25 flex items-center justify-center text-tactical-orange">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`px-2 py-0.5 rounded-full font-mono text-[10px] uppercase border ${
                      r.active
                        ? 'border-emerald-500/35 bg-emerald-500/12 text-emerald-400'
                        : 'border-slate-500/35 bg-slate-500/12 text-slate-400'
                    }`}
                  >
                    {r.active ? 'Enforced' : 'Optional'}
                  </span>
                  <span className="font-mono text-xs font-bold text-[var(--text-muted)]">#{r.num}</span>
                </div>
              </div>
              <h3 className="font-display text-base font-bold uppercase tracking-wide text-[var(--text-primary)]">
                {r.title}
              </h3>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{r.detail}</p>
            </div>
          );
        })}
      </div>

      <div className="cmd-card hud-corners p-6 flex items-center gap-4">
        <ShieldCheck className="h-10 w-10 text-tactical-orange shrink-0" />
        <div>
          <h3 className="font-display font-bold uppercase tracking-wide text-[var(--text-primary)]">
            Integrity Pledge
          </h3>
          <p className="text-sm text-[var(--text-secondary)]">
            Incomplete entries are preserved for self-review but never counted toward streaks or completion percentage.
            Duplicate submissions and future date submissions are automatically blocked.
          </p>
        </div>
      </div>
    </div>
  );
}
