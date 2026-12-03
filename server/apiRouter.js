import { synthesizeVietnameseSpeech } from './ttsHandler.js';
import {
  importStoryFromGoogleDocsUrl,
  importStoryFromDocxBase64,
  generateDraftQuestionsFromStory,
} from './docImporter.js';
import {
  loginAccount,
  registerAccount,
  isUsernameAvailable,
  logoutToken,
  getUserByToken,
  getBootstrapData,
  getUserQuestionOptionOrder,
  updateUserState,
  addStoryToDb,
  deleteStoryFromDb,
  addQuoteToDb,
  batchUpsertQuotesInDb,
  updateQuoteInDb,
  deleteQuoteFromDb,
  getUnitActivityMediaFile,
  addUnitActivityToDb,
  updateUnitActivityInDb,
  deleteUnitActivityFromDb,
  addQuestionToDb,
  deleteQuestionFromDb,
  rebuildWeeklySetInDb,
  updateAdminSettings,
  getAdminDashboardData,
  updateRedemptionStatusInDb,
  getNotebookOverview,
  addAiSourceToDb,
  updateAiSourceInDb,
  toggleAiSourceInDb,
  deleteAiSourceFromDb,
  addFlashcardToDb,
  generateFlashcardsForSourceInDb,
  deleteFlashcardFromDb,
  queryNotebookAi,
} from './db.js';
import {
  getCurrentWeekKey,
  getWeeklyQuizWindow,
  POINTS_PER_QUIZ_QUESTION,
  REQUIRED_STORIES_FOR_QUIZ,
  WEEKLY_QUIZ_DURATION_MINUTES,
  WEEKLY_QUIZ_DURATION_MS,
  WEEKLY_QUIZ_SIZE,
  MAX_TAB_SWITCH_WARNINGS,
} from '../src/data/quiz.js';
import { getTodayDateKey } from '../src/data/quotes.js';

function sendJson(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(data));
}

async function readJsonBody(req) {
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf-8');
  if (!raw) return {};
  return JSON.parse(raw);
}

function getBearerToken(req) {
  const auth = req.headers.authorization || '';
  if (auth.startsWith('Bearer ')) {
    return auth.slice(7).trim();
  }
  return '';
}

function isUserInActiveExam(user) {
  if (!user || !user.weeklyQuizSessions) return false;
  const weekKey = getCurrentWeekKey();
  const session = user.weeklyQuizSessions[weekKey];
  if (!session || !session.startedAt || session.submittedAt) return false;
  const deadlineMs = new Date(session.deadlineAt).getTime();
  return Date.now() < deadlineMs;
}

export async function handleApiRequest(req, res) {
  const parsedUrl = new URL(req.url, 'http://localhost');
  const pathname = parsedUrl.pathname;
  const method = (req.method || 'GET').toUpperCase();

  if (method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return true;
  }

  try {
    // 0. Public Unit Activity Uploaded Media
    if (pathname.startsWith('/api/media/unit-activities/') && method === 'GET') {
      const fileName = decodeURIComponent(pathname.slice('/api/media/unit-activities/'.length));
      const file = getUnitActivityMediaFile(fileName);
      if (!file) {
        sendJson(res, 404, { error: 'Không tìm thấy tệp hình ảnh.' });
        return true;
      }
      res.statusCode = 200;
      res.setHeader('Content-Type', file.contentType);
      res.setHeader('Content-Length', String(file.buffer.length));
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.end(file.buffer);
      return true;
    }

    // 1. Vietnamese Neural TTS
    if (pathname === '/api/tts' && method === 'POST') {
      const body = await readJsonBody(req);
      const { buffer, voice, engine } = await synthesizeVietnameseSpeech({
        text: body.text,
        voiceId: body.voiceId,
      });
      res.statusCode = 200;
      res.setHeader('Content-Type', 'audio/mpeg');
      res.setHeader('Content-Length', String(buffer.length));
      res.setHeader('X-TTS-Voice', voice.id);
      res.setHeader('X-TTS-Engine', engine || voice.engine);
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.end(buffer);
      return true;
    }

    // 2. Authentication
    if (pathname === '/api/auth/login' && method === 'POST') {
      const body = await readJsonBody(req);
      const result = loginAccount(body);
      sendJson(res, 200, result);
      return true;
    }

    if (pathname === '/api/auth/check-username' && method === 'GET') {
      const u = parsedUrl.searchParams.get('username') || '';
      sendJson(res, 200, isUsernameAvailable(u));
      return true;
    }

    if (pathname === '/api/auth/register' && method === 'POST') {
      const body = await readJsonBody(req);
      const result = registerAccount(body);
      sendJson(res, 201, result);
      return true;
    }

    if (pathname === '/api/auth/logout' && method === 'POST') {
      logoutToken(getBearerToken(req));
      sendJson(res, 200, { ok: true });
      return true;
    }

    // Authenticated routes below
    const token = getBearerToken(req);
    const currentUser = getUserByToken(token);

    if (pathname === '/api/bootstrap' && method === 'GET') {
      if (!currentUser) {
        sendJson(res, 401, { error: 'Vui lòng đăng nhập để tiếp tục.' });
        return true;
      }
      const weekKey = parsedUrl.searchParams.get('weekKey') || getCurrentWeekKey();
      sendJson(res, 200, getBootstrapData(currentUser, weekKey));
      return true;
    }

    if (pathname === '/api/user/action' && method === 'POST') {
      if (!currentUser) {
        sendJson(res, 401, { error: 'Phiên đăng nhập đã hết hạn.' });
        return true;
      }
      const body = await readJsonBody(req);
      const { type, payload = {} } = body;
      const today = getTodayDateKey();
      const weekKey = payload.weekKey || getCurrentWeekKey();

      const { user, extra } = updateUserState(currentUser.id, (u, db) => {
        // Ensure daily login & learning log structures exist
        if (!Array.isArray(u.loginDates)) u.loginDates = [];
        if (!u.loginDates.includes(today)) u.loginDates.push(today);
        if (!u.dailyLearningLog || typeof u.dailyLearningLog !== 'object') {
          u.dailyLearningLog = {};
        }

        const recordDailyPoints = (deltaPts, activityLabel) => {
          if (!deltaPts) return;
          const entry = u.dailyLearningLog[today] || { pointsEarned: 0, activities: [] };
          entry.pointsEarned = Math.max(0, (entry.pointsEarned || 0) + deltaPts);
          if (deltaPts > 0 && activityLabel) {
            entry.activities = [...(entry.activities || []), activityLabel].slice(-12);
          } else if (deltaPts < 0 && activityLabel) {
            const idx = (entry.activities || []).lastIndexOf(activityLabel);
            if (idx >= 0) entry.activities.splice(idx, 1);
          }
          if (entry.pointsEarned === 0) {
            delete u.dailyLearningLog[today];
          } else {
            u.dailyLearningLog[today] = entry;
          }
        };

        const gradeAndFinalizeWeeklyQuiz = (session, { forcedByViolation = false, timedOut = false } = {}) => {
          if (!session || session.submittedAt) return { correctCount: 0, earnedScore: 0 };
          const startedMs = new Date(session.startedAt).getTime();
          const nowMs = Date.now();
          const elapsedMs = timedOut
            ? WEEKLY_QUIZ_DURATION_MS
            : Math.max(0, Math.min(WEEKLY_QUIZ_DURATION_MS, nowMs - startedMs));

          session.submittedAt = timedOut ? session.deadlineAt : new Date(nowMs).toISOString();
          session.durationMs = elapsedMs;
          if (forcedByViolation) session.autoSubmittedByViolation = true;

          // Officially grade all saved answers upon submission!
          if (!u.weeklyQuiz) u.weeklyQuiz = {};
          const weekAnswers = u.weeklyQuiz[weekKey] || {};
          const qMap = new Map(db.questionBank.map((q) => [q.id, q]));
          let correctCount = 0;

          for (const [qId, ans] of Object.entries(weekAnswers)) {
            const q = qMap.get(qId);
            if (!q) continue;
            const isCorrect = ans.selected === q.correct;
            ans.correct = isCorrect;
            if (isCorrect) correctCount += 1;
          }

          const earnedScore = correctCount * POINTS_PER_QUIZ_QUESTION;
          if (!session.graded && earnedScore > 0) {
            u.points += earnedScore;
            u.totalEarnedPoints += earnedScore;
            recordDailyPoints(
              earnedScore,
              `Hoàn thành Đố vui tuần (${correctCount}/${WEEKLY_QUIZ_SIZE} câu đúng, +${earnedScore}đ)`
            );
          }
          session.graded = true;
          session.correctCount = correctCount;
          session.weeklyScore = earnedScore;
          return { correctCount, earnedScore };
        };

        switch (type) {
          case 'daily-checkin': {
            if (u.checkedInDates.includes(today)) {
              return { alreadyDone: true, delta: 0 };
            }
            u.checkedInDates.push(today);
            u.points += 10;
            u.totalEarnedPoints += 10;
            recordDailyPoints(10, 'Suy ngẫm & Điểm danh lời Bác (+10đ)');
            return { alreadyDone: false, delta: 10 };
          }

          case 'toggle-action': {
            const actionKey = String(payload.actionKey || '');
            const actionText = String(payload.actionText || '').trim();
            const list = u.completedActionsByDate[today] || [];
            const exists = list.includes(actionKey);
            u.completedActionsByDate[today] = exists
              ? list.filter((k) => k !== actionKey)
              : [...list, actionKey];
            const delta = exists ? -5 : 5;
            u.points = Math.max(0, u.points + delta);
            u.totalEarnedPoints = Math.max(0, u.totalEarnedPoints + delta);
            const label = actionText
              ? `Noi gương Bác: ${actionText} (+5đ)`
              : 'Thực hiện hành động noi gương Bác (+5đ)';
            recordDailyPoints(delta, label);
            return { delta };
          }

          case 'toggle-favorite-quote': {
            const quoteId = String(payload.quoteId || '');
            const exists = u.favoriteQuoteIds.includes(quoteId);
            u.favoriteQuoteIds = exists
              ? u.favoriteQuoteIds.filter((id) => id !== quoteId)
              : [...u.favoriteQuoteIds, quoteId];
            return { favorited: !exists };
          }

          case 'mark-story-listened': {
            if (isUserInActiveExam(u)) {
              throw new Error('Không thể truy cập kho chuyện kể trong lúc đang làm bài thi.');
            }
            const storyId = String(payload.storyId || '');
            if (!storyId || u.listenedStoryIds.includes(storyId)) {
              return { alreadyListened: true, delta: 0 };
            }
            u.listenedStoryIds.push(storyId);
            u.points += 10;
            u.totalEarnedPoints += 10;
            const storyObj = db.stories.find((s) => s.id === storyId);
            recordDailyPoints(
              10,
              `Nghe xong chuyện "${storyObj?.title || 'Bác Hồ'}" (+10đ)`
            );
            return { alreadyListened: false, delta: 10 };
          }

          case 'start-weekly-quiz': {
            const reqStories = db.settings?.requiredStoriesForQuiz || REQUIRED_STORIES_FOR_QUIZ;
            const listenedCount = (u.listenedStoryIds || []).length;
            if (listenedCount < reqStories) {
              throw new Error(
                `Đồng chí cần nghe xong ít nhất ${reqStories} câu chuyện về Bác Hồ trước khi vào thi (hiện đã hoàn thành ${listenedCount}/${reqStories}).`
              );
            }

            const win = getWeeklyQuizWindow(new Date());
            const isAllowedWindow = win.isOpenBySchedule || Boolean(db.settings?.forceOpenWeeklyQuiz);
            if (!isAllowedWindow) {
              throw new Error(
                `Cổng thi Đố vui tuần chỉ mở từ ${win.startLabel} đến ${win.endLabel}.`
              );
            }

            if (!u.weeklyQuizSessions) u.weeklyQuizSessions = {};
            const existingSession = u.weeklyQuizSessions[weekKey];
            if (existingSession?.submittedAt) {
              return { session: existingSession, alreadySubmitted: true };
            }
            if (existingSession?.startedAt) {
              // Auto-submit & grade if 20-minute deadline has passed
              const nowMs = Date.now();
              const deadlineMs = new Date(existingSession.deadlineAt).getTime();
              if (nowMs >= deadlineMs) {
                gradeAndFinalizeWeeklyQuiz(existingSession, { timedOut: true });
                return { session: existingSession, timedOut: true };
              }
              return { session: existingSession, resumed: true };
            }

            const startedAtMs = Date.now();
            const newSession = {
              startedAt: new Date(startedAtMs).toISOString(),
              deadlineAt: new Date(startedAtMs + WEEKLY_QUIZ_DURATION_MS).toISOString(),
              submittedAt: null,
              durationMs: null,
              tabSwitchCount: 0,
              autoSubmittedByViolation: false,
              graded: false,
            };
            u.weeklyQuizSessions[weekKey] = newSession;
            return { session: newSession, started: true };
          }

          case 'report-quiz-violation': {
            if (!u.weeklyQuizSessions) u.weeklyQuizSessions = {};
            const session = u.weeklyQuizSessions[weekKey];
            if (!session || !session.startedAt || session.submittedAt) {
              return { session, ignored: true };
            }
            session.tabSwitchCount = (session.tabSwitchCount || 0) + 1;
            let forceSubmitted = false;
            if (session.tabSwitchCount >= MAX_TAB_SWITCH_WARNINGS) {
              gradeAndFinalizeWeeklyQuiz(session, { forcedByViolation: true });
              forceSubmitted = true;
            }
            return {
              session,
              tabSwitchCount: session.tabSwitchCount,
              maxWarnings: MAX_TAB_SWITCH_WARNINGS,
              forceSubmitted,
            };
          }

          case 'finish-weekly-quiz': {
            if (!u.weeklyQuizSessions) u.weeklyQuizSessions = {};
            const session = u.weeklyQuizSessions[weekKey];
            if (!session || !session.startedAt) {
              throw new Error('Chưa bắt đầu phiên thi tuần này.');
            }
            if (session.submittedAt) {
              return { session, alreadySubmitted: true };
            }
            const timedOut = Date.now() >= new Date(session.deadlineAt).getTime();
            const grade = gradeAndFinalizeWeeklyQuiz(session, { timedOut });
            return { session, finished: true, ...grade };
          }

          case 'answer-weekly-quiz': {
            const reqStories = db.settings?.requiredStoriesForQuiz || REQUIRED_STORIES_FOR_QUIZ;
            if ((u.listenedStoryIds || []).length < reqStories) {
              throw new Error(`Cần nghe xong ít nhất ${reqStories} câu chuyện trước khi làm bài thi.`);
            }
            const win = getWeeklyQuizWindow(new Date());
            const isAllowedWindow = win.isOpenBySchedule || Boolean(db.settings?.forceOpenWeeklyQuiz);
            if (!isAllowedWindow) {
              throw new Error(`Cổng thi Đố vui tuần chỉ mở từ ${win.startLabel} đến ${win.endLabel}.`);
            }

            if (!u.weeklyQuizSessions) u.weeklyQuizSessions = {};
            const session = u.weeklyQuizSessions[weekKey];
            if (!session || !session.startedAt) {
              throw new Error(
                `Vui lòng nhấn nút "Vào thi" để bắt đầu tính thời gian làm bài ${WEEKLY_QUIZ_DURATION_MINUTES} phút.`
              );
            }
            if (session.submittedAt) {
              throw new Error('Bài thi tuần này đã nộp, không thể thay đổi đáp án.');
            }
            const deadlineMs = new Date(session.deadlineAt).getTime();
            if (Date.now() > deadlineMs) {
              gradeAndFinalizeWeeklyQuiz(session, { timedOut: true });
              throw new Error(
                `Đã hết thời gian làm bài ${WEEKLY_QUIZ_DURATION_MINUTES} phút! Hệ thống đã tự động nộp bài.`
              );
            }

            const questionId = String(payload.questionId || '');
            const displaySelected = Number(payload.selected);
            if (displaySelected < 0 || displaySelected > 3) {
              throw new Error('Phương án lựa chọn không hợp lệ.');
            }
            const question = db.questionBank.find((q) => q.id === questionId);
            if (!question) throw new Error('Không tìm thấy câu hỏi.');

            // Map user's personalized display option index back to canonical original index
            const optionOrder = getUserQuestionOptionOrder(u.id, weekKey, questionId);
            const originalSelected = optionOrder[displaySelected];

            if (!u.weeklyQuiz) u.weeklyQuiz = {};
            if (!u.weeklyQuiz[weekKey]) u.weeklyQuiz[weekKey] = {};

            // Save/update user's choice WITHOUT revealing correctness & WITHOUT auto-submitting!
            u.weeklyQuiz[weekKey][questionId] = {
              selected: originalSelected,
              displaySelected,
              answeredAt: new Date().toISOString(),
            };

            return { saved: true, displaySelected };
          }

          case 'add-journal': {
            const title = String(payload.title || '').trim();
            const content = String(payload.content || '').trim();
            const category = String(payload.category || 'Tác phong & Kỷ luật').trim();
            if (!title || !content) throw new Error('Vui lòng nhập đầy đủ tiêu đề và nội dung.');

            const canEarnToday = !u.journalRewardDates.includes(today);
            const delta = canEarnToday ? 15 : 0;
            if (canEarnToday) u.journalRewardDates.push(today);

            u.points += delta;
            u.totalEarnedPoints += delta;
            if (delta > 0) {
              recordDailyPoints(delta, `Ghi Nhật ký rèn luyện (+${delta}đ)`);
            }
            u.journalEntries.unshift({
              id: `j-${Date.now().toString(36)}`,
              date: today,
              category,
              title,
              content,
              createdAt: new Date().toISOString(),
            });
            return { delta };
          }

          case 'delete-journal': {
            const entryId = String(payload.entryId || '');
            u.journalEntries = u.journalEntries.filter((e) => e.id !== entryId);
            return { deleted: true };
          }

          case 'redeem-reward': {
            const reward = payload.reward || {};
            const cost = Number(reward.cost) || 0;
            if (u.points < cost) {
              throw new Error(`Chưa đủ điểm! Cần thêm ${cost - u.points} điểm nữa.`);
            }
            const code = `CD-${Date.now().toString(36).toUpperCase().slice(-6)}`;
            u.points -= cost;
            u.redemptionHistory.unshift({
              id: `rd-${Date.now().toString(36)}`,
              rewardId: reward.id,
              rewardName: reward.name,
              cost,
              code,
              status: 'pending',
              deliveredAt: null,
              redeemedAt: new Date().toISOString(),
            });
            return { code };
          }

          case 'update-profile': {
            u.profile = {
              name: String(payload.name || '').trim() || u.profile.name,
              rank: String(payload.rank || '').trim() || u.profile.rank,
              unit: String(payload.unit || '').trim() || u.profile.unit,
            };
            return { updated: true };
          }

          default:
            throw new Error(`Thao tác không được hỗ trợ: ${type}`);
        }
      });

      sendJson(res, 200, { user, extra });
      return true;
    }

    // 2.5 NotebookLM Authenticated Endpoints (Strict RBAC + Exam Lockdown anti-cheat!)
    if (pathname === '/api/notebook/overview' && method === 'GET') {
      if (!currentUser) {
        sendJson(res, 401, { error: 'Vui lòng đăng nhập.' });
        return true;
      }
      if (isUserInActiveExam(currentUser)) {
        sendJson(res, 403, {
          error: 'Trợ Lý AI & Flashcards tạm khóa trong thời gian đồng chí đang làm bài thi Đố Vui Tuần!',
        });
        return true;
      }
      sendJson(res, 200, getNotebookOverview(currentUser.role === 'admin'));
      return true;
    }

    if (pathname === '/api/notebook/ask' && method === 'POST') {
      if (!currentUser) {
        sendJson(res, 401, { error: 'Vui lòng đăng nhập.' });
        return true;
      }
      if (isUserInActiveExam(currentUser)) {
        sendJson(res, 403, {
          error: 'Không thể sử dụng Trợ Lý AI trong khi đang làm bài thi Đố Vui Tuần!',
        });
        return true;
      }
      const body = await readJsonBody(req);
      const isAdmin = currentUser.role === 'admin';
      const reply = await queryNotebookAi({
        question: body.question,
        history: body.history || [],
        enabledSourceIds: isAdmin ? body.enabledSourceIds || null : null,
        apiKey: body.apiKey || '',
        isAdmin,
        currentUser,
        clientOffline: Boolean(body.clientOffline),
      });
      sendJson(res, 200, reply);
      return true;
    }

    // 3. Admin Management Endpoints
    if (pathname.startsWith('/api/admin/')) {
      if (!currentUser || currentUser.role !== 'admin') {
        sendJson(res, 403, { error: 'Chỉ tài khoản Quản lý điều hành mới có quyền truy cập mục này.' });
        return true;
      }

      if (pathname === '/api/admin/dashboard' && method === 'GET') {
        const weekKey = parsedUrl.searchParams.get('weekKey') || getCurrentWeekKey();
        const monthKey = parsedUrl.searchParams.get('monthKey') || undefined;
        sendJson(res, 200, getAdminDashboardData(weekKey, monthKey));
        return true;
      }

      if (pathname === '/api/admin/stories/import-gdocs' && method === 'POST') {
        const body = await readJsonBody(req);
        const parsed = await importStoryFromGoogleDocsUrl(body.url);
        const draftQuestions = generateDraftQuestionsFromStory({
          id: 'draft',
          ...parsed,
        });
        sendJson(res, 200, { story: parsed, draftQuestions });
        return true;
      }

      if (pathname === '/api/admin/stories/import-docx' && method === 'POST') {
        const body = await readJsonBody(req);
        const parsed = await importStoryFromDocxBase64(body.base64, body.fileName);
        const draftQuestions = generateDraftQuestionsFromStory({
          id: 'draft',
          ...parsed,
        });
        sendJson(res, 200, { story: parsed, draftQuestions });
        return true;
      }

      if (pathname === '/api/admin/stories' && method === 'POST') {
        const body = await readJsonBody(req);
        const savedStory = addStoryToDb(body.story || body, currentUser);
        const addedQuestions = [];
        const weekKey = getCurrentWeekKey();

        if (Array.isArray(body.questions) && body.questions.length > 0) {
          for (const q of body.questions) {
            if (q && q.q && Array.isArray(q.options) && q.options.length === 4) {
              const savedQ = addQuestionToDb(
                {
                  ...q,
                  source: 'story-docx',
                  topic: 'story-docx',
                  storyId: savedStory.id,
                  storyTitle: savedStory.title,
                  pinToCurrentWeek: true,
                },
                weekKey
              );
              addedQuestions.push(savedQ);
            }
          }
        }

        sendJson(res, 201, { story: savedStory, addedQuestions });
        return true;
      }

      if (pathname.startsWith('/api/admin/stories/') && method === 'DELETE') {
        const storyId = pathname.split('/').pop();
        deleteStoryFromDb(storyId);
        sendJson(res, 200, { ok: true });
        return true;
      }

      // Admin Daily & Weekly Quotes Management
      if (pathname === '/api/admin/quotes' && method === 'POST') {
        const body = await readJsonBody(req);
        const quote = addQuoteToDb(body, currentUser);
        sendJson(res, 201, { quote });
        return true;
      }

      if (pathname === '/api/admin/quotes/batch' && method === 'POST') {
        const body = await readJsonBody(req);
        const quotes = batchUpsertQuotesInDb(body.quotes || [], currentUser);
        sendJson(res, 201, { quotes });
        return true;
      }

      if (pathname.startsWith('/api/admin/quotes/') && method === 'PUT') {
        const quoteId = decodeURIComponent(pathname.split('/').pop());
        const body = await readJsonBody(req);
        const quote = updateQuoteInDb(quoteId, body, currentUser);
        sendJson(res, 200, { quote });
        return true;
      }

      if (pathname.startsWith('/api/admin/quotes/') && method === 'DELETE') {
        const quoteId = decodeURIComponent(pathname.split('/').pop());
        deleteQuoteFromDb(quoteId);
        sendJson(res, 200, { ok: true });
        return true;
      }

      // Admin Unit Activities Gallery Management (ONLY Admin)
      if (pathname === '/api/admin/unit-activities' && method === 'POST') {
        const body = await readJsonBody(req);
        const activity = addUnitActivityToDb(body, currentUser);
        sendJson(res, 201, { activity });
        return true;
      }

      if (pathname.startsWith('/api/admin/unit-activities/') && method === 'PUT') {
        const activityId = decodeURIComponent(pathname.split('/').pop());
        const body = await readJsonBody(req);
        const activity = updateUnitActivityInDb(activityId, body, currentUser);
        sendJson(res, 200, { activity });
        return true;
      }

      if (pathname.startsWith('/api/admin/unit-activities/') && method === 'DELETE') {
        const activityId = decodeURIComponent(pathname.split('/').pop());
        deleteUnitActivityFromDb(activityId);
        sendJson(res, 200, { ok: true });
        return true;
      }

      if (pathname === '/api/admin/questions' && method === 'POST') {
        const body = await readJsonBody(req);
        const saved = addQuestionToDb(body, getCurrentWeekKey());
        sendJson(res, 201, { question: saved });
        return true;
      }

      if (pathname.startsWith('/api/admin/questions/') && method === 'DELETE') {
        const questionId = pathname.split('/').pop();
        deleteQuestionFromDb(questionId, getCurrentWeekKey());
        sendJson(res, 200, { ok: true });
        return true;
      }

      if (pathname === '/api/admin/weekly/rebuild' && method === 'POST') {
        const body = await readJsonBody(req);
        const weekKey = body.weekKey || getCurrentWeekKey();
        const rebuilt = rebuildWeeklySetInDb(weekKey);
        sendJson(res, 200, { weeklySet: rebuilt });
        return true;
      }

      if (pathname === '/api/admin/settings' && method === 'POST') {
        const body = await readJsonBody(req);
        const settings = updateAdminSettings(body);
        sendJson(res, 200, { settings });
        return true;
      }

      if (pathname === '/api/admin/redemptions' && method === 'PATCH') {
        const body = await readJsonBody(req);
        const item = updateRedemptionStatusInDb(
          body.userId,
          body.redemptionId,
          body.status
        );
        sendJson(res, 200, { redemption: item });
        return true;
      }

      // Admin NotebookLM Sources & Flashcards Management
      if (pathname === '/api/admin/notebook/sources/import-gdocs' && method === 'POST') {
        const body = await readJsonBody(req);
        const parsed = await importStoryFromGoogleDocsUrl(body.url);
        sendJson(res, 200, {
          source: {
            title: parsed.title,
            category: parsed.category || 'Tài liệu Google Docs',
            content: parsed.content,
            sourceType: 'google-docs',
            sourceUrl: parsed.sourceUrl,
          },
        });
        return true;
      }

      if (pathname === '/api/admin/notebook/sources/import-file' && method === 'POST') {
        const body = await readJsonBody(req);
        const fileName = String(body.fileName || 'tai-lieu.docx');
        if (fileName.toLowerCase().endsWith('.docx')) {
          const parsed = await importStoryFromDocxBase64(body.base64, fileName);
          sendJson(res, 200, {
            source: {
              title: parsed.title,
              category: 'Tài liệu .docx',
              content: parsed.content,
              sourceType: 'docx-file',
              sourceFileName: fileName,
            },
          });
          return true;
        }
        // Plain text (.txt / .md)
        const cleanB64 = String(body.base64 || '').includes(',')
          ? String(body.base64).split(',')[1]
          : String(body.base64 || '');
        const text = Buffer.from(cleanB64, 'base64').toString('utf-8').trim();
        const title = fileName.replace(/\.(txt|md)$/i, '').replace(/[-_]+/g, ' ').trim();
        sendJson(res, 200, {
          source: {
            title: title || 'Tài liệu nguồn mới',
            category: 'Tài liệu văn bản',
            content: text,
            sourceType: 'text-file',
            sourceFileName: fileName,
          },
        });
        return true;
      }

      if (pathname === '/api/admin/notebook/sources' && method === 'POST') {
        const body = await readJsonBody(req);
        const result = addAiSourceToDb(
          body.source || body,
          currentUser,
          body.autoGenerateFlashcards !== false
        );
        sendJson(res, 201, result);
        return true;
      }

      if (pathname.startsWith('/api/admin/notebook/sources/') && method === 'PUT') {
        const sourceId = decodeURIComponent(pathname.split('/').pop());
        const body = await readJsonBody(req);
        const updated = updateAiSourceInDb(sourceId, body);
        sendJson(res, 200, { source: updated });
        return true;
      }

      if (pathname.startsWith('/api/admin/notebook/sources/') && method === 'PATCH') {
        const sourceId = decodeURIComponent(pathname.split('/').pop());
        const body = await readJsonBody(req);
        const updated = toggleAiSourceInDb(sourceId, body.enabled);
        sendJson(res, 200, { source: updated });
        return true;
      }

      if (pathname.startsWith('/api/admin/notebook/sources/') && method === 'DELETE') {
        const sourceId = decodeURIComponent(pathname.split('/').pop());
        deleteAiSourceFromDb(sourceId);
        sendJson(res, 200, { ok: true });
        return true;
      }

      if (pathname === '/api/admin/notebook/flashcards' && method === 'POST') {
        const body = await readJsonBody(req);
        const card = addFlashcardToDb(body);
        sendJson(res, 201, { card });
        return true;
      }

      if (pathname === '/api/admin/notebook/flashcards/generate' && method === 'POST') {
        const body = await readJsonBody(req);
        const cards = generateFlashcardsForSourceInDb(body.sourceId, body.maxCards || 4);
        sendJson(res, 201, { cards });
        return true;
      }

      if (pathname.startsWith('/api/admin/notebook/flashcards/') && method === 'DELETE') {
        const cardId = pathname.split('/').pop();
        deleteFlashcardFromDb(cardId);
        sendJson(res, 200, { ok: true });
        return true;
      }
    }

    sendJson(res, 404, { error: 'API endpoint not found' });
    return true;
  } catch (err) {
    sendJson(res, 400, { error: err?.message || 'Đã xảy ra lỗi xử lý yêu cầu.' });
    return true;
  }
}
