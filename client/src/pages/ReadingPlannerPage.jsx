import { useMemo, useState } from 'react';
import {
  BookOpen,
  Plus,
  Edit3,
  Trash2,
  CheckCircle2,
  Calendar,
  AlertTriangle,
  X,
  ListChecks,
} from 'lucide-react';
import { api } from '../lib/api';

const BOOK_COLORS = ['#FF5C1A', '#EF233C', '#10B981', '#3B82F6', '#F59E0B', '#A855F7'];

const emptyForm = (today) => ({
  title: '',
  author: '',
  category: 'self-improvement',
  totalPages: 250,
  currentPage: 0,
  startDate: today || '2027-01-01',
  targetDate: '2027-01-25',
  notes: '',
  color: '#FF5C1A',
});

function buildSchedule(book) {
  const rows = [];
  const start = new Date(`${book.startDate}T00:00:00Z`);
  const end = new Date(`${book.targetDate}T00:00:00Z`);
  const totalDays = Math.max(1, Math.round((end - start) / 86400000) + 1);
  const perDay = Math.ceil(book.totalPages / totalDays);
  let cursor = 1;
  for (let i = 0; i < totalDays && cursor <= book.totalPages; i += 1) {
    const dt = new Date(start.getTime() + i * 86400000);
    const dateStr = dt.toISOString().slice(0, 10);
    const endPage = Math.min(book.totalPages, cursor + perDay - 1);
    rows.push({
      day: i + 1,
      date: dateStr,
      from: cursor,
      to: endPage,
      pages: endPage - cursor + 1,
      done: book.currentPage >= endPage,
    });
    cursor = endPage + 1;
  }
  return rows;
}

export default function ReadingPlannerPage({ books = [], today, onRefresh, onToast }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(() => emptyForm(today));
  const [scheduleBook, setScheduleBook] = useState(null);
  const [filter, setFilter] = useState('all'); // all | reading | planned | completed
  const [saving, setSaving] = useState(false);

  const stats = useMemo(() => {
    const completed = books.filter((b) => b.status === 'completed').length;
    const totalPages = books.reduce((s, b) => s + Number(b.totalPages || 0), 0);
    const readPages = books.reduce((s, b) => s + Number(b.currentPage || 0), 0);
    const overdue = books.filter((b) => b.isOverdue).length;
    return { completed, totalPages, readPages, overdue };
  }, [books]);

  const filteredBooks = useMemo(() => {
    if (filter === 'all') return books;
    return books.filter((b) => b.status === filter);
  }, [books, filter]);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm(today));
    setModalOpen(true);
  };

  const openEdit = (book) => {
    setEditingId(book._id);
    setForm({
      title: book.title,
      author: book.author || '',
      category: book.category || 'self-improvement',
      totalPages: book.totalPages,
      currentPage: book.currentPage || 0,
      startDate: book.startDate,
      targetDate: book.targetDate,
      notes: book.notes || '',
      color: book.color || '#FF5C1A',
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingId) {
        await api.updateBook(editingId, form);
        onToast?.('success', 'Book timeline updated.');
      } else {
        await api.createBook(form);
        onToast?.('success', 'Book added to your 2027 Reading Planner.');
      }
      setModalOpen(false);
      onRefresh?.();
    } catch (err) {
      onToast?.('error', err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (book) => {
    if (!window.confirm(`Delete "${book.title}" from your Reading Planner?`)) return;
    try {
      await api.deleteBook(book._id);
      onToast?.('info', 'Book removed.');
      onRefresh?.();
    } catch (err) {
      onToast?.('error', err.message);
    }
  };

  const handleQuickProgress = async (book, delta) => {
    const next = Math.max(0, Math.min(book.totalPages, (book.currentPage || 0) + delta));
    try {
      await api.updateBook(book._id, { currentPage: next });
      onToast?.('success', `Updated "${book.title}" to page ${next}.`);
      onRefresh?.();
    } catch (err) {
      onToast?.('error', err.message);
    }
  };

  const handleMarkCompleted = async (book) => {
    try {
      await api.updateBook(book._id, { status: 'completed', currentPage: book.totalPages });
      onToast?.('success', `Completed "${book.title}"!`);
      onRefresh?.();
    } catch (err) {
      onToast?.('error', err.message);
    }
  };

  return (
    <div className="space-y-6 panel-enter">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-tactical-orange mb-1">
            Intel & Knowledge Acquisition
          </p>
          <h1 className="font-display text-3xl font-bold uppercase tracking-wide text-[var(--text-primary)]">
            Reading Planner
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Schedule nonfiction books, auto-calculate daily page targets, and track completion deadlines.
          </p>
        </div>

        <button onClick={openCreate} className="btn-tactical text-xs py-2.5 px-5">
          <Plus className="h-4 w-4" /> Add Book
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Books', value: books.length, accent: 'text-[var(--text-primary)]' },
          { label: 'Completed', value: stats.completed, accent: 'text-emerald-400' },
          { label: 'Pages Progress', value: `${stats.readPages}/${stats.totalPages}`, accent: 'text-tactical-orange' },
          { label: 'Overdue Deadlines', value: stats.overdue, accent: stats.overdue > 0 ? 'text-red-400' : 'text-[var(--text-muted)]' },
        ].map((s) => (
          <div key={s.label} className="cmd-card p-4">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)]">{s.label}</p>
            <p className={`mt-2 font-display text-2xl font-bold ${s.accent}`}>{s.value}</p>
          </div>
        ))}
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          ['all', 'All Books'],
          ['reading', 'Currently Reading'],
          ['planned', 'Upcoming'],
          ['completed', 'Completed'],
        ].map(([id, label]) => (
          <button
            key={id}
            onClick={() => setFilter(id)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-mono uppercase tracking-wider border transition-colors ${
              filter === id
                ? 'bg-orange-500/20 border-orange-500 text-tactical-orange font-bold'
                : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-orange-500/40'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Books Grid */}
      {filteredBooks.length === 0 ? (
        <div className="cmd-card p-12 text-center space-y-3">
          <div className="mx-auto h-14 w-14 rounded-2xl bg-orange-500/12 border border-orange-500/25 flex items-center justify-center">
            <BookOpen className="h-6 w-6 text-tactical-orange" />
          </div>
          <h3 className="font-display text-lg font-bold uppercase text-[var(--text-primary)]">
            No Books In This View
          </h3>
          <p className="text-sm text-[var(--text-secondary)] max-w-md mx-auto">
            Add your nonfiction or self-improvement books to generate automatic daily reading schedules.
          </p>
          <button onClick={openCreate} className="btn-tactical text-xs py-2.5 px-4">
            <Plus className="h-4 w-4" /> Schedule First Book
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredBooks.map((book) => (
            <div key={book._id} className="cmd-card p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="h-9 w-2 rounded-full shrink-0"
                      style={{ backgroundColor: book.color || '#FF5C1A' }}
                    />
                    <div className="min-w-0">
                      <h3 className="font-display text-lg font-bold text-[var(--text-primary)] truncate">
                        {book.title}
                      </h3>
                      <p className="text-xs text-[var(--text-secondary)] truncate">
                        {book.author || 'Unknown Author'} · {book.category}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full font-mono text-[10px] uppercase border shrink-0 ${
                      book.status === 'completed'
                        ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-400'
                        : book.isOverdue
                        ? 'border-red-500/40 bg-red-500/15 text-red-400'
                        : book.status === 'reading'
                        ? 'border-orange-500/40 bg-orange-500/15 text-tactical-orange'
                        : 'border-blue-500/40 bg-blue-500/15 text-blue-400'
                    }`}
                  >
                    {book.isOverdue ? 'Overdue' : book.status}
                  </span>
                </div>

                {/* Progress Bar */}
                <div className="mt-4">
                  <div className="flex justify-between text-xs font-mono mb-1.5">
                    <span>{book.currentPage} / {book.totalPages} pages</span>
                    <span className="text-tactical-orange font-bold">{book.progressPercent}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-black/20 dark:bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${book.progressPercent}%`,
                        backgroundColor: book.status === 'completed' ? '#10B981' : book.color || '#FF5C1A',
                      }}
                    />
                  </div>
                </div>

                {/* Schedule Metrics */}
                <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
                  <div className="p-2.5 rounded-lg bg-[var(--bg-panel-alt)] border border-[var(--border-subtle)]">
                    <p className="font-mono text-[10px] uppercase text-[var(--text-muted)]">Auto Target</p>
                    <p className="font-bold text-[var(--text-primary)]">{book.dailyTargetPages} p/day</p>
                  </div>
                  <div className="p-2.5 rounded-lg bg-[var(--bg-panel-alt)] border border-[var(--border-subtle)]">
                    <p className="font-mono text-[10px] uppercase text-[var(--text-muted)]">Current Pace</p>
                    <p className="font-bold text-tactical-orange">{book.requiredDailyPace} p/day</p>
                  </div>
                </div>

                <div className="mt-3 flex items-center gap-1.5 text-[11px] font-mono text-[var(--text-muted)]">
                  <Calendar className="h-3.5 w-3.5" />
                  <span>{book.startDate} → {book.targetDate}</span>
                </div>
                {book.isOverdue && (
                  <div className="mt-2 flex items-center gap-1.5 text-[11px] text-red-400">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    <span>Deadline passed — edit timeline to reschedule.</span>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="pt-3 border-t border-[var(--border-subtle)] flex flex-wrap gap-2">
                {book.status !== 'completed' && (
                  <>
                    <button
                      onClick={() => handleQuickProgress(book, 10)}
                      className="btn-secondary text-[11px] py-1.5 px-2.5"
                    >
                      +10 Pages
                    </button>
                    <button
                      onClick={() => handleMarkCompleted(book)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/12 text-emerald-400 text-[11px] font-semibold hover:bg-emerald-500/20"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Done
                    </button>
                  </>
                )}
                <button
                  onClick={() => setScheduleBook(book)}
                  className="btn-secondary text-[11px] py-1.5 px-2.5"
                >
                  <ListChecks className="h-3.5 w-3.5" /> Schedule
                </button>
                <button
                  onClick={() => openEdit(book)}
                  className="btn-secondary text-[11px] py-1.5 px-2.5 ml-auto"
                  title="Edit timeline"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => handleDelete(book)}
                  className="p-1.5 rounded-lg border border-red-500/30 bg-red-500/10 text-red-400 hover:bg-red-500/20"
                  title="Delete book"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Book Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="cmd-card max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto panel-enter">
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-display text-xl font-bold uppercase tracking-wide text-[var(--text-primary)]">
                {editingId ? 'Edit Reading Timeline' : 'Add Book to 2027 Plan'}
              </h2>
              <button onClick={() => setModalOpen(false)} className="p-1.5 rounded-lg hover:bg-[var(--bg-elevated)]">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block font-mono text-[10px] uppercase text-[var(--text-secondary)] mb-1">
                  Book Title *
                </label>
                <input
                  required
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g., Atomic Habits"
                  className="cmd-input"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-mono text-[10px] uppercase text-[var(--text-secondary)] mb-1">
                    Author
                  </label>
                  <input
                    type="text"
                    value={form.author}
                    onChange={(e) => setForm({ ...form, author: e.target.value })}
                    placeholder="e.g., James Clear"
                    className="cmd-input"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase text-[var(--text-secondary)] mb-1">
                    Category
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="cmd-input"
                  >
                    <option value="self-improvement">Self-Improvement</option>
                    <option value="nonfiction">Nonfiction</option>
                    <option value="psychology">Psychology</option>
                    <option value="biography">Biography</option>
                    <option value="health">Health & Fitness</option>
                    <option value="business">Business</option>
                    <option value="philosophy">Philosophy</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-mono text-[10px] uppercase text-[var(--text-secondary)] mb-1">
                    Total Pages *
                  </label>
                  <input
                    required
                    type="number"
                    min="1"
                    max="5000"
                    value={form.totalPages}
                    onChange={(e) => setForm({ ...form, totalPages: Number(e.target.value) })}
                    className="cmd-input font-mono"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase text-[var(--text-secondary)] mb-1">
                    Current Page
                  </label>
                  <input
                    type="number"
                    min="0"
                    max={form.totalPages}
                    value={form.currentPage}
                    onChange={(e) => setForm({ ...form, currentPage: Number(e.target.value) })}
                    className="cmd-input font-mono"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-mono text-[10px] uppercase text-[var(--text-secondary)] mb-1">
                    Start Date (2027) *
                  </label>
                  <input
                    required
                    type="date"
                    min="2027-01-01"
                    max="2027-12-31"
                    value={form.startDate}
                    onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                    className="cmd-input font-mono"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase text-[var(--text-secondary)] mb-1">
                    Target Date (2027) *
                  </label>
                  <input
                    required
                    type="date"
                    min="2027-01-01"
                    max="2027-12-31"
                    value={form.targetDate}
                    onChange={(e) => setForm({ ...form, targetDate: e.target.value })}
                    className="cmd-input font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase text-[var(--text-secondary)] mb-1.5">
                  Accent Color
                </label>
                <div className="flex gap-2">
                  {BOOK_COLORS.map((c) => (
                    <button
                      type="button"
                      key={c}
                      onClick={() => setForm({ ...form, color: c })}
                      className={`h-7 w-7 rounded-full border-2 ${
                        form.color === c ? 'border-white scale-110' : 'border-transparent'
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase text-[var(--text-secondary)] mb-1">
                  Notes
                </label>
                <textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Why this book matters in 2027..."
                  className="cmd-input"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary text-xs">
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="btn-tactical text-xs">
                  {saving ? 'Saving...' : editingId ? 'Save Timeline' : 'Add Book'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Daily Reading Schedule Modal */}
      {scheduleBook && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="cmd-card max-w-2xl w-full p-6 max-h-[85vh] flex flex-col panel-enter">
            <div className="flex items-start justify-between pb-4 border-b border-[var(--border-subtle)]">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-widest text-tactical-orange">
                  Auto-Generated Daily Reading Schedule
                </p>
                <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">{scheduleBook.title}</h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  {scheduleBook.totalPages} pages · {scheduleBook.startDate} to {scheduleBook.targetDate} ({scheduleBook.dailyTargetPages} pages/day target)
                </p>
              </div>
              <button onClick={() => setScheduleBook(null)} className="p-1.5 rounded-lg hover:bg-[var(--bg-elevated)]">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 overflow-y-auto flex-1 space-y-1.5 pr-1">
              {buildSchedule(scheduleBook).map((row) => (
                <div
                  key={row.date}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-lg border text-xs font-mono ${
                    row.done
                      ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-panel-alt)] text-[var(--text-secondary)]'
                  }`}
                >
                  <span>Day {row.day} · {row.date}</span>
                  <span>Pages {row.from}–{row.to} ({row.pages}p)</span>
                  <span className="uppercase">{row.done ? '✓ Done' : 'Pending'}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
