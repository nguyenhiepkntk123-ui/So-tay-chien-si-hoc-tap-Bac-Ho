import { useState, useMemo, useEffect } from 'react';
import {
  ChevronUp,
  ChevronDown,
  X,
  CalendarDays,
  Flame,
  Award,
  CheckCircle2,
  Circle,
  Clock,
  Target,
} from 'lucide-react';
import { getDailyActionsForDate } from '../data/quotes';

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

function formatDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function buildCalendarCells(year, monthIndex) {
  const firstDay = new Date(year, monthIndex, 1);
  const startOffset = (firstDay.getDay() + 6) % 7;
  const gridStart = new Date(year, monthIndex, 1 - startOffset);

  const cells = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i);
    cells.push({
      date: d,
      key: formatDateKey(d),
      dayNumber: d.getDate(),
      inCurrentMonth: d.getMonth() === monthIndex,
    });
  }
  return cells;
}

export function LearningCalendarModal({
  isOpen,
  onClose,
  loginDates = [],
  dailyLearningLog = {},
  completedActionsByDate = {},
  streak = 0,
  todayKey,
}) {
  const now = useMemo(() => new Date(), []);
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  // null = chưa bấm xem chi tiết ngày nào; bấm vào ngày sẽ hiện ra, bấm lại ngày đó sẽ thu gọn
  const [selectedKey, setSelectedKey] = useState(null);

  useEffect(() => {
    if (isOpen) {
      const t = new Date();
      setViewYear(t.getFullYear());
      setViewMonth(t.getMonth());
      setSelectedKey(null);
    }
  }, [isOpen]);

  const loginSet = useMemo(() => new Set(loginDates || []), [loginDates]);

  const isDayStudied = (dateKey) => {
    const log = dailyLearningLog?.[dateKey];
    return loginSet.has(dateKey) && (log?.pointsEarned || 0) > 0;
  };

  const cells = useMemo(
    () => buildCalendarCells(viewYear, viewMonth),
    [viewYear, viewMonth]
  );

  const studiedCountThisMonth = useMemo(() => {
    return cells.filter((c) => c.inCurrentMonth && isDayStudied(c.key)).length;
  }, [cells, loginSet, dailyLearningLog]);

  if (!isOpen) return null;

  const shiftMonth = (delta) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const jumpToToday = () => {
    const t = new Date();
    setViewYear(t.getFullYear());
    setViewMonth(t.getMonth());
    setSelectedKey(todayKey);
  };

  const handleDayClick = (key) => {
    // Bấm lại vào chính ngày đang mở sẽ đóng chi tiết ngày đó; bấm ngày khác sẽ chuyển sang xem ngày đó
    setSelectedKey((prev) => (prev === key ? null : key));
  };

  const todayDisplay = new Date().toLocaleDateString('vi-VN', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  const selectedLog = selectedKey ? dailyLearningLog?.[selectedKey] : null;
  const selectedLoggedIn = selectedKey ? loginSet.has(selectedKey) : false;
  const selectedStudied = selectedKey ? isDayStudied(selectedKey) : false;
  const selectedActions = selectedKey ? getDailyActionsForDate(selectedKey) : [];
  const completedKeysForSelected = selectedKey
    ? completedActionsByDate?.[selectedKey] || []
    : [];
  const doneActionsCount = selectedActions.filter((a) =>
    completedKeysForSelected.includes(a.key)
  ).length;

  let selectedDisplay = '';
  if (selectedKey) {
    const [sy, sm, sd] = selectedKey.split('-');
    selectedDisplay = `${sd}/${sm}/${sy}`;
  }

  const isViewingCurrentMonth =
    viewYear === now.getFullYear() && viewMonth === now.getMonth();

  return (
    <div
      className="fixed inset-0 z-[75] bg-black/45 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[405px] max-h-[92vh] overflow-y-auto bg-[#FFFDF9] rounded-2xl shadow-2xl border border-amber-200/90 animate-fade-in"
      >
        {/* Thanh đầu giống Windows Calendar */}
        <div className="px-5 py-3.5 bg-gradient-to-r from-[#A91B0D]/10 via-[#A91B0D]/5 to-amber-50 border-b border-amber-200/80 flex items-center justify-between gap-2 sticky top-0 z-10 backdrop-blur-xs">
          <div className="flex items-center gap-2 min-w-0">
            <CalendarDays className="w-4 h-4 text-flag-red flex-shrink-0" />
            <span className="text-xs sm:text-sm font-bold text-slate-800 capitalize truncate">
              {todayDisplay}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-lg bg-white/90 hover:bg-red-50 border border-amber-200/90 text-slate-600 hover:text-flag-red flex items-center justify-center transition cursor-pointer"
            aria-label="Thoát lịch"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Thanh chọn Tháng / Năm */}
        <div className="px-5 pt-4 pb-2 flex items-center justify-between">
          <h3 className="font-bold text-base text-slate-900">
            Tháng {viewMonth + 1}, {viewYear}
          </h3>
          <div className="flex items-center gap-1">
            {!isViewingCurrentMonth && (
              <button
                type="button"
                onClick={jumpToToday}
                className="mr-1 px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-[11px] font-bold text-flag-red border border-red-200 transition cursor-pointer"
              >
                Hôm nay
              </button>
            )}
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              className="w-8 h-8 rounded-lg hover:bg-amber-100/80 text-slate-600 hover:text-flag-red flex items-center justify-center transition cursor-pointer"
              title="Tháng trước"
              aria-label="Tháng trước"
            >
              <ChevronUp className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              className="w-8 h-8 rounded-lg hover:bg-amber-100/80 text-slate-600 hover:text-flag-red flex items-center justify-center transition cursor-pointer"
              title="Tháng sau"
              aria-label="Tháng sau"
            >
              <ChevronDown className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Tiêu đề thứ T2 -> CN */}
        <div className="px-4 grid grid-cols-7 text-center pb-1.5">
          {WEEKDAYS.map((day) => (
            <div
              key={day}
              className="text-[11px] font-bold text-slate-500 py-1 select-none"
            >
              {day}
            </div>
          ))}
        </div>

        {/* Lưới 42 ô ngày kiểu Windows Calendar */}
        <div className="px-4 pb-3 grid grid-cols-7 gap-y-1.5 text-center">
          {cells.map((cell) => {
            const studied = isDayStudied(cell.key);
            const isToday = cell.key === todayKey;
            const isSelected = cell.key === selectedKey;

            let circleStyle = cell.inCurrentMonth
              ? 'text-slate-700 hover:bg-amber-100/70'
              : 'text-slate-300 hover:bg-slate-100/60';

            if (studied && isToday) {
              circleStyle =
                'bg-[#A91B0D]/80 text-white font-bold shadow-xs border border-[#A91B0D]';
            } else if (studied) {
              circleStyle =
                'bg-[#A91B0D]/16 text-[#751307] font-bold border border-[#A91B0D]/40 hover:bg-[#A91B0D]/25';
            } else if (isToday) {
              circleStyle =
                'border-2 border-[#A91B0D]/55 text-[#A91B0D] font-bold bg-[#A91B0D]/5';
            }

            return (
              <div key={cell.key} className="flex items-center justify-center">
                <button
                  type="button"
                  onClick={() => handleDayClick(cell.key)}
                  title={
                    studied
                      ? `Ngày ${cell.key}: Đã học (+${dailyLearningLog[cell.key].pointsEarned} điểm) — Nhấn để xem chi tiết`
                      : `Ngày ${cell.key} — Nhấn để xem hành động noi gương Bác`
                  }
                  className={`relative w-10 h-10 rounded-full flex flex-col items-center justify-center text-xs transition cursor-pointer ${circleStyle} ${
                    isSelected ? 'ring-2 ring-flag-gold ring-offset-1' : ''
                  }`}
                >
                  <span className="leading-none">{cell.dayNumber}</span>
                  {studied && (
                    <span
                      className={`mt-1 w-1.5 h-1.5 rounded-full ${
                        isToday ? 'bg-flag-yellow' : 'bg-[#A91B0D]/75'
                      }`}
                    />
                  )}
                </button>
              </div>
            );
          })}
        </div>

        {/* Chi tiết ngày CHỈ hiển thị khi người dùng bấm chọn 1 ngày trên lịch */}
        {selectedKey ? (
          <div className="px-5 py-3.5 bg-amber-50/75 border-t border-amber-200/80 space-y-3 animate-fade-in">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-900">
                Chi tiết ngày {selectedDisplay}
                {selectedKey === todayKey && (
                  <span className="ml-1.5 text-[10px] font-bold text-flag-red">(Hôm nay)</span>
                )}
              </span>
              <div className="flex items-center gap-1.5">
                {selectedStudied ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#A91B0D]/15 text-[#751307] border border-[#A91B0D]/35 text-[11px] font-bold">
                    <CheckCircle2 className="w-3 h-3 text-[#A91B0D]" />
                    Đã học • +{selectedLog.pointsEarned}đ
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 text-[11px] font-semibold">
                    <Clock className="w-3 h-3" /> Chưa học
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedKey(null)}
                  className="p-1 rounded-md text-slate-400 hover:text-flag-red hover:bg-white cursor-pointer"
                  title="Đóng chi tiết ngày này"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* 3 Hành động noi gương Bác của đúng ngày đang chọn */}
            <div className="p-3 rounded-xl bg-white border border-amber-200/90 space-y-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-bold text-army-olive flex items-center gap-1">
                  <Target className="w-3.5 h-3.5 text-army-green" /> Hành động noi gương Bác ngày {selectedDisplay}
                </span>
                <span className="font-bold text-flag-red">
                  {doneActionsCount}/{selectedActions.length} đã làm
                </span>
              </div>
              <ul className="space-y-1.5">
                {selectedActions.map((act) => {
                  const done = completedKeysForSelected.includes(act.key);
                  return (
                    <li
                      key={act.key}
                      className={`flex items-start gap-2 text-[11px] leading-snug ${
                        done ? 'text-emerald-800 font-semibold' : 'text-slate-500'
                      }`}
                    >
                      {done ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 mt-0.5 flex-shrink-0" />
                      ) : (
                        <Circle className="w-3.5 h-3.5 text-slate-300 mt-0.5 flex-shrink-0" />
                      )}
                      <span>{act.text}</span>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Các hoạt động tăng điểm khác trong ngày */}
            {selectedStudied && (selectedLog.activities || []).length > 0 ? (
              <div className="space-y-1">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Nhật ký điểm rèn luyện trong ngày:
                </p>
                <ul className="space-y-1 max-h-24 overflow-y-auto pr-1">
                  {selectedLog.activities.map((act, i) => (
                    <li
                      key={i}
                      className="text-[11px] text-slate-700 flex items-center gap-1.5"
                    >
                      <span className="w-1.5 h-1.5 rounded-full bg-[#A91B0D]/70 flex-shrink-0" />
                      <span>{act}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              !selectedStudied && (
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  {selectedLoggedIn
                    ? 'Có đăng nhập trong ngày này nhưng chưa có hoạt động tăng điểm.'
                    : 'Chưa ghi nhận đăng nhập và tăng điểm rèn luyện trong ngày này.'}
                </p>
              )
            )}
          </div>
        ) : (
          <div className="px-5 py-2.5 bg-amber-50/50 border-t border-amber-100 text-center text-[11px] text-slate-500">
            Bấm vào một ngày bất kỳ trên lịch để xem lại các hành động noi gương Bác và điểm rèn luyện của ngày đó.
          </div>
        )}

        {/* Thanh chân thống kê & chú thích */}
        <div className="px-5 py-3 bg-white border-t border-amber-100 flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex items-center gap-2 text-slate-600">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span className="w-4 h-4 rounded-full bg-[#A91B0D]/18 border border-[#A91B0D]/45 inline-flex items-center justify-center">
                <span className="w-1.5 h-1.5 rounded-full bg-[#A91B0D]/80" />
              </span>
              Đã học (đăng nhập & tăng điểm)
            </span>
          </div>

          <div className="flex items-center gap-2.5 font-bold">
            <span className="inline-flex items-center gap-1 text-flag-dark">
              <Award className="w-3.5 h-3.5 text-flag-red" /> {studiedCountThisMonth} ngày/tháng
            </span>
            <span className="inline-flex items-center gap-1 text-amber-800">
              <Flame className="w-3.5 h-3.5 text-orange-500" /> {streak} ngày
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
