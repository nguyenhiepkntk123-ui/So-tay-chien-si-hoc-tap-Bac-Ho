const TOKEN_STORAGE_KEY = 'so_tay_auth_token';

export function getSavedToken() {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function saveToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage error
  }
}

async function requestJson(url, { method = 'GET', body, token } = {}) {
  const authToken = token ?? getSavedToken();
  const headers = {};
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  const res = await fetch(url, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Lỗi máy chủ (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  login: (credentials) =>
    requestJson('/api/auth/login', { method: 'POST', body: credentials }),

  checkUsername: (username) =>
    requestJson(`/api/auth/check-username?username=${encodeURIComponent(username)}`),

  register: (payload) =>
    requestJson('/api/auth/register', { method: 'POST', body: payload }),

  logout: () => requestJson('/api/auth/logout', { method: 'POST' }),

  bootstrap: (weekKey) =>
    requestJson(
      weekKey ? `/api/bootstrap?weekKey=${encodeURIComponent(weekKey)}` : '/api/bootstrap'
    ),

  userAction: (type, payload = {}) =>
    requestJson('/api/user/action', { method: 'POST', body: { type, payload } }),

  // Admin APIs
  getAdminDashboard: (weekKey, monthKey) => {
    const params = new URLSearchParams();
    if (weekKey) params.set('weekKey', weekKey);
    if (monthKey) params.set('monthKey', monthKey);
    const qs = params.toString();
    return requestJson(qs ? `/api/admin/dashboard?${qs}` : '/api/admin/dashboard');
  },

  importGoogleDoc: (url) =>
    requestJson('/api/admin/stories/import-gdocs', { method: 'POST', body: { url } }),

  importDocxFile: (base64, fileName) =>
    requestJson('/api/admin/stories/import-docx', {
      method: 'POST',
      body: { base64, fileName },
    }),

  saveStoryWithQuestions: (story, questions = []) =>
    requestJson('/api/admin/stories', { method: 'POST', body: { story, questions } }),

  deleteStory: (storyId) =>
    requestJson(`/api/admin/stories/${encodeURIComponent(storyId)}`, { method: 'DELETE' }),

  addQuote: (quote) =>
    requestJson('/api/admin/quotes', { method: 'POST', body: quote }),

  batchSaveQuotes: (quotes) =>
    requestJson('/api/admin/quotes/batch', { method: 'POST', body: { quotes } }),

  updateQuote: (quoteId, updates) =>
    requestJson(`/api/admin/quotes/${encodeURIComponent(quoteId)}`, {
      method: 'PUT',
      body: updates,
    }),

  deleteQuote: (quoteId) =>
    requestJson(`/api/admin/quotes/${encodeURIComponent(quoteId)}`, { method: 'DELETE' }),

  addUnitActivity: (payload) =>
    requestJson('/api/admin/unit-activities', { method: 'POST', body: payload }),

  updateUnitActivity: (activityId, updates) =>
    requestJson(`/api/admin/unit-activities/${encodeURIComponent(activityId)}`, {
      method: 'PUT',
      body: updates,
    }),

  deleteUnitActivity: (activityId) =>
    requestJson(`/api/admin/unit-activities/${encodeURIComponent(activityId)}`, {
      method: 'DELETE',
    }),

  addQuestion: (question) =>
    requestJson('/api/admin/questions', { method: 'POST', body: question }),

  deleteQuestion: (questionId) =>
    requestJson(`/api/admin/questions/${encodeURIComponent(questionId)}`, {
      method: 'DELETE',
    }),

  rebuildWeeklyQuiz: (weekKey) =>
    requestJson('/api/admin/weekly/rebuild', { method: 'POST', body: { weekKey } }),

  updateAdminSettings: (settings) =>
    requestJson('/api/admin/settings', { method: 'POST', body: settings }),

  updateRedemptionStatus: (userId, redemptionId, status) =>
    requestJson('/api/admin/redemptions', {
      method: 'PATCH',
      body: { userId, redemptionId, status },
    }),

  // NotebookLM AI Sources & Flashcards APIs
  getNotebookOverview: () => requestJson('/api/notebook/overview'),

  askNotebookAi: ({ question, history, enabledSourceIds, apiKey, clientOffline = false }) =>
    requestJson('/api/notebook/ask', {
      method: 'POST',
      body: { question, history, enabledSourceIds, apiKey, clientOffline },
    }),

  importNotebookGoogleDoc: (url) =>
    requestJson('/api/admin/notebook/sources/import-gdocs', {
      method: 'POST',
      body: { url },
    }),

  importNotebookFile: (base64, fileName) =>
    requestJson('/api/admin/notebook/sources/import-file', {
      method: 'POST',
      body: { base64, fileName },
    }),

  saveNotebookSource: (source, autoGenerateFlashcards = true) =>
    requestJson('/api/admin/notebook/sources', {
      method: 'POST',
      body: { source, autoGenerateFlashcards },
    }),

  updateNotebookSource: (sourceId, updates) =>
    requestJson(`/api/admin/notebook/sources/${encodeURIComponent(sourceId)}`, {
      method: 'PUT',
      body: updates,
    }),

  toggleNotebookSource: (sourceId, enabled) =>
    requestJson(`/api/admin/notebook/sources/${encodeURIComponent(sourceId)}`, {
      method: 'PATCH',
      body: { enabled },
    }),

  deleteNotebookSource: (sourceId) =>
    requestJson(`/api/admin/notebook/sources/${encodeURIComponent(sourceId)}`, {
      method: 'DELETE',
    }),

  addFlashcard: (card) =>
    requestJson('/api/admin/notebook/flashcards', { method: 'POST', body: card }),

  generateFlashcardsForSource: (sourceId, maxCards = 4) =>
    requestJson('/api/admin/notebook/flashcards/generate', {
      method: 'POST',
      body: { sourceId, maxCards },
    }),

  deleteFlashcard: (cardId) =>
    requestJson(`/api/admin/notebook/flashcards/${encodeURIComponent(cardId)}`, {
      method: 'DELETE',
    }),
};
