import {
  localLogin,
  localCheckUsername,
  localRegister,
  localLogout,
  localBootstrap,
  localUserAction,
  localGetAdminDashboard,
  localImportGoogleDoc,
  localImportDocxFile,
  localSaveStoryWithQuestions,
  localDeleteStory,
  localAddQuote,
  localBatchSaveQuotes,
  localUpdateQuote,
  localDeleteQuote,
  localAddUnitActivity,
  localUpdateUnitActivity,
  localDeleteUnitActivity,
  localAddQuestion,
  localDeleteQuestion,
  localRebuildWeeklyQuiz,
  localUpdateAdminSettings,
  localUpdateRedemptionStatus,
  localGetNotebookOverview,
  localAskNotebookAi,
  localImportNotebookGoogleDoc,
  localImportNotebookFile,
  localSaveNotebookSource,
  localUpdateNotebookSource,
  localToggleNotebookSource,
  localDeleteNotebookSource,
  localAddFlashcard,
  localGenerateFlashcardsForSource,
  localDeleteFlashcard,
} from './localEngine';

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

// Toàn bộ hệ thống hoạt động độc lập 100% trên trình duyệt (localStorage + IndexedDB)
// Không phụ thuộc API server bên ngoài — chạy ổn định cả trên Vercel lẫn chế độ Offline!
export const api = {
  login: (credentials) => localLogin(credentials),

  checkUsername: (username) => localCheckUsername(username),

  register: (payload) => localRegister(payload),

  logout: () => localLogout(getSavedToken()),

  bootstrap: (weekKey) => localBootstrap(getSavedToken(), weekKey),

  userAction: (type, payload = {}) => localUserAction(getSavedToken(), type, payload),

  // Admin APIs (phân quyền chặt chỉ role === 'admin')
  getAdminDashboard: (weekKey, monthKey) =>
    localGetAdminDashboard(getSavedToken(), weekKey, monthKey),

  importGoogleDoc: (url) => localImportGoogleDoc(getSavedToken(), url),

  importDocxFile: (base64, fileName) => localImportDocxFile(getSavedToken(), base64, fileName),

  saveStoryWithQuestions: (story, questions = []) =>
    localSaveStoryWithQuestions(getSavedToken(), story, questions),

  deleteStory: (storyId) => localDeleteStory(getSavedToken(), storyId),

  addQuote: (quote) => localAddQuote(getSavedToken(), quote),

  batchSaveQuotes: (quotes) => localBatchSaveQuotes(getSavedToken(), quotes),

  updateQuote: (quoteId, updates) => localUpdateQuote(getSavedToken(), quoteId, updates),

  deleteQuote: (quoteId) => localDeleteQuote(getSavedToken(), quoteId),

  addUnitActivity: (payload) => localAddUnitActivity(getSavedToken(), payload),

  updateUnitActivity: (activityId, updates) =>
    localUpdateUnitActivity(getSavedToken(), activityId, updates),

  deleteUnitActivity: (activityId) => localDeleteUnitActivity(getSavedToken(), activityId),

  addQuestion: (question) => localAddQuestion(getSavedToken(), question),

  deleteQuestion: (questionId) => localDeleteQuestion(getSavedToken(), questionId),

  rebuildWeeklyQuiz: (weekKey) => localRebuildWeeklyQuiz(getSavedToken(), weekKey),

  updateAdminSettings: (settings) => localUpdateAdminSettings(getSavedToken(), settings),

  updateRedemptionStatus: (userId, redemptionId, status) =>
    localUpdateRedemptionStatus(getSavedToken(), userId, redemptionId, status),

  // NotebookLM AI Sources & Flashcards APIs
  getNotebookOverview: () => localGetNotebookOverview(getSavedToken()),

  askNotebookAi: ({ question, history, enabledSourceIds, apiKey, clientOffline = false }) =>
    localAskNotebookAi(getSavedToken(), {
      question,
      history,
      enabledSourceIds,
      apiKey,
      clientOffline,
    }),

  importNotebookGoogleDoc: (url) => localImportNotebookGoogleDoc(getSavedToken(), url),

  importNotebookFile: (base64, fileName) =>
    localImportNotebookFile(getSavedToken(), base64, fileName),

  saveNotebookSource: (source, autoGenerateFlashcards = true) =>
    localSaveNotebookSource(getSavedToken(), source, autoGenerateFlashcards),

  updateNotebookSource: (sourceId, updates) =>
    localUpdateNotebookSource(getSavedToken(), sourceId, updates),

  toggleNotebookSource: (sourceId, enabled) =>
    localToggleNotebookSource(getSavedToken(), sourceId, enabled),

  deleteNotebookSource: (sourceId) => localDeleteNotebookSource(getSavedToken(), sourceId),

  addFlashcard: (card) => localAddFlashcard(getSavedToken(), card),

  generateFlashcardsForSource: (sourceId, maxCards = 4) =>
    localGenerateFlashcardsForSource(getSavedToken(), sourceId, maxCards),

  deleteFlashcard: (cardId) => localDeleteFlashcard(getSavedToken(), cardId),
};
