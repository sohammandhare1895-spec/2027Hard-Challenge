import { useEffect, useRef, useState } from 'react';
import JSZip from 'jszip';
import {
  Save,
  Download,
  Upload,
  Camera,
  Trash2,
  Sun,
  Moon,
  Database,
  AlertTriangle,
} from 'lucide-react';
import { api } from '../lib/api';
import {
  getAllLocalPhotos,
  clearAllLocalPhotos,
  clearAllOfflineDrafts,
  restoreLocalPhotos,
} from '../lib/indexedDb';

export default function SettingsPage({
  settings,
  dbInfo,
  theme,
  onToggleTheme,
  onSettingsUpdated,
  onToast,
}) {
  const [form, setForm] = useState(settings || {});
  const [saving, setSaving] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [clearPhotosOnReset, setClearPhotosOnReset] = useState(false);
  const restoreInputRef = useRef(null);

  useEffect(() => {
    if (settings) setForm(settings);
  }, [settings]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.updateSettings(form);
      onSettingsUpdated?.(res.settings);
      onToast?.('success', 'Daily targets & settings saved.');
    } catch (err) {
      onToast?.('error', err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleFullBackup = async () => {
    try {
      const [jsonRes, photos] = await Promise.all([
        fetch(api.exportJsonUrl).then((r) => r.json()),
        getAllLocalPhotos(),
      ]);
      const fullPayload = { ...jsonRes, localPhotos: photos };
      const blob = new Blob([JSON.stringify(fullPayload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `2027-hard-challenge-full-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      onToast?.('success', `Full backup exported (includes ${photos.length} local photos).`);
    } catch (err) {
      onToast?.('error', `Backup failed: ${err.message}`);
    }
  };

  const handleRestoreFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      await api.restoreBackup({
        entries: parsed.entries || [],
        books: parsed.books || [],
        settings: parsed.settings || null,
      });
      let photoCount = 0;
      if (Array.isArray(parsed.localPhotos) && parsed.localPhotos.length > 0) {
        photoCount = await restoreLocalPhotos(parsed.localPhotos);
      }
      onSettingsUpdated?.();
      onToast?.(
        'success',
        `Restored ${(parsed.entries || []).length} entries, ${(parsed.books || []).length} books, and ${photoCount} local photos.`
      );
    } catch (err) {
      onToast?.('error', `Restore failed: ${err.message}`);
    } finally {
      e.target.value = '';
    }
  };

  const handleExportPhotos = async () => {
    const photos = await getAllLocalPhotos();
    if (photos.length === 0) {
      onToast?.('info', 'No local progress photos stored yet.');
      return;
    }
    const zip = new JSZip();
    for (const p of photos) {
      const base64 = p.dataUrl.split(',')[1];
      if (base64) {
        zip.file(`Day-${String(p.dayNumber || 0).padStart(3, '0')}_${p.date}.jpg`, base64, {
          base64: true,
        });
      }
    }
    const blob = await zip.generateAsync({ type: 'blob' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = '2027-hard-challenge-progress-photos.zip';
    a.click();
    URL.revokeObjectURL(url);
    onToast?.('success', `Exported ${photos.length} photos as ZIP.`);
  };

  const handleReset = async () => {
    if (confirmText !== 'RESET 2027') {
      onToast?.('error', 'Type RESET 2027 exactly to confirm.');
      return;
    }
    try {
      await api.resetChallenge('RESET 2027');
      await clearAllOfflineDrafts();
      if (clearPhotosOnReset) await clearAllLocalPhotos();
      setResetOpen(false);
      setConfirmText('');
      onSettingsUpdated?.();
      onToast?.('info', 'Challenge data has been reset.');
    } catch (err) {
      onToast?.('error', err.message);
    }
  };

  return (
    <div className="space-y-6 panel-enter max-w-4xl">
      <div>
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-tactical-orange mb-1">
          System Configuration & Vault Management
        </p>
        <h1 className="font-display text-3xl font-bold uppercase tracking-wide text-[var(--text-primary)]">
          Settings
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Configure health targets, reminder times, appearance, exports, backups, and data reset.
        </p>
      </div>

      {/* Database Status Banner */}
      <div className="cmd-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Database
            className={`h-5 w-5 ${
              dbInfo?.mode === 'mongodb' ? 'text-emerald-400' : 'text-amber-400'
            }`}
          />
          <div>
            <p className="text-xs font-mono uppercase tracking-wider text-[var(--text-primary)]">
              Storage Engine: {dbInfo?.mode === 'mongodb' ? 'MongoDB (Live)' : 'Local JSON Backup Mode'}
            </p>
            <p className="text-[11px] text-[var(--text-muted)]">
              {dbInfo?.mode === 'mongodb'
                ? 'Connected cleanly to MongoDB for structured records. Photos stay private in IndexedDB.'
                : 'MongoDB URI not reachable — records are safely persisted to server/.data/fallback-store.json until MongoDB starts.'}
            </p>
          </div>
        </div>
        <button onClick={onToggleTheme} className="btn-secondary text-xs py-2 px-3.5">
          {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
          <span>Switch to {theme === 'dark' ? 'Light' : 'Dark'}</span>
        </button>
      </div>

      {/* Daily Targets Form */}
      <form onSubmit={handleSave} className="cmd-card p-6 space-y-5">
        <h2 className="font-display text-lg font-bold uppercase tracking-wider text-[var(--text-primary)]">
          Configurable Daily Targets
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className="block font-mono text-[10px] uppercase text-[var(--text-secondary)] mb-1">
              Nutrition Plan Name
            </label>
            <input
              type="text"
              value={form.nutritionPlanName || ''}
              onChange={(e) => setForm({ ...form, nutritionPlanName: e.target.value })}
              className="cmd-input"
            />
          </div>

          <div>
            <label className="block font-mono text-[10px] uppercase text-[var(--text-secondary)] mb-1">
              Daily Water Target (Litres)
            </label>
            <input
              type="number"
              step="0.1"
              min="0.5"
              max="10"
              value={form.dailyWaterTargetLitres ?? 3.8}
              onChange={(e) => setForm({ ...form, dailyWaterTargetLitres: Number(e.target.value) })}
              className="cmd-input font-mono"
            />
          </div>

          <div>
            <label className="block font-mono text-[10px] uppercase text-[var(--text-secondary)] mb-1">
              Minimum Workout Duration (Minutes)
            </label>
            <input
              type="number"
              min="10"
              max="180"
              value={form.minWorkoutMinutes ?? 45}
              onChange={(e) => setForm({ ...form, minWorkoutMinutes: Number(e.target.value) })}
              className="cmd-input font-mono"
            />
          </div>

          <div>
            <label className="block font-mono text-[10px] uppercase text-[var(--text-secondary)] mb-1">
              Minimum Daily Reading (Pages)
            </label>
            <input
              type="number"
              min="1"
              max="200"
              value={form.minReadingPages ?? 10}
              onChange={(e) => setForm({ ...form, minReadingPages: Number(e.target.value) })}
              className="cmd-input font-mono"
            />
          </div>

          <div>
            <label className="block font-mono text-[10px] uppercase text-[var(--text-secondary)] mb-1">
              Daily Reminder Time (IST)
            </label>
            <input
              type="time"
              value={form.reminderTime || '21:00'}
              onChange={(e) => setForm({ ...form, reminderTime: e.target.value })}
              className="cmd-input font-mono"
            />
          </div>

          <div>
            <label className="block font-mono text-[10px] uppercase text-[var(--text-secondary)] mb-1">
              Deadline Warning Window (Hours Before Midnight)
            </label>
            <input
              type="number"
              min="1"
              max="12"
              value={form.warningHoursBeforeMidnight ?? 3}
              onChange={(e) => setForm({ ...form, warningHoursBeforeMidnight: Number(e.target.value) })}
              className="cmd-input font-mono"
            />
          </div>

          <div>
            <label className="block font-mono text-[10px] uppercase text-[var(--text-secondary)] mb-1">
              Profile / Callsign
            </label>
            <input
              type="text"
              value={form.athleteName || 'Operator'}
              onChange={(e) => setForm({ ...form, athleteName: e.target.value })}
              className="cmd-input"
            />
          </div>
        </div>

        {/* Rule Enforcement Toggles */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          {[
            ['noCheatMeals', 'Enforce Zero Cheat Meals'],
            ['noAlcohol', 'Enforce Zero Alcohol'],
            ['requireOutdoorWorkout', 'Require At Least One Outdoor Workout'],
            ['requireProgressPhoto', 'Require Daily Progress Photo'],
          ].map(([key, label]) => (
            <label
              key={key}
              className="flex items-center justify-between p-3.5 rounded-xl bg-[var(--bg-panel-alt)] border border-[var(--border-subtle)] cursor-pointer text-sm"
            >
              <span className="text-[var(--text-primary)]">{label}</span>
              <input
                type="checkbox"
                checked={form[key] !== false}
                onChange={(e) => setForm({ ...form, [key]: e.target.checked })}
                className="h-4 w-4 accent-[#FF5C1A]"
              />
            </label>
          ))}
        </div>

        <div className="pt-2 flex justify-end">
          <button type="submit" disabled={saving} className="btn-tactical text-xs py-2.5 px-6">
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </form>

      {/* Export & Backup Section */}
      <div className="cmd-card p-6 space-y-4">
        <h2 className="font-display text-lg font-bold uppercase tracking-wider text-[var(--text-primary)]">
          Data Export, Backup & Restore
        </h2>
        <div className="flex flex-wrap gap-3">
          <a href={api.exportJsonUrl} download className="btn-secondary text-xs py-2.5 px-4">
            <Download className="h-4 w-4" /> Export JSON
          </a>
          <a href={api.exportCsvUrl} download className="btn-secondary text-xs py-2.5 px-4">
            <Download className="h-4 w-4" /> Export CSV
          </a>
          <button onClick={handleFullBackup} className="btn-secondary text-xs py-2.5 px-4">
            <Download className="h-4 w-4 text-tactical-orange" /> Full Backup (+ Local Photos)
          </button>
          <button
            onClick={() => restoreInputRef.current?.click()}
            className="btn-secondary text-xs py-2.5 px-4"
          >
            <Upload className="h-4 w-4 text-emerald-400" /> Restore Backup
          </button>
          <input
            ref={restoreInputRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={handleRestoreFile}
          />
          <button onClick={handleExportPhotos} className="btn-secondary text-xs py-2.5 px-4">
            <Camera className="h-4 w-4 text-sky-400" /> Export Photos ZIP
          </button>
        </div>
      </div>

      {/* Danger Zone */}
      <div className="cmd-card border-red-500/35 bg-red-500/5 p-6 space-y-3">
        <div className="flex items-center gap-2 text-red-400 font-display font-bold uppercase tracking-wide">
          <AlertTriangle className="h-5 w-5" />
          <span>Danger Zone</span>
        </div>
        <p className="text-xs text-[var(--text-secondary)]">
          Resetting deletes all daily entries, reading planner books, and offline drafts. This cannot be undone.
        </p>
        <button
          onClick={() => setResetOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-red-500/45 bg-red-500/15 text-red-400 font-mono text-xs font-bold uppercase hover:bg-red-500/25"
        >
          <Trash2 className="h-4 w-4" /> Reset Challenge Data
        </button>
      </div>

      {/* Reset Confirmation Modal */}
      {resetOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="cmd-card max-w-md w-full p-6 space-y-4 border-red-500/50 panel-enter">
            <h3 className="font-display text-xl font-bold uppercase text-red-400">
              Confirm Complete Reset
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Type <strong className="text-white font-mono">RESET 2027</strong> below to confirm wiping your challenge history.
            </p>
            <input
              type="text"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="RESET 2027"
              className="cmd-input font-mono"
            />
            <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer">
              <input
                type="checkbox"
                checked={clearPhotosOnReset}
                onChange={(e) => setClearPhotosOnReset(e.target.checked)}
                className="accent-red-500"
              />
              Also delete all private progress photos stored in IndexedDB
            </label>
            <div className="flex justify-end gap-2.5 pt-2">
              <button onClick={() => setResetOpen(false)} className="btn-secondary text-xs">
                Cancel
              </button>
              <button
                onClick={handleReset}
                disabled={confirmText !== 'RESET 2027'}
                className="px-4 py-2 rounded-xl bg-red-600 text-white font-mono text-xs font-bold uppercase disabled:opacity-40"
              >
                Confirm Reset
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
