const BASE = import.meta.env.VITE_API_URL || '/api';

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : await res.text();

  if (!res.ok) {
    const err = new Error((data && data.error) || `Request failed (${res.status})`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export const api = {
  getHealth: () => request('/health'),
  getDashboard: () => request('/dashboard'),
  getAnalytics: () => request('/analytics'),
  getEntries: () => request('/entries'),
  getEntry: (date) => request(`/entries/${date}`),
  saveDraft: (date, payload) =>
    request(`/entries/${date}/draft`, { method: 'PUT', body: JSON.stringify(payload) }),
  submitEntry: (date, payload) =>
    request(`/entries/${date}/submit`, { method: 'POST', body: JSON.stringify(payload) }),
  getBooks: () => request('/books'),
  createBook: (payload) =>
    request('/books', { method: 'POST', body: JSON.stringify(payload) }),
  updateBook: (id, payload) =>
    request(`/books/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteBook: (id) => request(`/books/${id}`, { method: 'DELETE' }),
  getSettings: () => request('/settings'),
  updateSettings: (payload) =>
    request('/settings', { method: 'PUT', body: JSON.stringify(payload) }),
  restoreBackup: (payload) =>
    request('/restore', { method: 'POST', body: JSON.stringify(payload) }),
  resetChallenge: (confirm) =>
    request('/reset', { method: 'POST', body: JSON.stringify({ confirm }) }),
  exportJsonUrl: `${BASE}/export/json`,
  exportCsvUrl: `${BASE}/export/csv`,
};
