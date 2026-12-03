import { useState, useEffect, useCallback } from 'react';
import { dailyQuotes as fallbackQuotes, getTodayDateKey } from '../data/quotes';
import { DEFAULT_UNIT_ACTIVITY_PHOTOS as fallbackUnitActivities } from '../data/unitActivities';
import { getCurrentWeekKey } from '../data/quiz';
import { stories as fallbackStories } from '../data/stories';
import { api, getSavedToken, saveToken } from '../services/api';

const GEMINI_KEY_STORAGE = 'so_tay_gemini_api_key';
const OFFLINE_BOOTSTRAP_STORAGE = 'so_tay_offline_bootstrap_v1';

function saveOfflineBootstrap(data) {
  try {
    localStorage.setItem(OFFLINE_BOOTSTRAP_STORAGE, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

function loadOfflineBootstrap() {
  try {
    const raw = localStorage.getItem(OFFLINE_BOOTSTRAP_STORAGE);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function clearOfflineBootstrap() {
  try {
    localStorage.removeItem(OFFLINE_BOOTSTRAP_STORAGE);
  } catch {
    // Ignore storage error
  }
}

export function calculateStreak(checkedInDates) {
  if (!checkedInDates || checkedInDates.length === 0) return 0;
  const set = new Set(checkedInDates);
  const today = new Date();
  let streak = 0;

  const cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const formatDate = (d) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;

  if (!set.has(formatDate(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }

  while (set.has(formatDate(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return streak;
}

export function useAppState() {
  const [authStatus, setAuthStatus] = useState('checking'); // 'checking' | 'unauthenticated' | 'authenticated'
  const [user, setUser] = useState(null);
  const [settings, setSettings] = useState({ showLeaderboardToUsers: false });
  const [stories, setStories] = useState(fallbackStories);
  const [quotes, setQuotes] = useState(fallbackQuotes);
  const [unitActivities, setUnitActivities] = useState(fallbackUnitActivities);
  const [weeklyQuiz, setWeeklyQuiz] = useState({
    weekKey: getCurrentWeekKey(),
    totalQuestions: 20,
    pointsPerQuestion: 5,
    questions: [],
  });
  const [geminiApiKey, setGeminiApiKey] = useState(() => {
    try {
      return localStorage.getItem(GEMINI_KEY_STORAGE) || import.meta.env.VITE_GEMINI_API_KEY || '';
    } catch {
      return import.meta.env.VITE_GEMINI_API_KEY || '';
    }
  });
  const [toasts, setToasts] = useState([]);

  const showToast = useCallback((message, type = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-2), { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const applyBootstrapData = useCallback((data) => {
    setUser(data.user);
    setSettings(data.settings || { showLeaderboardToUsers: false });
    setStories(data.stories || fallbackStories);
    setQuotes(
      Array.isArray(data.quotes) && data.quotes.length > 0 ? data.quotes : fallbackQuotes
    );
    setUnitActivities(
      Array.isArray(data.unitActivities) && data.unitActivities.length > 0
        ? data.unitActivities
        : fallbackUnitActivities
    );
    if (data.weeklyQuiz) setWeeklyQuiz(data.weeklyQuiz);
    setAuthStatus('authenticated');
  }, []);

  const refreshBootstrap = useCallback(async () => {
    const token = getSavedToken();
    if (!token) {
      setUser(null);
      setAuthStatus('unauthenticated');
      return;
    }
    try {
      const data = await api.bootstrap();
      applyBootstrapData(data);
      saveOfflineBootstrap(data);
    } catch (err) {
      // Nếu mất mạng (Offline) và đã có dữ liệu bộ nhớ đệm, tiếp tục chạy ở chế độ ngoại tuyến!
      if (err?.status !== 401) {
        const cached = loadOfflineBootstrap();
        if (cached?.user) {
          applyBootstrapData(cached);
          return;
        }
      }
      saveToken('');
      clearOfflineBootstrap();
      setUser(null);
      setAuthStatus('unauthenticated');
    }
  }, [applyBootstrapData]);

  useEffect(() => {
    refreshBootstrap();
  }, [refreshBootstrap]);

  const login = useCallback(
    async ({ username, password }) => {
      const res = await api.login({ username, password });
      saveToken(res.token);
      await refreshBootstrap();
      showToast(`Chào mừng ${res.user.profile.rank} ${res.user.profile.name}!`, 'success');
      return res.user;
    },
    [refreshBootstrap, showToast]
  );

  const register = useCallback(
    async (payload) => {
      const res = await api.register(payload);
      saveToken(res.token);
      await refreshBootstrap();
      showToast(
        `Đăng ký thành công! Chào mừng ${res.user.profile.rank} ${res.user.profile.name} tham gia Sổ Tay Chiến Sĩ.`,
        'success'
      );
      return res.user;
    },
    [refreshBootstrap, showToast]
  );

  const logout = useCallback(async () => {
    try {
      await api.logout();
    } catch {
      // Ignore network error on logout
    }
    saveToken('');
    clearOfflineBootstrap();
    setUser(null);
    setAuthStatus('unauthenticated');
    showToast('Đã đăng xuất khỏi tài khoản.', 'info');
  }, [showToast]);

  const runAction = useCallback(
    async (type, payload) => {
      const res = await api.userAction(type, payload);
      setUser(res.user);
      return res;
    },
    []
  );

  const todayKey = getTodayDateKey();
  const isCheckedInToday = Boolean(user?.checkedInDates?.includes(todayKey));
  const studiedDates = (() => {
    const loginSet = new Set(user?.loginDates || []);
    const log = user?.dailyLearningLog || {};
    return Object.keys(log).filter(
      (d) => loginSet.has(d) && (log[d]?.pointsEarned || 0) > 0
    );
  })();
  const streak = calculateStreak(studiedDates);
  const isAdmin = user?.role === 'admin';

  const claimDailyCheckIn = useCallback(async () => {
    try {
      const { extra } = await runAction('daily-checkin');
      if (extra.alreadyDone) {
        showToast('Đồng chí đã hoàn thành điểm danh suy ngẫm lời Bác hôm nay!', 'info');
      } else {
        showToast('Hoàn thành suy ngẫm lời Bác hôm nay! Cộng +10 điểm rèn luyện.', 'success');
      }
    } catch (err) {
      showToast(err?.message || 'Lỗi điểm danh.', 'error');
    }
  }, [runAction, showToast]);

  const toggleDailyAction = useCallback(
    async (actionKey, actionText = '') => {
      try {
        await runAction('toggle-action', { actionKey, actionText });
      } catch (err) {
        showToast(err?.message || 'Không thể cập nhật mục hành động.', 'error');
      }
    },
    [runAction, showToast]
  );

  const toggleFavoriteQuote = useCallback(
    async (quoteId) => {
      try {
        await runAction('toggle-favorite-quote', { quoteId });
      } catch (err) {
        showToast(err?.message || 'Không thể cập nhật yêu thích.', 'error');
      }
    },
    [runAction, showToast]
  );

  const markStoryListened = useCallback(
    async (storyId, storyTitle) => {
      if (user?.listenedStoryIds?.includes(storyId)) return;
      try {
        const { extra } = await runAction('mark-story-listened', { storyId });
        if (!extra.alreadyListened) {
          showToast(`Đã nghe xong câu chuyện "${storyTitle}" (+10 điểm)!`, 'success');
        }
      } catch {
        // Silent
      }
    },
    [user?.listenedStoryIds, runAction, showToast]
  );

  const startWeeklyQuiz = useCallback(async () => {
    try {
      const { extra } = await runAction('start-weekly-quiz', {
        weekKey: weeklyQuiz.weekKey,
      });
      if (extra.started) {
        showToast(
          'Đã vào Phòng Thi (20 phút)! Các mục khác và Trợ Lý AI đã tạm khóa cho tới khi nộp bài.',
          'success'
        );
      } else if (extra.timedOut) {
        showToast('Phiên thi 20 phút trước đó đã hết giờ và được tự động nộp bài.', 'info');
      }
      return extra;
    } catch (err) {
      showToast(err?.message || 'Chưa đủ điều kiện để vào thi.', 'error');
      return null;
    }
  }, [runAction, weeklyQuiz.weekKey, showToast]);

  const reportQuizViolation = useCallback(async () => {
    try {
      const { extra } = await runAction('report-quiz-violation', {
        weekKey: weeklyQuiz.weekKey,
      });
      if (extra.forceSubmitted) {
        await refreshBootstrap();
        showToast(
          `Vi phạm rời màn hình thi ${extra.tabSwitchCount}/${extra.maxWarnings} lần — Hệ thống đã tự động thu bài và chấm điểm!`,
          'error'
        );
      }
      return extra;
    } catch {
      return null;
    }
  }, [runAction, weeklyQuiz.weekKey, refreshBootstrap, showToast]);

  const finishWeeklyQuiz = useCallback(
    async (silent = false) => {
      try {
        const { extra } = await runAction('finish-weekly-quiz', {
          weekKey: weeklyQuiz.weekKey,
        });
        // Refresh bootstrap so server reveals official answers & explanations after submission
        await refreshBootstrap();
        if (!silent && extra.finished) {
          showToast(
            `Đã nộp bài thành công! Kết quả: ${extra.correctCount}/${weeklyQuiz.totalQuestions} câu đúng (${extra.earnedScore} điểm).`,
            'success'
          );
        }
        return extra;
      } catch (err) {
        if (!silent) showToast(err?.message || 'Không thể nộp bài thi.', 'error');
        return null;
      }
    },
    [runAction, weeklyQuiz.weekKey, weeklyQuiz.totalQuestions, refreshBootstrap, showToast]
  );

  const recordWeeklyQuizAnswer = useCallback(
    async (questionId, selected) => {
      try {
        const { extra } = await runAction('answer-weekly-quiz', {
          weekKey: weeklyQuiz.weekKey,
          questionId,
          selected,
        });
        return extra;
      } catch (err) {
        showToast(err?.message || 'Không lưu được đáp án.', 'error');
        await refreshBootstrap();
        return null;
      }
    },
    [runAction, weeklyQuiz.weekKey, showToast, refreshBootstrap]
  );

  const addJournalEntry = useCallback(
    async (entry) => {
      try {
        const { extra } = await runAction('add-journal', entry);
        showToast(
          extra.delta > 0
            ? `Đã lưu Nhật ký rèn luyện! Cộng +${extra.delta} điểm trong ngày.`
            : 'Đã lưu thêm ghi chép vào Nhật ký rèn luyện.',
          'success'
        );
      } catch (err) {
        showToast(err?.message || 'Lỗi lưu nhật ký.', 'error');
      }
    },
    [runAction, showToast]
  );

  const deleteJournalEntry = useCallback(
    async (entryId) => {
      try {
        await runAction('delete-journal', { entryId });
        showToast('Đã xóa ghi chép khỏi nhật ký.', 'info');
      } catch (err) {
        showToast(err?.message || 'Lỗi xóa nhật ký.', 'error');
      }
    },
    [runAction, showToast]
  );

  const redeemReward = useCallback(
    async (reward) => {
      try {
        const { extra } = await runAction('redeem-reward', { reward });
        showToast(
          `Đổi quà thành công! Mã xác nhận: ${extra.code}. Báo cáo BCH Chi đoàn để nhận phần thưởng.`,
          'success'
        );
        return true;
      } catch (err) {
        showToast(err?.message || 'Không đủ điểm để đổi phần thưởng.', 'error');
        return false;
      }
    },
    [runAction, showToast]
  );

  const updateProfile = useCallback(
    async (profile) => {
      try {
        await runAction('update-profile', profile);
        showToast('Đã cập nhật thông tin quân nhân!', 'success');
      } catch (err) {
        showToast(err?.message || 'Không thể cập nhật hồ sơ.', 'error');
      }
    },
    [runAction, showToast]
  );

  const updateGeminiApiKey = useCallback(
    (key) => {
      const cleaned = key.trim();
      setGeminiApiKey(cleaned);
      try {
        localStorage.setItem(GEMINI_KEY_STORAGE, cleaned);
      } catch {
        // Ignore
      }
      showToast(
        cleaned
          ? 'Đã lưu Gemini API Key — Trợ Lý AI trực tuyến đã sẵn sàng!'
          : 'Đã xóa API Key — chuyển về kho tri thức ngoại tuyến.',
        'info'
      );
    },
    [showToast]
  );

  const state = user
    ? {
        ...user,
        geminiApiKey,
      }
    : null;

  const activeExamSession = user?.weeklyQuizSessions?.[weeklyQuiz.weekKey] || null;
  const isExamLocked = Boolean(
    activeExamSession?.startedAt &&
      !activeExamSession?.submittedAt &&
      Date.now() < new Date(activeExamSession.deadlineAt).getTime()
  );

  return {
    authStatus,
    isAdmin,
    isExamLocked,
    state,
    settings,
    stories,
    quotes,
    unitActivities,
    weeklyQuiz,
    todayKey,
    isCheckedInToday,
    streak,
    toasts,
    showToast,
    dismissToast,
    login,
    register,
    logout,
    refreshBootstrap,
    claimDailyCheckIn,
    toggleDailyAction,
    toggleFavoriteQuote,
    markStoryListened,
    startWeeklyQuiz,
    reportQuizViolation,
    finishWeeklyQuiz,
    recordWeeklyQuizAnswer,
    addJournalEntry,
    deleteJournalEntry,
    redeemReward,
    updateProfile,
    updateGeminiApiKey,
  };
}
