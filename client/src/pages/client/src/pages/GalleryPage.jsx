import { useEffect, useMemo, useState } from 'react';
import JSZip from 'jszip';
import {
  Camera,
  Lock,
  Download,
  Columns2,
  SlidersHorizontal,
  X,
  Trash2,
} from 'lucide-react';
import { getAllLocalPhotos, deleteLocalPhoto } from '../lib/indexedDb';
import { MONTH_NAMES } from '../lib/validation';

export default function GalleryPage({ onOpenJournal, onToast }) {
  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [monthFilter, setMonthFilter] = useState('all');
  const [compareMode, setCompareMode] = useState('slider'); // slider | side
  const [leftDate, setLeftDate] = useState('');
  const [rightDate, setRightDate] = useState('');
  const [sliderPos, setSliderPos] = useState(50);
  const [lightbox, setLightbox] = useState(null);
  const [exporting, setExporting] = useState(false);

  const loadPhotos = async () => {
    setLoading(true);
    try {
      const list = await getAllLocalPhotos();
      setPhotos(list);
      if (list.length > 0) {
        setLeftDate(list[0].date);
        setRightDate(list[list.length - 1].date);
      }
    } catch (err) {
      onToast?.('error', `Could not read IndexedDB: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPhotos();
  }, []);

  const filtered = useMemo(() => {
    if (monthFilter === 'all') return photos;
    const mStr = String(monthFilter).padStart(2, '0');
    return photos.filter((p) => p.date.slice(5, 7) === mStr);
  }, [photos, monthFilter]);

  const leftPhoto = photos.find((p) => p.date === leftDate) || photos[0];
  const rightPhoto = photos.find((p) => p.date === rightDate) || photos[photos.length - 1];

  const handleExportZip = async () => {
    if (photos.length === 0) return;
    setExporting(true);
    try {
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
      onToast?.('success', `Exported ${photos.length} progress photos as ZIP.`);
    } catch (err) {
      onToast?.('error', `Export failed: ${err.message}`);
    } finally {
      setExporting(false);
    }
  };

  const handleDelete = async (photo) => {
    if (!window.confirm(`Remove local progress photo for ${photo.date}?`)) return;
    await deleteLocalPhoto(photo.date);
    setLightbox(null);
    loadPhotos();
    onToast?.('info', `Removed photo for ${photo.date}.`);
  };

  return (
    <div className="space-y-6 panel-enter">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.2em] text-emerald-400 mb-1">
            <Lock className="h-3.5 w-3.5" />
            <span>Strictly Local IndexedDB Vault</span>
          </div>
          <h1 className="font-display text-3xl font-bold uppercase tracking-wide text-[var(--text-primary)]">
            Progress Gallery
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Private transformation log. Photos never leave your browser.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            className="cmd-input w-auto py-2 px-3 text-xs font-mono uppercase"
          >
            <option value="all">All Months ({photos.length})</option>
            {MONTH_NAMES.map((m, i) => (
              <option key={m} value={i + 1}>
                {m} 2027
              </option>
            ))}
          </select>
          <button
            disabled={photos.length === 0 || exporting}
            onClick={handleExportZip}
            className="btn-secondary text-xs py-2.5 px-4"
          >
            <Download className="h-4 w-4" />
            {exporting ? 'Packing ZIP...' : 'Export Photos ZIP'}
          </button>
        </div>
      </div>

      {/* Day 1 vs Latest Comparison Module */}
      {photos.length >= 1 && (
        <div className="cmd-card hud-corners p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold uppercase tracking-wider text-[var(--text-primary)]">
                Transformation Comparison
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Compare Day 1 (baseline) with your latest captured progress photo.
              </p>
            </div>
            <div className="flex gap-1.5">
              <button
                onClick={() => setCompareMode('slider')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono border ${
                  compareMode === 'slider'
                    ? 'bg-orange-500/20 border-orange-500 text-tactical-orange'
                    : 'border-[var(--border-subtle)] text-[var(--text-muted)]'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" /> Split Slider
              </button>
              <button
                onClick={() => setCompareMode('side')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono border ${
                  compareMode === 'side'
                    ? 'bg-orange-500/20 border-orange-500 text-tactical-orange'
                    : 'border-[var(--border-subtle)] text-[var(--text-muted)]'
                }`}
              >
                <Columns2 className="h-3.5 w-3.5" /> Side-by-Side
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 max-w-xl">
            <div>
              <label className="block font-mono text-[10px] uppercase text-[var(--text-muted)] mb-1">Before (Left)</label>
              <select
                value={leftPhoto?.date || ''}
                onChange={(e) => setLeftDate(e.target.value)}
                className="cmd-input py-2 text-xs font-mono"
              >
                {photos.map((p) => (
                  <option key={p.date} value={p.date}>
                    Day {p.dayNumber} · {p.date}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-mono text-[10px] uppercase text-[var(--text-muted)] mb-1">After (Right)</label>
              <select
                value={rightPhoto?.date || ''}
                onChange={(e) => setRightDate(e.target.value)}
                className="cmd-input py-2 text-xs font-mono"
              >
                {photos.map((p) => (
                  <option key={p.date} value={p.date}>
                    Day {p.dayNumber} · {p.date}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {compareMode === 'slider' ? (
            <div className="relative max-w-xl aspect-[4/3] rounded-2xl overflow-hidden border border-[var(--border-subtle)] bg-black select-none">
              <img
                src={rightPhoto.dataUrl}
                alt={`Day ${rightPhoto.dayNumber}`}
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div
                className="absolute inset-0 overflow-hidden"
                style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
              >
                <img
                  src={leftPhoto.dataUrl}
                  alt={`Day ${leftPhoto.dayNumber}`}
                  className="w-full h-full object-cover"
                />
              </div>
              <div
                className="absolute top-0 bottom-0 w-0.5 bg-tactical-orange shadow-[0_0_12px_rgba(255,92,26,1)] pointer-events-none"
                style={{ left: `${sliderPos}%` }}
              />
              <span className="absolute top-3 left-3 px-2 py-0.5 rounded bg-black/70 font-mono text-[10px] text-white uppercase">
                Day {leftPhoto.dayNumber}
              </span>
              <span className="absolute top-3 right-3 px-2 py-0.5 rounded bg-black/70 font-mono text-[10px] text-tactical-orange uppercase">
                Day {rightPhoto.dayNumber}
              </span>
              <input
                type="range"
                min="0"
                max="100"
                value={sliderPos}
                onChange={(e) => setSliderPos(Number(e.target.value))}
                className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize"
                aria-label="Compare progress photos"
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[leftPhoto, rightPhoto].map((p, i) => (
                <div key={`${p.date}-${i}`} className="relative rounded-2xl overflow-hidden border border-[var(--border-subtle)] aspect-[4/3] bg-black">
                  <img src={p.dataUrl} alt={`Day ${p.dayNumber}`} className="w-full h-full object-cover" />
                  <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-lg bg-black/75 font-mono text-xs text-white">
                    {i === 0 ? 'BASELINE · ' : 'LATEST · '}Day {p.dayNumber} ({p.date})
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Photo Grid */}
      {loading ? (
        <div className="cmd-card p-12 text-center font-mono text-sm text-[var(--text-muted)]">
          Reading private local vault...
        </div>
      ) : filtered.length === 0 ? (
        <div className="cmd-card p-12 text-center space-y-3">
          <div className="mx-auto h-14 w-14 rounded-2xl bg-orange-500/12 border border-orange-500/25 flex items-center justify-center">
            <Camera className="h-6 w-6 text-tactical-orange" />
          </div>
          <h3 className="font-display text-lg font-bold uppercase text-[var(--text-primary)]">
            No Progress Photos Captured Yet
          </h3>
          <p className="text-sm text-[var(--text-secondary)] max-w-md mx-auto">
            Capture your daily selfie inside any day’s journal. Photos are kept 100% private in IndexedDB.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {filtered.map((p) => (
            <button
              key={p.date}
              onClick={() => setLightbox(p)}
              className="group relative aspect-[4/5] rounded-2xl overflow-hidden border border-[var(--border-subtle)] bg-black hover:border-tactical-orange transition-all"
            >
              <img
                src={p.dataUrl}
                alt={`Day ${p.dayNumber}`}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/90 via-black/45 to-transparent text-left">
                <p className="font-display font-bold text-sm text-white uppercase">Day {p.dayNumber}</p>
                <p className="font-mono text-[10px] text-slate-300">{p.date}</p>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Lightbox */}
      {lightbox && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4"
          onClick={() => setLightbox(null)}
        >
          <div
            className="cmd-card max-w-2xl w-full p-5 space-y-4 panel-enter"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-lg font-bold uppercase text-[var(--text-primary)]">
                  Day {lightbox.dayNumber} · {lightbox.date}
                </h3>
                <p className="font-mono text-[11px] text-[var(--text-muted)]">
                  Captured {new Date(lightbox.capturedAt).toLocaleString('en-IN')}
                </p>
              </div>
              <button onClick={() => setLightbox(null)} className="p-1.5 rounded-lg hover:bg-[var(--bg-elevated)]">
                <X className="h-5 w-5" />
              </button>
            </div>
            <img
              src={lightbox.dataUrl}
              alt={`Day ${lightbox.dayNumber}`}
              className="w-full max-h-[65vh] object-contain rounded-xl bg-black"
            />
            <div className="flex flex-wrap justify-between gap-2">
              <button
                onClick={() => {
                  const target = lightbox.date;
                  setLightbox(null);
                  onOpenJournal?.(target);
                }}
                className="btn-secondary text-xs"
              >
                Open Day Journal
              </button>
              <div className="flex gap-2">
                <a
                  href={lightbox.dataUrl}
                  download={`2027-day-${lightbox.dayNumber}-${lightbox.date}.jpg`}
                  className="btn-secondary text-xs"
                >
                  <Download className="h-3.5 w-3.5" /> Save Copy
                </a>
                <button
                  onClick={() => handleDelete(lightbox)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-red-500/35 bg-red-500/10 text-red-400 text-xs font-semibold"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
