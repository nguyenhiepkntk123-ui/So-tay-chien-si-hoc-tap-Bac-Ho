import { useState, useEffect, useRef } from 'react';
import {
  HelpCircle,
  CheckCircle2,
  XCircle,
  ArrowLeft,
  ArrowRight,
  ShieldCheck,
  FileText,
  Database,
  Shuffle,
  Clock,
  Lock,
  Headphones,
  Send,
  Eye,
  AlertTriangle,
  CalendarClock,
  PlayCircle,
  Check,
  Sparkles,
  Volume2,
} from 'lucide-react';
import {
  FireworksCanvas,
  playVictoryFireworksSound,
  playHarshFailSound,
  playPassChimeSound,
} from '../ExamCelebration';
import {
  formatWeekLabel,
  getWeeklyQuizWindow,
  formatDurationCentiseconds,
  formatCountdownMMSS,
  REQUIRED_STORIES_FOR_QUIZ,
  WEEKLY_QUIZ_DURATION_MINUTES,
  WEEKLY_QUIZ_DURATION_MS,
  MAX_TAB_SWITCH_WARNINGS,
} from '../../data/quiz';

function formatWaitCountdown(targetDate, nowMs) {
  const diff = Math.max(0, targetDate.getTime() - nowMs);
  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const parts = [];
  if (days > 0) parts.push(`${days} ngày`);
  parts.push(`${String(hours).padStart(2, '0')} giờ`);
  parts.push(`${String(mins).padStart(2, '0')} phút`);
  parts.push(`${String(secs).padStart(2, '0')} giây`);
  return parts.join(' ');
}

export function QuizTab({
  state,
  settings,
  weeklyQuiz,
  onStartQuiz,
  onReportViolation,
  onFinishQuiz,
  onRecordAnswer,
  onGoToStories,
}) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [savingOption, setSavingOption] = useState(false);
  const [starting, setStarting] = useState(false);
  const [submittingExam, setSubmittingExam] = useState(false);
  const [showReview, setShowReview] = useState(true);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [violationWarning, setViolationWarning] = useState(null);
  const [showFireworks, setShowFireworks] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const autoFinishTriggeredRef = useRef(false);
  const lastViolationTsRef = useRef(0);
  const prevSubmittedRef = useRef(false);

  const questions = weeklyQuiz?.questions || [];
  const weekKey = weeklyQuiz?.weekKey || '';
  const pointsPerQ = weeklyQuiz?.pointsPerQuestion || 5;
  const maxScore = questions.length * pointsPerQ;
  const requiredStories = settings?.requiredStoriesForQuiz || REQUIRED_STORIES_FOR_QUIZ;
  const listenedCount = (state.listenedStoryIds || []).length;
  const hasEnoughStories = listenedCount >= requiredStories;

  const userWeekAnswers = state.weeklyQuiz?.[weekKey] || {};
  const session = state.weeklyQuizSessions?.[weekKey] || null;

  const answeredCount = questions.filter((q) => {
    const ans = userWeekAnswers[q.id];
    return ans && (typeof ans.displaySelected === 'number' || typeof ans.selected === 'number');
  }).length;
  const correctCount = questions.filter((q) => userWeekAnswers[q.id]?.correct).length;
  const weeklyScore =
    typeof session?.weeklyScore === 'number' ? session.weeklyScore : correctCount * pointsPerQ;

  const windowInfo = getWeeklyQuizWindow(new Date(nowMs));
  const isForceOpened = Boolean(settings?.forceOpenWeeklyQuiz);
  const isWindowOpen = windowInfo.isOpenBySchedule || isForceOpened;

  const isSubmitted = Boolean(session?.submittedAt);
  const isExamRunning = Boolean(session?.startedAt && !session?.submittedAt);
  const isHighScore = correctCount >= 16 || weeklyScore >= 80;
  const isFailedScore = correctCount < 10;
  const deadlineMs = session?.deadlineAt ? new Date(session.deadlineAt).getTime() : 0;
  const remainingMs = isExamRunning ? Math.max(0, deadlineMs - nowMs) : WEEKLY_QUIZ_DURATION_MS;

  // Trigger fireworks (for high score >= 80) or harsh fail buzzer (for < 10 correct) when results appear!
  useEffect(() => {
    if (!isSubmitted) {
      prevSubmittedRef.current = false;
      setShowFireworks(false);
      return;
    }

    const justFinishedNow = prevSubmittedRef.current === false;
    prevSubmittedRef.current = true;

    const playedKey = `so_tay_result_fx_${state.username}_${weekKey}`;
    const alreadyPlayedOnce = sessionStorage.getItem(playedKey) === '1';

    if (justFinishedNow && !alreadyPlayedOnce) {
      sessionStorage.setItem(playedKey, '1');
      if (isHighScore) {
        setShowFireworks(true);
        playVictoryFireworksSound();
      } else if (isFailedScore) {
        setShowFireworks(false);
        playHarshFailSound();
      } else {
        setShowFireworks(false);
        playPassChimeSound();
      }
    }
  }, [isSubmitted, isHighScore, isFailedScore, state.username, weekKey]);

  useEffect(() => {
    const interval = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Auto-submit ONLY when the 20-minute timer hits 00:00
  useEffect(() => {
    if (isExamRunning && remainingMs <= 0 && !autoFinishTriggeredRef.current) {
      autoFinishTriggeredRef.current = true;
      onFinishQuiz(false);
    }
    if (!isExamRunning) {
      autoFinishTriggeredRef.current = false;
    }
  }, [isExamRunning, remainingMs, onFinishQuiz]);

  // Anti-cheat: detect leaving browser tab or switching window during active exam
  useEffect(() => {
    if (!isExamRunning) return;

    const triggerViolation = async () => {
      const now = Date.now();
      if (now - lastViolationTsRef.current < 1500) return;
      lastViolationTsRef.current = now;
      if (!onReportViolation) return;
      const res = await onReportViolation();
      if (res && !res.ignored && !res.forceSubmitted) {
        setViolationWarning({
          count: res.tabSwitchCount,
          max: res.maxWarnings || MAX_TAB_SWITCH_WARNINGS,
        });
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) triggerViolation();
    };
    const handleWindowBlur = () => {
      triggerViolation();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
    };
  }, [isExamRunning, onReportViolation]);

  const safeIndex = Math.min(currentIndex, Math.max(0, questions.length - 1));
  const question = questions[safeIndex];
  const recordedAnswer = question ? userWeekAnswers[question.id] : null;
  const currentSelectedDisplay =
    typeof recordedAnswer?.displaySelected === 'number'
      ? recordedAnswer.displaySelected
      : typeof recordedAnswer?.selected === 'number'
      ? recordedAnswer.selected
      : null;

  const canEnterExam = hasEnoughStories && isWindowOpen && !isSubmitted;

  const handleStartExam = async () => {
    if (starting) return;
    setStarting(true);
    try {
      await onStartQuiz();
      setCurrentIndex(0);
    } finally {
      setStarting(false);
    }
  };

  // Allow choosing AND freely changing answer while exam is running (no right/wrong reveal!)
  const handleSelectOption = async (optionIdx) => {
    if (!question || savingOption || !isExamRunning) return;
    setSavingOption(true);
    try {
      await onRecordAnswer(question.id, optionIdx);
    } finally {
      setSavingOption(false);
    }
  };

  const handleManualSubmit = async () => {
    if (submittingExam) return;
    setConfirmSubmit(false);
    setSubmittingExam(true);
    try {
      // Clear session flag so newly submitted result ALWAYS plays celebration/fail effect right now
      try {
        sessionStorage.removeItem(`so_tay_result_fx_${state.username}_${weekKey}`);
      } catch {
        // Ignore
      }
      prevSubmittedRef.current = false;
      await onFinishQuiz(false);
      setShowReview(true);
    } finally {
      setSubmittingExam(false);
    }
  };

  const getSourceBadge = (q) => {
    if (q.source === 'story-docx') {
      return {
        label: q.storyTitle ? `Chuyện: ${q.storyTitle}` : 'Từ chuyện Docs/DOCX',
        icon: FileText,
        cls: 'bg-blue-50 text-blue-800 border-blue-200',
      };
    }
    if (q.source === 'admin-bank') {
      return {
        label: 'Ngân hàng Quản lý',
        icon: Database,
        cls: 'bg-amber-50 text-amber-900 border-amber-200',
      };
    }
    return {
      label: 'Đề thi tuần (đã đảo thứ tự)',
      icon: Shuffle,
      cls: 'bg-slate-100 text-slate-700 border-slate-200',
    };
  };

  const weekNumMatch = weekKey.match(/-W(\d+)/);
  const shortWeekTitle = weekNumMatch ? `Tuần ${Number(weekNumMatch[1])}` : formatWeekLabel(weekKey);

  // ==================== VIEW 1: ĐANG LÀM BÀI THI (20 PHÚT, ẨN ĐÁP ÁN, ĐỔI ĐÁP ÁN TỰ DO) ====================
  if (isExamRunning) {
    const isLowTime = remainingMs <= 5 * 60 * 1000;
    const isCriticalTime = remainingMs <= 60 * 1000;

    return (
      <div className="space-y-4 animate-fade-in">
        {/* Thanh đồng hồ đếm ngược 20 phút */}
        <div
          className={`rounded-2xl p-4 border shadow-md flex flex-wrap items-center justify-between gap-3 sticky top-[122px] z-30 ${
            isCriticalTime
              ? 'bg-red-700 text-white border-red-900'
              : isLowTime
              ? 'bg-amber-600 text-white border-amber-700'
              : 'bg-[#1B4D2E] text-white border-emerald-900'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center flex-shrink-0">
              <Clock className={`w-5 h-5 text-flag-yellow ${isCriticalTime ? 'animate-pulse' : ''}`} />
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-wider text-amber-200 font-bold">
                {shortWeekTitle} • Đang làm bài (giới hạn {WEEKLY_QUIZ_DURATION_MINUTES} phút)
              </p>
              <div className="flex items-baseline gap-2">
                <span className="text-xs text-white/85">Thời gian còn lại:</span>
                <span className="text-xl sm:text-2xl font-extrabold font-mono tabular-nums text-flag-yellow">
                  {formatCountdownMMSS(remainingMs)}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right text-xs hidden sm:block">
              <p className="font-bold text-flag-yellow">
                Đã chọn {answeredCount}/{questions.length} câu
              </p>
              <p className="text-[11px] text-white/80">
                Có thể đổi đáp án trước khi nộp
              </p>
            </div>
            <button
              type="button"
              onClick={() => setConfirmSubmit(true)}
              disabled={submittingExam}
              className="px-4 py-2 rounded-xl bg-flag-yellow hover:bg-amber-300 text-flag-dark font-extrabold text-xs shadow transition flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <Send className="w-3.5 h-3.5" /> Nộp bài thi
            </button>
          </div>
        </div>

        {/* Thanh cảnh báo chế độ Phòng Thi Nghiêm Túc */}
        <div className="px-4 py-2.5 rounded-xl bg-red-50 border border-red-200 flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-red-900">
          <span className="flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-flag-red flex-shrink-0" />
            Phòng Thi: Đã đảo riêng câu hỏi & đáp án, khóa các mục khác và ẩn kết quả đúng/sai cho tới khi nộp bài.
          </span>
          <span className="font-bold text-flag-red">
            Cảnh báo rời tab: {session?.tabSwitchCount || 0}/{MAX_TAB_SWITCH_WARNINGS}
          </span>
        </div>

        {/* Gợi ý khi đã chọn đủ 20 câu nhưng vẫn còn thời gian */}
        {answeredCount === questions.length && (
          <div className="px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-300 flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-900">
            <span className="font-semibold">
              ✓ Đồng chí đã chọn đủ <strong>{questions.length}/{questions.length} câu</strong>! Vẫn còn thời gian để rà soát, thay đổi đáp án nếu cần, hoặc bấm <strong>Nộp bài thi</strong> để chấm điểm.
            </span>
            <button
              type="button"
              onClick={() => setConfirmSubmit(true)}
              className="px-3.5 py-1.5 rounded-lg bg-[#1B4D2E] hover:bg-[#143A22] text-white font-bold text-xs cursor-pointer"
            >
              Nộp bài ngay
            </button>
          </div>
        )}

        {/* Khung câu hỏi thi (chống copy, ẩn đúng/sai, cho phép đổi đáp án tự do) */}
        <div
          onCopy={(e) => e.preventDefault()}
          className="ceremonial-card rounded-2xl p-5 border border-amber-200/80 select-none"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-amber-100 mb-4">
            <div>
              <h2 className="font-bold text-flag-dark text-base flex items-center gap-2">
                <HelpCircle className="w-5 h-5 text-flag-red" /> Đố Vui Thi Đua Tuần ({questions.length} câu hỏi)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Mỗi câu trả lời đúng nhận <strong>+{pointsPerQ} điểm</strong> (tối đa {maxScore} điểm/tuần)
              </p>
            </div>
            <span className="text-xs font-bold bg-blue-50 text-blue-800 border border-blue-200 px-3 py-1 rounded-full tabular-nums">
              Câu {safeIndex + 1}/{questions.length}
            </span>
          </div>

          {/* Lưới 20 ô số câu hỏi (chỉ báo Đã chọn / Chưa chọn — không lộ đúng sai) */}
          <div className="grid grid-cols-10 gap-1.5 mb-5">
            {questions.map((q, idx) => {
              const ans = userWeekAnswers[q.id];
              const isPicked =
                ans &&
                (typeof ans.displaySelected === 'number' || typeof ans.selected === 'number');
              const isActive = idx === safeIndex;
              const dotStyle = isPicked
                ? 'bg-blue-600 text-white border-blue-700'
                : 'bg-slate-100 text-slate-600 border-slate-200 hover:border-flag-gold';

              return (
                <button
                  key={q.id}
                  onClick={() => setCurrentIndex(idx)}
                  className={`h-7 rounded-lg text-[11px] font-bold border transition cursor-pointer ${dotStyle} ${
                    isActive ? 'ring-2 ring-flag-red ring-offset-1' : ''
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>

          {question && (
            <div className="bg-amber-50/40 rounded-xl p-4 sm:p-5 border border-amber-200/80">
              {(() => {
                const badge = getSourceBadge(question);
                const BadgeIcon = badge.icon;
                return (
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${badge.cls}`}
                    >
                      <BadgeIcon className="w-3 h-3" /> {badge.label}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-500">
                      Nhấn phương án khác bất kỳ lúc nào để đổi lựa chọn
                    </span>
                  </div>
                );
              })()}

              <h3 className="font-serif font-bold text-slate-900 text-sm sm:text-base mb-4 leading-relaxed">
                Câu {safeIndex + 1}: {question.q}
              </h3>

              <div className="space-y-2.5 mb-5">
                {question.options.map((opt, idx) => {
                  const isSelected = currentSelectedDisplay === idx;

                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSelectOption(idx)}
                      disabled={savingOption}
                      className={`w-full p-3.5 text-left border rounded-xl text-xs sm:text-sm transition flex items-center justify-between gap-3 cursor-pointer ${
                        isSelected
                          ? 'bg-blue-50 border-blue-600 text-blue-950 font-semibold shadow-xs ring-1 ring-blue-500/30'
                          : 'bg-white border-slate-200 text-slate-800 hover:bg-amber-50 hover:border-flag-gold'
                      }`}
                    >
                      <span>
                        <strong className="mr-1.5">{String.fromCharCode(65 + idx)}.</strong>
                        {opt}
                      </span>
                      {isSelected && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-600 text-white text-[10px] font-bold flex-shrink-0">
                          <Check className="w-3 h-3" /> Đã chọn
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Điều hướng Câu trước / Câu tiếp theo */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-amber-200/70">
                <button
                  type="button"
                  onClick={() => setCurrentIndex(Math.max(0, safeIndex - 1))}
                  disabled={safeIndex === 0}
                  className="px-4 py-2 rounded-xl bg-white border border-slate-200 hover:border-flag-gold text-slate-700 font-bold text-xs flex items-center gap-1.5 disabled:opacity-40 cursor-pointer disabled:cursor-default"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Câu trước
                </button>

                <span className="text-[11px] text-slate-500 flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-army-green" />
                  Đáp án chỉ chấm và hiển thị sau khi bấm Nộp bài
                </span>

                {safeIndex < questions.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setCurrentIndex(safeIndex + 1)}
                    className="px-4 py-2 red-gradient text-white font-bold rounded-xl text-xs shadow hover:opacity-95 transition flex items-center gap-1.5 cursor-pointer"
                  >
                    Câu tiếp theo <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmSubmit(true)}
                    className="px-4 py-2 bg-[#1B4D2E] hover:bg-[#143A22] text-white font-bold rounded-xl text-xs shadow transition flex items-center gap-1.5 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" /> Hoàn tất & Nộp bài
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Modal cảnh báo gian lận khi rời tab trình duyệt */}
        {violationWarning && (
          <div className="fixed inset-0 z-[80] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl border-2 border-red-500 max-w-sm w-full p-5 animate-fade-in">
              <div className="flex items-center gap-2 text-red-700 font-extrabold text-base mb-2">
                <AlertTriangle className="w-5 h-5 flex-shrink-0" />
                Cảnh báo vi phạm quy chế thi ({violationWarning.count}/{violationWarning.max})
              </div>
              <p className="text-xs text-slate-700 leading-relaxed mb-4">
                Hệ thống phát hiện đồng chí vừa chuyển tab hoặc rời khỏi màn hình phòng thi. Trong
                thời gian làm bài <strong>{WEEKLY_QUIZ_DURATION_MINUTES} phút</strong>, không được mở
                tab khác hay tra cứu tài liệu. Nếu vi phạm đủ{' '}
                <strong className="text-red-700">{violationWarning.max} lần</strong>, hệ thống sẽ{' '}
                <strong>tự động thu bài ngay lập tức</strong> và ghi nhận về Quản lý điều hành.
              </p>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setViolationWarning(null)}
                  className="px-4 py-2 text-xs font-bold text-white red-gradient rounded-xl shadow cursor-pointer"
                >
                  Tôi đã hiểu, tiếp tục làm bài
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal xác nhận nộp bài chính thức */}
        {confirmSubmit && (
          <div className="fixed inset-0 z-[75] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl border border-amber-200 max-w-sm w-full p-5 animate-fade-in">
              <h3 className="font-bold text-base text-flag-dark mb-1">Xác nhận nộp bài thi</h3>
              <p className="text-xs text-slate-600 leading-relaxed mb-4">
                Đồng chí đã chọn <strong>{answeredCount}/{questions.length} câu</strong> và còn{' '}
                <strong>{formatCountdownMMSS(remainingMs)}</strong>.
                {answeredCount < questions.length && (
                  <span className="block text-red-700 font-semibold mt-1">
                    Lưu ý: Còn {questions.length - answeredCount} câu chưa chọn đáp án!
                  </span>
                )}
                <span className="block mt-1">
                  Sau khi bấm <strong>Nộp bài chính thức</strong>, bài thi sẽ bị khóa không thể thay
                  đổi và hệ thống sẽ chấm điểm, hiển thị ngay các câu đúng/sai cùng đáp án.
                </span>
              </p>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmSubmit(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  Quay lại kiểm tra
                </button>
                <button
                  type="button"
                  onClick={handleManualSubmit}
                  className="px-4 py-2 text-xs font-bold text-white bg-[#1B4D2E] hover:bg-[#143A22] rounded-xl shadow cursor-pointer"
                >
                  Nộp bài chính thức
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ==================== VIEW 2: CỔNG VÀO THI HOẶC THẺ KẾT QUẢ XANH QUÂN ĐỘI SAU KHI NỘP ====================
  return (
    <div className="space-y-4 animate-fade-in">
      {/* Thanh trạng thái trên cùng */}
      <div className="bg-[#FEFCE8] border border-amber-200 rounded-2xl px-4 py-3.5 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className={`w-3 h-3 rounded-full flex-shrink-0 ${
              isWindowOpen ? 'bg-flag-red animate-pulse' : 'bg-slate-400'
            }`}
          />
          <p className="text-xs sm:text-sm text-slate-800 leading-snug">
            {isWindowOpen ? (
              <>
                <strong className="font-bold text-slate-900">{shortWeekTitle} đang mở</strong>{' '}
                {isForceOpened && !windowInfo.isOpenBySchedule
                  ? '(Quản lý mở kiểm thử / thi đột xuất)'
                  : `đến ${windowInfo.endLabel}`}
              </>
            ) : (
              <>
                <strong className="font-bold text-slate-900">{shortWeekTitle} chưa mở</strong> • Mở
                từ <strong>{windowInfo.startLabel}</strong> đến <strong>{windowInfo.endLabel}</strong>
              </>
            )}
          </p>
        </div>

        {!isSubmitted ? (
          <button
            type="button"
            onClick={handleStartExam}
            disabled={!canEnterExam || starting}
            className={`px-5 py-2 rounded-xl text-xs sm:text-sm font-bold shadow transition flex items-center gap-1.5 flex-shrink-0 ${
              canEnterExam
                ? 'bg-[#1B4D2E] hover:bg-[#143A22] text-white cursor-pointer'
                : 'bg-slate-200 text-slate-500 cursor-not-allowed'
            }`}
          >
            {canEnterExam ? (
              <>
                <PlayCircle className="w-4 h-4" /> Vào thi
              </>
            ) : (
              <>
                <Lock className="w-3.5 h-3.5" /> Vào thi
              </>
            )}
          </button>
        ) : (
          <span className="px-4 py-1.5 rounded-xl bg-[#1B4D2E] text-flag-yellow text-xs font-bold">
            Đã nộp bài
          </span>
        )}
      </div>

      {/* THẺ KẾT QUẢ MÀU XANH QUÂN ĐỘI + PHÁO HOA / NHẠC FAIL + CHI TIẾT ĐÁP ÁN */}
      {isSubmitted ? (
        <div className="ceremonial-card rounded-2xl p-5 sm:p-6 border border-amber-200/80 space-y-5 relative">
          <FireworksCanvas
            active={showFireworks && isHighScore}
            onDone={() => setShowFireworks(false)}
          />

          <div
            className={`rounded-2xl px-6 py-8 sm:py-10 text-center text-white shadow-xl border ${
              isFailedScore
                ? 'bg-gradient-to-br from-[#7F1D1D] to-[#450A0A] border-red-700'
                : 'bg-[#1B4D2E] border-emerald-800/70'
            }`}
          >
            <p className="text-xs sm:text-sm font-extrabold uppercase tracking-widest text-flag-yellow mb-2">
              {shortWeekTitle} •{' '}
              {isHighScore
                ? 'HOÀN THÀNH XUẤT SẮC 🎉'
                : isFailedScore
                ? 'CHƯA ĐẠT YÊU CẦU (< 10 CÂU ĐÚNG)'
                : 'ĐÃ HOÀN THÀNH'}
            </p>
            <p className="text-base sm:text-lg font-bold text-white/95 mb-2">
              Điểm của đồng chí
            </p>

            <div className="flex items-baseline justify-center gap-1 my-3">
              <span
                className={`text-5xl sm:text-6xl font-extrabold tabular-nums leading-none ${
                  isFailedScore ? 'text-red-300' : 'text-flag-yellow'
                }`}
              >
                {weeklyScore}
              </span>
              <span className="text-2xl sm:text-3xl font-bold text-white/90">/{maxScore}</span>
            </div>

            <p className="text-sm sm:text-base text-white/95 mt-4">
              Đúng <strong>{correctCount}/{questions.length} câu</strong> • Thời gian làm bài
            </p>
            <p className="text-xl sm:text-2xl font-extrabold font-mono tabular-nums text-white mt-1.5">
              {formatDurationCentiseconds(session?.durationMs || 0)}
            </p>
            <p className="text-xs text-white/80 mt-3">
              Giới hạn thời gian: {WEEKLY_QUIZ_DURATION_MINUTES} phút ({formatWeekLabel(weekKey)})
            </p>

            {isHighScore && (
              <div className="mt-4 flex flex-col items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-flag-yellow/20 border border-flag-yellow/60 text-flag-yellow text-xs font-bold">
                  <Sparkles className="w-3.5 h-3.5" /> Xin chúc mừng đồng chí đạt điểm số cao!
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setShowFireworks(false);
                    setTimeout(() => {
                      setShowFireworks(true);
                      playVictoryFireworksSound();
                    }, 30);
                  }}
                  className="text-[11px] font-bold text-amber-200 hover:text-white underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <Sparkles className="w-3 h-3" /> Bắn lại pháo hoa chúc mừng
                </button>
              </div>
            )}

            {isFailedScore && (
              <div className="mt-4 flex flex-col items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-red-950/70 border border-red-400/60 text-red-100 text-xs font-bold">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-300" />
                  Chưa đạt yêu cầu — Đồng chí cần ôn tập kỹ hơn các câu chuyện & lời Bác dạy!
                </span>
                <button
                  type="button"
                  onClick={() => playHarshFailSound()}
                  className="text-[11px] font-semibold text-red-200 hover:text-white underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <Volume2 className="w-3 h-3" /> Nghe lại âm báo chưa đạt
                </button>
              </div>
            )}

            {session?.autoSubmittedByViolation && (
              <p className="mt-2 inline-block px-3 py-1 rounded-full bg-red-600/90 text-white text-[11px] font-bold">
                Bài thi đã bị tự động thu do rời màn hình phòng thi {session.tabSwitchCount} lần
              </p>
            )}
          </div>

          <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
            Mỗi câu trả lời đúng nhận <strong>+{pointsPerQ} điểm</strong> (tối đa {maxScore}{' '}
            điểm/tuần). Bài thi đã chính thức khóa sau khi nộp; đồng chí xem chi tiết từng câu đúng,
            câu sai và đáp án chính xác bên dưới.
          </p>

          <div className="pt-2 border-t border-amber-100 flex items-center justify-between gap-2">
            <h3 className="font-bold text-flag-dark text-sm">
              Chi tiết đáp án bài thi ({correctCount} đúng • {questions.length - correctCount} sai/bỏ trống)
            </h3>
            <button
              type="button"
              onClick={() => setShowReview((v) => !v)}
              className="px-3.5 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-flag-dark border border-amber-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition"
            >
              <Eye className="w-3.5 h-3.5 text-flag-red" />
              {showReview ? 'Thu gọn đáp án' : 'Hiện chi tiết 20 câu'}
            </button>
          </div>

          {showReview && (
            <div className="space-y-3 pt-1 animate-fade-in">
              {questions.map((q, idx) => {
                const ans = userWeekAnswers[q.id];
                const pickedIdx =
                  typeof ans?.displaySelected === 'number'
                    ? ans.displaySelected
                    : typeof ans?.selected === 'number'
                    ? ans.selected
                    : null;
                const isCorrect = Boolean(ans?.correct);

                return (
                  <div
                    key={q.id}
                    className={`p-4 rounded-xl border text-xs space-y-2 ${
                      isCorrect
                        ? 'bg-emerald-50/75 border-emerald-300'
                        : 'bg-red-50/75 border-red-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-bold text-slate-900 leading-relaxed">
                        Câu {idx + 1}: {q.q}
                      </p>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold flex-shrink-0 inline-flex items-center gap-1 ${
                          isCorrect
                            ? 'bg-emerald-700 text-white'
                            : 'bg-red-600 text-white'
                        }`}
                      >
                        {isCorrect ? (
                          <>
                            <CheckCircle2 className="w-3 h-3" /> Đúng (+{pointsPerQ}đ)
                          </>
                        ) : (
                          <>
                            <XCircle className="w-3 h-3" /> {pickedIdx == null ? 'Chưa làm' : 'Sai'}
                          </>
                        )}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <p className="text-slate-700">
                        Lựa chọn của đồng chí:{' '}
                        <strong className={isCorrect ? 'text-emerald-800' : 'text-red-800'}>
                          {pickedIdx != null && q.options[pickedIdx]
                            ? `${String.fromCharCode(65 + pickedIdx)}. ${q.options[pickedIdx]}`
                            : 'Chưa chọn đáp án'}
                        </strong>
                      </p>
                      {!isCorrect && typeof q.correct === 'number' && (
                        <p className="text-emerald-800 font-semibold">
                          Đáp án đúng: {String.fromCharCode(65 + q.correct)}.{' '}
                          {q.options[q.correct]}
                        </p>
                      )}
                    </div>

                    {q.explain && (
                      <p className="text-[11px] text-slate-600 bg-white/75 p-2 rounded-lg border border-slate-200/70">
                        <strong>Giải thích:</strong> {q.explain}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* KHUNG KIỂM TRA 2 ĐIỀU KIỆN MỞ KHÓA & BẮT ĐẦU VÀO THI */
        <div className="ceremonial-card rounded-2xl p-5 sm:p-6 border border-amber-200/80 space-y-5">
          <div>
            <h2 className="font-bold text-flag-dark text-base sm:text-lg flex items-center gap-2">
              <HelpCircle className="w-5 h-5 text-flag-red" /> Đố Vui Thi Đua Tuần ({questions.length} câu hỏi)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Mỗi câu trả lời đúng nhận <strong>+{pointsPerQ} điểm</strong> (tối đa {maxScore} điểm/tuần)
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div
              className={`p-4 rounded-xl border ${
                hasEnoughStories
                  ? 'bg-emerald-50/75 border-emerald-300'
                  : 'bg-amber-50/80 border-amber-300'
              }`}
            >
              <div className="flex items-start justify-between gap-2 mb-2">
                <p className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <Headphones className="w-4 h-4 text-flag-red" />
                  Điều kiện 1: Học đủ {requiredStories} câu chuyện
                </p>
                {hasEnoughStories ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                ) : (
                  <Lock className="w-4 h-4 text-amber-700 flex-shrink-0" />
                )}
              </div>
              <p className="text-xs text-slate-700 mb-2">
                Tiến độ hiện tại:{' '}
                <strong className={hasEnoughStories ? 'text-emerald-700' : 'text-flag-red'}>
                  {Math.min(listenedCount, requiredStories)}/{requiredStories} câu chuyện
                </strong>{' '}
                đã nghe xong.
              </p>
              <div className="w-full h-2 bg-white/80 rounded-full overflow-hidden border border-amber-200/70 mb-2.5">
                <div
                  className={`h-full rounded-full transition-all ${
                    hasEnoughStories ? 'bg-emerald-600' : 'red-gradient'
                  }`}
                  style={{
                    width: `${Math.min(100, Math.round((listenedCount / requiredStories) * 100))}%`,
                  }}
                />
              </div>
              {!hasEnoughStories && onGoToStories && (
                <button
                  type="button"
                  onClick={onGoToStories}
                  className="text-xs font-bold text-flag-red hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  Đi tới mục Nghe Chuyện Kể ngay <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div
              className={`p-4 rounded-xl border ${
                isWindowOpen
                  ? 'bg-emerald-50/75 border-emerald-300'
                  : 'bg-red-50/70 border-red-200'
              }`}
            >
              <div className="flex items-start justify-between gap-2 mb-2">
                <p className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                  <CalendarClock className="w-4 h-4 text-flag-red" />
                  Điều kiện 2: Thời gian mở thi tuần
                </p>
                {isWindowOpen ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                ) : (
                  <Lock className="w-4 h-4 text-red-600 flex-shrink-0" />
                )}
              </div>
              <p className="text-xs text-slate-700 leading-relaxed">
                Từ <strong>00:00 Thứ Bảy</strong> đến <strong>00:00 Chủ Nhật</strong> hằng tuần.
              </p>
              {isWindowOpen ? (
                <p className="text-xs font-bold text-emerald-700 mt-2">
                  ✓ Cổng thi hiện đang MỞ!
                </p>
              ) : (
                <p className="text-[11px] font-semibold text-red-800 mt-2 bg-white/80 px-2.5 py-1.5 rounded-lg border border-red-200">
                  Mở cổng sau: <span className="font-mono">{formatWaitCountdown(windowInfo.nextStart, nowMs)}</span>
                </p>
              )}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#1B4D2E] text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-extrabold uppercase tracking-wider text-flag-yellow flex items-center gap-1.5">
                <Clock className="w-4 h-4" /> Thời gian làm bài: {WEEKLY_QUIZ_DURATION_MINUTES} phút
              </p>
              <p className="text-xs text-emerald-100 leading-relaxed">
                Đề thi được <strong>đảo riêng thứ tự câu hỏi và đáp án</strong> cho từng đồng chí.
                Trong {WEEKLY_QUIZ_DURATION_MINUTES} phút có thể chọn và thay đổi đáp án tự do; hệ
                thống chỉ chốt bài, chấm điểm và hiện đáp án đúng/sai sau khi bấm{' '}
                <strong>"Nộp bài thi"</strong> hoặc khi hết giờ.
              </p>
            </div>

            <button
              type="button"
              onClick={handleStartExam}
              disabled={!canEnterExam || starting}
              className={`px-6 py-3 rounded-xl font-extrabold text-sm shadow-lg transition flex items-center gap-2 flex-shrink-0 ${
                canEnterExam
                  ? 'bg-flag-yellow hover:bg-amber-300 text-flag-dark cursor-pointer'
                  : 'bg-white/15 text-white/60 cursor-not-allowed'
              }`}
            >
              {canEnterExam ? (
                <>
                  <PlayCircle className="w-4 h-4" /> Bắt đầu Vào thi
                </>
              ) : (
                <>
                  <AlertTriangle className="w-4 h-4" /> Chưa đủ điều kiện
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
