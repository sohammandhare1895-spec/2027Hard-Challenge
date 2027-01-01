import { CheckCircle2, AlertTriangle, Info, X, Trophy } from 'lucide-react';

export function ToastBanner({ toast, onDismiss }) {
  if (!toast) return null;
  const styles = {
    success: 'border-emerald-500/40 bg-emerald-950/90 text-emerald-100',
    error: 'border-red-500/40 bg-red-950/90 text-red-100',
    warning: 'border-amber-500/40 bg-amber-950/90 text-amber-100',
    info: 'border-blue-500/40 bg-slate-900/95 text-slate-100',
  };
  const Icon =
    toast.type === 'success'
      ? CheckCircle2
      : toast.type === 'error' || toast.type === 'warning'
      ? AlertTriangle
      : Info;

  return (
    <div className="fixed bottom-5 right-5 z-[90] max-w-md w-[calc(100vw-2.5rem)] panel-enter">
      <div
        className={`flex items-start gap-3 p-4 rounded-xl border backdrop-blur-md shadow-2xl ${
          styles[toast.type] || styles.info
        }`}
      >
        <Icon className="h-5 w-5 shrink-0 mt-0.5" />
        <div className="flex-1 text-sm leading-snug font-medium">{toast.message}</div>
        <button onClick={onDismiss} className="opacity-70 hover:opacity-100">
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

export function CelebrationModal({ message, streak, onClose }) {
  if (!message) return null;
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="cmd-card hud-corners max-w-md w-full p-7 text-center space-y-5 panel-enter border-orange-500/40">
        <div className="mx-auto h-20 w-20 rounded-full bg-gradient-to-br from-[#FF5C1A] to-[#EF233C] flex items-center justify-center shadow-[0_0_50px_rgba(255,92,26,0.55)]">
          <Trophy className="h-10 w-10 text-white" />
        </div>
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.25em] text-tactical-orange">
            Mission Accomplished
          </p>
          <h2 className="mt-2 font-display text-2xl font-bold uppercase tracking-wide text-[var(--text-primary)]">
            {message}
          </h2>
          {streak > 0 && (
            <p className="mt-2 text-sm text-[var(--text-secondary)]">
              Current active streak: <span className="font-bold text-tactical-orange">{streak} {streak === 1 ? 'day' : 'days'}</span>
            </p>
          )}
        </div>
        <button onClick={onClose} className="btn-tactical w-full py-3">
          Return to Command Center
        </button>
      </div>
    </div>
  );
}
