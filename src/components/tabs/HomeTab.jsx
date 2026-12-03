import { useState, useMemo, useEffect } from 'react';
import {
  Quote,
  Volume2,
  Square,
  CheckCircle2,
  Check,
  Target,
  ChevronLeft,
  ChevronRight,
  Heart,
  Flame,
  CalendarDays,
  CalendarRange,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Loader2,
  Settings2,
} from 'lucide-react';
import {
  dailyQuotes as fallbackQuotes,
  getDailyActionsForDate,
  resolveQuoteForDate,
  getIsoWeekKeyForDateKey,
  getWeekDatesFromWeekKey,
  formatDateKeyVi,
} from '../../data/quotes';
import { formatWeekLabel } from '../../data/quiz';
import { VoicePicker } from '../VoicePicker';

export function HomeTab({
  state,
  quotes: serverQuotes,
  isAdmin = false,
  todayKey,
  isCheckedInToday,
  streak,
  onClaimDaily,
  onToggleAction,
  onToggleFavorite,
  onOpenCalendar,
  onManageQuotes,
  speech,
}) {
  const quotesList = useMemo(
    () => (Array.isArray(serverQuotes) && serverQuotes.length > 0 ? serverQuotes : fallbackQuotes),
    [serverQuotes]
  );

  const todayResolved = useMemo(
    () => resolveQuoteForDate(quotesList, todayKey),
    [quotesList, todayKey]
  );

  const currentWeekKey = useMemo(() => getIsoWeekKeyForDateKey(todayKey), [todayKey]);
  const currentWeekDays = useMemo(
    () => getWeekDatesFromWeekKey(currentWeekKey),
    [currentWeekKey]
  );

  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [selectedTrackerDate, setSelectedTrackerDate] = useState(null);
  const [showWeekTracker, setShowWeekTracker] = useState(false);

  const visibleQuotes = useMemo(() => {
    if (showFavoritesOnly) {
      return quotesList.filter((q) => state.favoriteQuoteIds.includes(q.id));
    }
    return quotesList;
  }, [quotesList, showFavoritesOnly, state.favoriteQuoteIds]);

  const todayIdxInVisible = useMemo(() => {
    const idx = visibleQuotes.findIndex((q) => q.id === todayResolved.quote?.id);
    return idx >= 0 ? idx : 0;
  }, [visibleQuotes, todayResolved.quote?.id]);

  const [quoteIdx, setQuoteIdx] = useState(todayIdxInVisible);

  // Sync displayed quote when today's official quote updates from Admin or on first load
  useEffect(() => {
    if (!showFavoritesOnly && !selectedTrackerDate) {
      setQuoteIdx(todayIdxInVisible);
    }
  }, [todayIdxInVisible, showFavoritesOnly, selectedTrackerDate]);

  const trackerResolved = useMemo(() => {
    if (!selectedTrackerDate) return null;
    return resolveQuoteForDate(quotesList, selectedTrackerDate);
  }, [quotesList, selectedTrackerDate]);

  const safeIdx = visibleQuotes.length > 0 ? quoteIdx % visibleQuotes.length : 0;
  const quote =
    trackerResolved?.quote ||
    visibleQuotes[safeIdx] ||
    todayResolved.quote ||
    fallbackQuotes[0];

  const isViewingTodayQuote =
    !selectedTrackerDate && quote.id === todayResolved.quote?.id;

  const isFav = state.favoriteQuoteIds.includes(quote.id);
  const quoteAudioId = `quote-${quote.id}`;
  const isReadingThisQuote = speech.status === 'playing' && speech.activeId === quoteAudioId;
  const isLoadingThisQuote = speech.status === 'loading' && speech.activeId === quoteAudioId;

  const todayDailyActions = getDailyActionsForDate(todayKey);
  const todayActionsCompleted = state.completedActionsByDate?.[todayKey] || [];
  const completedCountToday = todayDailyActions.filter((item) =>
    todayActionsCompleted.includes(item.key)
  ).length;

  const handleSpeak = () => {
    if (isLoadingThisQuote) return;
    if (isReadingThisQuote) {
      speech.stop();
      return;
    }
    speech.speak(`${quote.text}. ${quote.source}`, quoteAudioId);
  };

  const handleStepQuote = (delta) => {
    if (visibleQuotes.length <= 1) return;
    setSelectedTrackerDate(null);
    setQuoteIdx((prev) => (prev + delta + visibleQuotes.length) % visibleQuotes.length);
  };

  const handleReturnToToday = () => {
    setSelectedTrackerDate(null);
    setShowFavoritesOnly(false);
    setQuoteIdx(todayIdxInVisible);
  };

  const formattedDate = new Date().toLocaleDateString('vi-VN', {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  // Compute descriptive header pill text
  const quoteBadgeText = (() => {
    if (selectedTrackerDate) {
      return `Lời dạy ngày ${formatDateKeyVi(selectedTrackerDate)} • ${quote.theme}`;
    }
    if (isViewingTodayQuote) {
      if (todayResolved.matchType === 'date') {
        return `Lời dạy hôm nay • Lịch ngày ${formatDateKeyVi(todayKey)}`;
      }
      if (todayResolved.matchType === 'week') {
        return `Lời dạy tuần này • ${formatWeekLabel(currentWeekKey)}`;
      }
      return 'Lời dạy hôm nay';
    }
    if (quote.scheduleType === 'date' && quote.targetDate) {
      return `Lịch ngày ${formatDateKeyVi(quote.targetDate)} • ${quote.theme}`;
    }
    if (quote.scheduleType === 'week' && quote.targetWeek) {
      return `Lịch ${formatWeekLabel(quote.targetWeek)} • ${quote.theme}`;
    }
    return quote.theme || 'Lời Bác Dạy';
  })();

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Thanh thông tin ngày (bấm mở Lịch Hành Trình) & chuỗi rèn luyện */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-white/85 border border-amber-200/80 rounded-xl px-3.5 py-2 shadow-xs">
        <button
          type="button"
          onClick={onOpenCalendar}
          title="Nhấn để xem Lịch Hành Trình Học Tập theo ngày"
          className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-red-50/80 border border-transparent hover:border-[#A91B0D]/25 text-xs text-slate-700 font-semibold capitalize transition cursor-pointer"
        >
          <CalendarDays className="w-4 h-4 text-flag-red" />
          <span>{formattedDate}</span>
          <ChevronDown className="w-3.5 h-3.5 text-flag-red/75" />
        </button>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={onOpenCalendar}
            title="Xem lịch hành trình học tập"
            className="inline-flex items-center gap-1 font-semibold text-amber-800 bg-amber-100/80 hover:bg-amber-200/80 px-2.5 py-1 rounded-full transition cursor-pointer"
          >
            <Flame className="w-3.5 h-3.5 text-orange-600" /> Chuỗi {streak} ngày
          </button>
          <button
            type="button"
            onClick={() => setShowWeekTracker((v) => !v)}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-semibold border transition cursor-pointer ${
              showWeekTracker
                ? 'bg-emerald-700 text-white border-emerald-700'
                : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-400'
            }`}
          >
            <CalendarRange className="w-3.5 h-3.5" />
            <span>Lịch lời dạy tuần</span>
            {showWeekTracker ? (
              <ChevronUp className="w-3 h-3" />
            ) : (
              <ChevronDown className="w-3 h-3" />
            )}
          </button>
          <button
            onClick={() => {
              setSelectedTrackerDate(null);
              setShowFavoritesOnly((v) => !v);
              setQuoteIdx(0);
            }}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-semibold border transition cursor-pointer ${
              showFavoritesOnly
                ? 'bg-flag-red text-white border-flag-red'
                : 'bg-white text-slate-600 border-slate-200 hover:border-flag-red/40'
            }`}
          >
            <Heart className={`w-3 h-3 ${showFavoritesOnly ? 'fill-current' : ''}`} />
            Đã lưu ({state.favoriteQuoteIds.length})
          </button>
          {isAdmin && onManageQuotes && (
            <button
              type="button"
              onClick={onManageQuotes}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-bold bg-amber-50 hover:bg-amber-100 text-flag-dark border border-amber-300 transition cursor-pointer"
              title="Mở công cụ thêm & lập lịch Lời Bác dạy theo ngày/tuần"
            >
              <Settings2 className="w-3.5 h-3.5 text-flag-red" /> Quản lý lời dạy
            </button>
          )}
        </div>
      </div>

      {/* Thanh Theo dõi Lịch Lời dạy trong Tuần ngay tại Trang chính (bấm từng ngày T2-CN để xem) */}
      {showWeekTracker && (
        <div className="bg-white/95 border border-emerald-200 rounded-2xl p-4 shadow-xs space-y-3 animate-fade-in">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <CalendarRange className="w-4 h-4 text-emerald-700" />
                Theo dõi Lời Bác dạy — {formatWeekLabel(currentWeekKey)}
              </h3>
              <p className="text-[11px] text-slate-500">
                Chọn từng ngày trong tuần để xem lời dạy áp dụng cho ngày đó trên Trang chính.
              </p>
            </div>
            {selectedTrackerDate && (
              <button
                type="button"
                onClick={handleReturnToToday}
                className="px-2.5 py-1 rounded-lg bg-flag-red text-white text-[11px] font-bold hover:opacity-95 cursor-pointer"
              >
                Quay về hôm nay
              </button>
            )}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {currentWeekDays.map((day) => {
              const resolved = resolveQuoteForDate(quotesList, day.dateKey);
              const isToday = day.dateKey === todayKey;
              const isSelected =
                selectedTrackerDate === day.dateKey ||
                (!selectedTrackerDate && isToday && isViewingTodayQuote);

              return (
                <button
                  key={day.dateKey}
                  type="button"
                  onClick={() => {
                    if (isToday) {
                      handleReturnToToday();
                    } else {
                      setShowFavoritesOnly(false);
                      setSelectedTrackerDate(day.dateKey);
                    }
                  }}
                  className={`p-2 rounded-xl border text-center transition cursor-pointer flex flex-col items-center gap-0.5 ${
                    isSelected
                      ? 'bg-flag-red text-white border-flag-red shadow-sm'
                      : isToday
                      ? 'bg-red-50 text-flag-dark border-red-300 hover:bg-red-100'
                      : 'bg-slate-50/80 text-slate-700 border-slate-200 hover:border-amber-300 hover:bg-amber-50/50'
                  }`}
                >
                  <span className="text-[10px] font-extrabold uppercase">{day.shortLabel}</span>
                  <span className="text-[11px] font-bold tabular-nums">{day.shortDate}</span>
                  <span
                    className={`w-1.5 h-1.5 rounded-full mt-0.5 ${
                      isSelected
                        ? 'bg-flag-yellow'
                        : resolved.matchType === 'date'
                        ? 'bg-emerald-500'
                        : resolved.matchType === 'week'
                        ? 'bg-blue-500'
                        : 'bg-amber-400'
                    }`}
                    title={
                      resolved.matchType === 'date'
                        ? 'Có lịch riêng theo ngày'
                        : resolved.matchType === 'week'
                        ? 'Áp dụng lịch chủ đề tuần'
                        : 'Xoay vòng tự động'
                    }
                  />
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[10px] text-slate-500 pt-0.5">
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" /> Lịch riêng theo Ngày
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-blue-500 inline-block" /> Lịch chủ đề Tuần
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-amber-400 inline-block" /> Xoay vòng tự động
            </span>
          </div>
        </div>
      )}

      {/* Thẻ Lời Bác Dạy trang trọng */}
      <div className="ceremonial-card rounded-2xl border border-amber-200/90 border-t-4 border-t-flag-red p-6 sm:p-8 text-center relative overflow-hidden">
        <div className="absolute -right-8 -bottom-8 text-red-900/[0.04] pointer-events-none">
          <Quote className="w-44 h-44" />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-red-50 text-flag-red border border-red-200/80 text-[11px] font-bold rounded-full uppercase tracking-wider">
              <Sparkles className="w-3 h-3" />
              {quoteBadgeText}
            </span>
            {!isViewingTodayQuote && (
              <button
                type="button"
                onClick={handleReturnToToday}
                className="px-2.5 py-1 rounded-full bg-amber-100 hover:bg-amber-200 text-amber-950 text-[11px] font-bold transition cursor-pointer"
              >
                Về lời dạy hôm nay
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => onToggleFavorite(quote.id)}
              title={isFav ? 'Bỏ lưu lời dạy' : 'Lưu vào yêu thích'}
              className={`p-2 rounded-full border transition cursor-pointer ${
                isFav
                  ? 'bg-red-50 border-red-200 text-flag-red'
                  : 'bg-white border-slate-200 text-slate-400 hover:text-flag-red'
              }`}
            >
              <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
            </button>
            <button
              onClick={() => handleStepQuote(-1)}
              disabled={visibleQuotes.length <= 1}
              className="p-2 rounded-full border border-slate-200 text-slate-600 hover:bg-amber-50 hover:border-flag-gold disabled:opacity-40 transition cursor-pointer"
              aria-label="Lời dạy trước"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-[11px] font-semibold text-slate-500 min-w-[34px] tabular-nums">
              {selectedTrackerDate ? 'Lịch' : `${safeIdx + 1}/${visibleQuotes.length}`}
            </span>
            <button
              onClick={() => handleStepQuote(1)}
              disabled={visibleQuotes.length <= 1}
              className="p-2 rounded-full border border-slate-200 text-slate-600 hover:bg-amber-50 hover:border-flag-gold disabled:opacity-40 transition cursor-pointer"
              aria-label="Lời dạy tiếp theo"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Hình ảnh Bác Hồ trang trọng phía trên lời dạy */}
        <div className="my-4 mx-auto max-w-2xl rounded-xl overflow-hidden border-2 border-flag-gold/60 shadow-md relative z-10">
          <img
            src="/bac-ho-banner.jpg?v=5"
            alt="Chủ tịch Hồ Chí Minh dưới cờ Đảng và cờ Tổ quốc"
            className="w-full aspect-[16/9] object-cover object-center"
          />
        </div>

        <blockquote className="font-serif italic text-lg sm:text-xl text-slate-800 leading-relaxed my-4 relative z-10">
          “{quote.text}”
        </blockquote>

        <div className="w-16 h-0.5 gold-gradient mx-auto my-4 rounded-full" />

        <p className="text-xs sm:text-sm font-semibold text-flag-dark relative z-10">
          — {quote.source}
        </p>

        {/* Thanh chọn giọng tiếng Việt nhanh */}
        <div className="mt-5 relative z-10">
          <VoicePicker speech={speech} compact />
        </div>

        {/* Nút thao tác */}
        <div className="mt-4 pt-4 border-t border-amber-100 flex flex-col sm:flex-row justify-between items-center gap-3 relative z-10">
          <button
            onClick={handleSpeak}
            disabled={isLoadingThisQuote}
            className={`w-full sm:w-auto px-4 py-2.5 font-semibold rounded-xl border flex items-center justify-center gap-2 text-xs sm:text-sm shadow-xs transition cursor-pointer disabled:opacity-70 ${
              isReadingThisQuote
                ? 'bg-red-50 text-flag-red border-red-300'
                : 'bg-amber-50 hover:bg-amber-100 text-flag-dark border-amber-300'
            }`}
          >
            {isLoadingThisQuote ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-flag-red" /> Đang tạo giọng tiếng Việt...
              </>
            ) : isReadingThisQuote ? (
              <>
                <Square className="w-4 h-4 fill-current" /> Dừng đọc lời dạy
              </>
            ) : (
              <>
                <Volume2 className="w-4 h-4 text-flag-red" /> Nghe đọc lời dạy ({speech.selectedVoice.shortLabel})
              </>
            )}
          </button>

          <button
            onClick={onClaimDaily}
            disabled={isCheckedInToday}
            className={`w-full sm:w-auto px-5 py-2.5 font-semibold rounded-xl flex items-center justify-center gap-2 text-xs sm:text-sm shadow-md transition ${
              isCheckedInToday
                ? 'bg-emerald-700 text-white cursor-default opacity-95'
                : 'red-gradient text-white hover:opacity-95 cursor-pointer'
            }`}
          >
            {isCheckedInToday ? (
              <>
                <Check className="w-4 h-4" /> Đã điểm danh suy ngẫm hôm nay
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" /> Suy ngẫm & Điểm danh (+10đ)
              </>
            )}
          </button>
        </div>
      </div>

      {/* Checklist Hành động mẫu noi gương Bác (tự động đổi mới mỗi ngày) */}
      <div className="army-gradient text-white rounded-2xl p-5 sm:p-6 shadow-lg border border-army-light/40">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
          <h3 className="font-bold text-flag-yellow flex items-center gap-2 text-sm">
            <Target className="w-4 h-4" /> Hành động cụ thể noi gương Bác hôm nay
          </h3>
          <span className="text-[11px] font-semibold bg-white/10 text-amber-100 px-2.5 py-1 rounded-full">
            Hoàn thành {completedCountToday}/{todayDailyActions.length} (+5đ/mục)
          </span>
        </div>
        <p className="text-[11px] text-emerald-100/80 mb-3.5">
          Danh sách tự động làm mới mỗi ngày — bấm vào ô lịch phía trên để xem lại các hành động đã làm những ngày trước.
        </p>

        <div className="space-y-2.5">
          {todayDailyActions.map((item) => {
            const checked = todayActionsCompleted.includes(item.key);
            return (
              <label
                key={item.key}
                className={`flex items-start gap-3 p-3 rounded-xl border transition cursor-pointer ${
                  checked
                    ? 'bg-emerald-950/60 border-flag-yellow/50'
                    : 'bg-white/5 hover:bg-white/10 border-white/10'
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => onToggleAction(item.key, item.text)}
                  className="mt-0.5 w-4 h-4 accent-amber-400 rounded cursor-pointer flex-shrink-0"
                />
                <span
                  className={`text-xs sm:text-[13px] leading-relaxed ${
                    checked ? 'line-through text-emerald-200/80' : 'text-slate-100'
                  }`}
                >
                  {item.text}
                </span>
              </label>
            );
          })}
        </div>
      </div>
    </div>
  );
}
