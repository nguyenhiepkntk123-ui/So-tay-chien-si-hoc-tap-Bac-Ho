import { useState, useMemo, useEffect } from 'react';
import {
  Quote,
  Calendar,
  CalendarDays,
  CalendarRange,
  Sparkles,
  PlusCircle,
  Pencil,
  Trash2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Search,
  Eye,
  Loader2,
  Save,
  RotateCcw,
  BookOpen,
} from 'lucide-react';
import { api } from '../../services/api';
import {
  getTodayDateKey,
  getIsoWeekKeyForDateKey,
  getWeekDatesFromWeekKey,
  shiftIsoWeekKey,
  formatDateKeyVi,
  resolveQuoteForDate,
} from '../../data/quotes';
import { formatWeekLabel } from '../../data/quiz';

const THEME_SUGGESTIONS = [
  'Bản chất Quân đội',
  'Kỷ luật tự giác',
  'Đoàn kết nội bộ',
  'Cần, Kiệm, Liêm, Chính',
  'Ý chí & Nghị lực',
  'Tình quân dân',
  'Tự phê bình & Học tập',
  'Đạo đức cách mạng',
];

function shiftDateKey(dateKey, deltaDays) {
  const [y, m, d] = String(dateKey || getTodayDateKey()).split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, (d || 1) + deltaDays);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function AdminQuotesManager({
  quotes = [],
  onReloadDashboard,
  onContentChanged,
  showToast,
}) {
  const todayKey = getTodayDateKey();
  const currentWeekKey = getIsoWeekKeyForDateKey(todayKey);

  // Live preview monitor for Trang chính
  const [previewDate, setPreviewDate] = useState(todayKey);

  // Authoring mode: 'single' | 'week-planner'
  const [mode, setMode] = useState('single');

  // Single quote form state (add or edit)
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    scheduleType: 'date', // 'date' | 'week' | 'general'
    targetDate: todayKey,
    targetWeek: currentWeekKey,
    theme: 'Lời Bác Dạy',
    text: '',
    source: 'Lời căn dặn của Chủ tịch Hồ Chí Minh',
  });
  const [savingSingle, setSavingSingle] = useState(false);

  // Weekly 7-day planner state
  const [plannerWeekKey, setPlannerWeekKey] = useState(currentWeekKey);
  const [weekDrafts, setWeekDrafts] = useState({});
  const [savingBatch, setSavingBatch] = useState(false);

  // List filter & search
  const [filterType, setFilterType] = useState('all'); // 'all' | 'date' | 'week' | 'general'
  const [searchQuery, setSearchQuery] = useState('');

  const previewResolved = useMemo(
    () => resolveQuoteForDate(quotes, previewDate),
    [quotes, previewDate]
  );

  const todayResolved = useMemo(
    () => resolveQuoteForDate(quotes, todayKey),
    [quotes, todayKey]
  );

  const plannerDays = useMemo(
    () => getWeekDatesFromWeekKey(plannerWeekKey),
    [plannerWeekKey]
  );

  const formWeekDays = useMemo(
    () => getWeekDatesFromWeekKey(form.targetWeek),
    [form.targetWeek]
  );

  // Sync week planner inputs whenever plannerWeekKey or quotes list changes
  useEffect(() => {
    const nextDrafts = {};
    for (const day of plannerDays) {
      const existing = quotes.find(
        (q) => q.scheduleType === 'date' && q.targetDate === day.dateKey
      );
      nextDrafts[day.dateKey] = {
        id: existing?.id || null,
        theme: existing?.theme || 'Lời Bác Dạy',
        text: existing?.text || '',
        source: existing?.source || 'Lời căn dặn của Chủ tịch Hồ Chí Minh',
        dirty: false,
      };
    }
    setWeekDrafts(nextDrafts);
  }, [plannerDays, quotes]);

  const weeklyQuotesForPlannerWeek = useMemo(
    () => quotes.filter((q) => q.scheduleType === 'week' && q.targetWeek === plannerWeekKey),
    [quotes, plannerWeekKey]
  );

  const resetForm = (overrides = {}) => {
    setEditingId(null);
    setForm({
      scheduleType: 'date',
      targetDate: todayKey,
      targetWeek: currentWeekKey,
      theme: 'Lời Bác Dạy',
      text: '',
      source: 'Lời căn dặn của Chủ tịch Hồ Chí Minh',
      ...overrides,
    });
  };

  const handleEditQuote = (q) => {
    setMode('single');
    setEditingId(q.id);
    setForm({
      scheduleType: q.scheduleType || 'general',
      targetDate: q.targetDate || todayKey,
      targetWeek: q.targetWeek || currentWeekKey,
      theme: q.theme || 'Lời Bác Dạy',
      text: q.text || '',
      source: q.source || '',
    });
    window.scrollTo({ top: 180, behavior: 'smooth' });
  };

  const handleQuickAssignDate = (dateKey) => {
    const existing = quotes.find((q) => q.scheduleType === 'date' && q.targetDate === dateKey);
    if (existing) {
      handleEditQuote(existing);
      return;
    }
    setMode('single');
    resetForm({ scheduleType: 'date', targetDate: dateKey });
  };

  const handleSaveSingle = async (e) => {
    e.preventDefault();
    if (!form.text.trim()) {
      showToast('Vui lòng nhập nội dung Lời Bác dạy.', 'error');
      return;
    }

    setSavingSingle(true);
    try {
      const payload = {
        theme: form.theme.trim() || 'Lời Bác Dạy',
        text: form.text.trim(),
        source: form.source.trim() || 'Lời căn dặn của Chủ tịch Hồ Chí Minh',
        scheduleType: form.scheduleType,
        targetDate: form.scheduleType === 'date' ? form.targetDate : null,
        targetWeek: form.scheduleType === 'week' ? form.targetWeek : null,
      };

      if (editingId) {
        await api.updateQuote(editingId, payload);
        showToast('Đã cập nhật Lời Bác dạy và đồng bộ lên Trang chính!', 'success');
      } else {
        await api.addQuote(payload);
        const desc =
          payload.scheduleType === 'date'
            ? `cho ngày ${formatDateKeyVi(payload.targetDate)}`
            : payload.scheduleType === 'week'
            ? `cho ${formatWeekLabel(payload.targetWeek)}`
            : 'vào Kho lời dạy chung';
        showToast(`Đã thêm Lời Bác dạy ${desc}!`, 'success');
      }

      resetForm({
        scheduleType: form.scheduleType,
        targetDate: form.targetDate,
        targetWeek: form.targetWeek,
      });
      await onReloadDashboard();
      onContentChanged?.();
    } catch (err) {
      showToast(err?.message || 'Không lưu được Lời Bác dạy.', 'error');
    } finally {
      setSavingSingle(false);
    }
  };

  const handleSaveWeekPlanner = async () => {
    const dirtyItems = plannerDays
      .map((day) => {
        const d = weekDrafts[day.dateKey];
        if (!d || !d.dirty || !d.text.trim()) return null;
        return {
          id: d.id || undefined,
          scheduleType: 'date',
          targetDate: day.dateKey,
          theme: d.theme.trim() || 'Lời Bác Dạy',
          text: d.text.trim(),
          source: d.source.trim() || 'Lời căn dặn của Chủ tịch Hồ Chí Minh',
          replaceExisting: true,
        };
      })
      .filter(Boolean);

    if (dirtyItems.length === 0) {
      showToast('Chưa có ngày nào được nhập mới hoặc chỉnh sửa trong tuần này.', 'info');
      return;
    }

    setSavingBatch(true);
    try {
      await api.batchSaveQuotes(dirtyItems);
      showToast(
        `Đã lưu lịch Lời Bác dạy cho ${dirtyItems.length} ngày trong ${formatWeekLabel(
          plannerWeekKey
        )}!`,
        'success'
      );
      await onReloadDashboard();
      onContentChanged?.();
    } catch (err) {
      showToast(err?.message || 'Không lưu được lịch tuần.', 'error');
    } finally {
      setSavingBatch(false);
    }
  };

  const handleDeleteQuote = async (q) => {
    if (!window.confirm('Xóa Lời Bác dạy này khỏi hệ thống?')) return;
    try {
      await api.deleteQuote(q.id);
      if (editingId === q.id) resetForm();
      showToast('Đã xóa Lời Bác dạy.', 'info');
      await onReloadDashboard();
      onContentChanged?.();
    } catch (err) {
      showToast(err?.message || 'Không xóa được lời dạy.', 'error');
    }
  };

  const filteredQuotes = useMemo(() => {
    const qLower = searchQuery.trim().toLowerCase();
    return [...quotes]
      .filter((item) => {
        const type = item.scheduleType || 'general';
        if (filterType !== 'all' && type !== filterType) return false;
        if (!qLower) return true;
        return (
          String(item.text || '').toLowerCase().includes(qLower) ||
          String(item.theme || '').toLowerCase().includes(qLower) ||
          String(item.source || '').toLowerCase().includes(qLower) ||
          String(item.targetDate || '').toLowerCase().includes(qLower) ||
          String(item.targetWeek || '').toLowerCase().includes(qLower)
        );
      })
      .sort((a, b) => {
        // Put today's active quote first, then scheduled (date, week), then general
        const aIsToday = a.id === todayResolved.quote?.id ? 1 : 0;
        const bIsToday = b.id === todayResolved.quote?.id ? 1 : 0;
        if (aIsToday !== bIsToday) return bIsToday - aIsToday;
        const rank = { date: 3, week: 2, general: 1 };
        const ra = rank[a.scheduleType || 'general'] || 1;
        const rb = rank[b.scheduleType || 'general'] || 1;
        if (ra !== rb) return rb - ra;
        return String(b.targetDate || b.targetWeek || b.createdAt || '').localeCompare(
          String(a.targetDate || a.targetWeek || a.createdAt || '')
        );
      });
  }, [quotes, filterType, searchQuery, todayResolved.quote?.id]);

  const dateCount = quotes.filter((q) => q.scheduleType === 'date').length;
  const weekCount = quotes.filter((q) => q.scheduleType === 'week').length;
  const generalCount = quotes.filter((q) => !q.scheduleType || q.scheduleType === 'general').length;

  const dirtyPlannerCount = Object.values(weekDrafts).filter(
    (d) => d?.dirty && String(d?.text || '').trim()
  ).length;

  return (
    <div className="space-y-4">
      {/* 1. BẢNG THEO DÕI LỜI DẠY ĐANG HIỂN THỊ Ở TRANG CHÍNH */}
      <div className="ceremonial-card rounded-2xl p-5 border border-amber-200/90 border-t-4 border-t-flag-red space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-flag-red bg-red-50 border border-red-200 px-2.5 py-0.5 rounded-full">
              <Eye className="w-3.5 h-3.5" /> Theo dõi Lời dạy hiển thị ở Trang chính
            </span>
            <h3 className="font-bold text-slate-900 text-sm sm:text-base mt-1">
              Xem trước lời Bác đang (hoặc sẽ) hiện cho toàn đơn vị theo từng ngày
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPreviewDate((d) => shiftDateKey(d, -1))}
              className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-amber-50 text-slate-600 cursor-pointer"
              title="Ngày hôm trước"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <input
              type="date"
              value={previewDate}
              onChange={(e) => e.target.value && setPreviewDate(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-amber-300 bg-white text-xs font-bold text-slate-800 outline-none focus:border-flag-red"
            />
            <button
              type="button"
              onClick={() => setPreviewDate((d) => shiftDateKey(d, 1))}
              className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-amber-50 text-slate-600 cursor-pointer"
              title="Ngày tiếp theo"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            {previewDate !== todayKey && (
              <button
                type="button"
                onClick={() => setPreviewDate(todayKey)}
                className="px-2.5 py-1.5 rounded-lg bg-flag-red text-white text-xs font-bold hover:opacity-95 cursor-pointer"
              >
                Về hôm nay
              </button>
            )}
          </div>
        </div>

        {/* Preview box */}
        <div className="p-4 rounded-xl bg-gradient-to-br from-amber-50/90 via-white to-red-50/40 border border-amber-200/90 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-slate-900 text-white">
                {previewDate === todayKey
                  ? `Hôm nay (${formatDateKeyVi(previewDate)})`
                  : `Ngày ${formatDateKeyVi(previewDate)}`}{' '}
                • {formatWeekLabel(previewResolved.weekKey)}
              </span>

              {previewResolved.matchType === 'date' && (
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                  ✓ Ưu tiên 1: Lịch riêng theo Ngày
                </span>
              )}
              {previewResolved.matchType === 'week' && (
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 border border-blue-200">
                  ✓ Ưu tiên 2: Lịch chủ đề theo Tuần
                </span>
              )}
              {previewResolved.matchType === 'general' && (
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-200">
                  Tự động xoay vòng từ Kho chung
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => handleQuickAssignDate(previewDate)}
              className="px-3 py-1 rounded-lg bg-white hover:bg-red-50 text-flag-red border border-red-200 text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition"
            >
              <Pencil className="w-3.5 h-3.5" />
              {previewResolved.matchType === 'date'
                ? 'Sửa lời dạy ngày này'
                : 'Gán lời dạy riêng cho ngày này'}
            </button>
          </div>

          <blockquote className="font-serif italic text-sm sm:text-base text-slate-900 leading-relaxed pt-1">
            “{previewResolved.quote?.text}”
          </blockquote>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 pt-1">
            <span className="font-semibold text-flag-dark">
              — {previewResolved.quote?.source}
            </span>
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-red-50 text-flag-red font-semibold">
              Chủ đề: {previewResolved.quote?.theme}
            </span>
          </div>
        </div>

        <p className="text-[11px] text-slate-500">
          Quy tắc hiển thị trên Trang chính: <strong>Lịch theo Ngày</strong> (ưu tiên cao nhất) →{' '}
          <strong>Lịch theo Tuần</strong> → <strong>Tự xoay vòng từ Kho chung</strong>. Mọi thay đổi được đồng bộ ngay cho toàn bộ tài khoản chiến sĩ.
        </p>
      </div>

      {/* 2. CÔNG CỤ THÊM / LẬP LỊCH LỜI DẠY (1 LỜI DẠY HOẶC CẢ TUẦN 7 NGÀY) */}
      <div className="ceremonial-card rounded-2xl p-5 border border-amber-200/80 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-amber-100">
          <h3 className="font-bold text-flag-dark text-sm sm:text-base flex items-center gap-2">
            <Quote className="w-4 h-4 text-flag-red" />
            {editingId ? 'Chỉnh sửa Lời Bác Dạy' : 'Công cụ thêm & lập lịch Lời Bác Dạy'}
          </h3>

          <div className="flex items-center gap-1.5 bg-amber-50/90 p-1 rounded-xl border border-amber-200">
            <button
              type="button"
              onClick={() => setMode('single')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                mode === 'single'
                  ? 'bg-flag-red text-white shadow-xs'
                  : 'text-slate-600 hover:text-flag-dark'
              }`}
            >
              <PlusCircle className="w-3.5 h-3.5" /> Thêm 1 lời dạy (Ngày / Tuần)
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setMode('week-planner');
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                mode === 'week-planner'
                  ? 'bg-flag-red text-white shadow-xs'
                  : 'text-slate-600 hover:text-flag-dark'
              }`}
            >
              <CalendarRange className="w-3.5 h-3.5" /> Lập lịch nhanh cả Tuần (T2–CN)
            </button>
          </div>
        </div>

        {/* CHẾ ĐỘ A: THÊM / SỬA 1 LỜI DẠY */}
        {mode === 'single' && (
          <form onSubmit={handleSaveSingle} className="space-y-3.5">
            {/* Chọn phạm vi áp dụng */}
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1.5">
                Phạm vi hiển thị trên Trang chính
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, scheduleType: 'date' }))}
                  className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                    form.scheduleType === 'date'
                      ? 'bg-red-50 border-flag-red text-flag-dark shadow-xs'
                      : 'bg-white border-slate-200 text-slate-600 hover:border-amber-300'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs font-bold">
                    <CalendarDays className="w-4 h-4 text-flag-red" /> Theo từng Ngày cụ thể
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Hiện cố định vào đúng ngày đã chọn
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, scheduleType: 'week' }))}
                  className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                    form.scheduleType === 'week'
                      ? 'bg-blue-50 border-blue-500 text-blue-950 shadow-xs'
                      : 'bg-white border-slate-200 text-slate-600 hover:border-amber-300'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs font-bold">
                    <Calendar className="w-4 h-4 text-blue-600" /> Áp dụng cho cả Tuần
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Lời dạy chủ đề xuyên suốt 1 tuần (T2–CN)
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, scheduleType: 'general' }))}
                  className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                    form.scheduleType === 'general'
                      ? 'bg-amber-50 border-amber-500 text-amber-950 shadow-xs'
                      : 'bg-white border-slate-200 text-slate-600 hover:border-amber-300'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs font-bold">
                    <BookOpen className="w-4 h-4 text-amber-700" /> Kho lời dạy chung
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Tự động xoay vòng cho những ngày không có lịch riêng
                  </p>
                </button>
              </div>
            </div>

            {/* Ô chọn ngày hoặc chọn tuần tương ứng */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {form.scheduleType === 'date' && (
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Chọn ngày hiển thị *
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="date"
                      required
                      value={form.targetDate}
                      onChange={(e) => setForm((f) => ({ ...f, targetDate: e.target.value }))}
                      className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold bg-white outline-none focus:border-flag-red"
                    />
                    <button
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, targetDate: todayKey }))}
                      className="px-2.5 py-2 rounded-xl border border-amber-300 bg-amber-50 text-[11px] font-bold text-amber-900 hover:bg-amber-100 cursor-pointer"
                    >
                      Hôm nay
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setForm((f) => ({ ...f, targetDate: shiftDateKey(todayKey, 1) }))
                      }
                      className="px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-[11px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      Ngày mai
                    </button>
                  </div>
                </div>
              )}

              {form.scheduleType === 'week' && (
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">
                    Chọn tuần áp dụng *
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setForm((f) => ({ ...f, targetWeek: shiftIsoWeekKey(f.targetWeek, -1) }))
                      }
                      className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-amber-50 text-slate-600 cursor-pointer"
                      title="Tuần trước"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <div className="flex-1 px-3 py-2 rounded-xl border border-blue-200 bg-blue-50/70 text-center">
                      <p className="text-xs font-bold text-blue-900">
                        {formatWeekLabel(form.targetWeek)}
                      </p>
                      <p className="text-[10px] text-blue-700">
                        T2 {formWeekDays[0]?.shortDate} – CN {formWeekDays[6]?.shortDate}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setForm((f) => ({ ...f, targetWeek: shiftIsoWeekKey(f.targetWeek, 1) }))
                      }
                      className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-amber-50 text-slate-600 cursor-pointer"
                      title="Tuần sau"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                    {form.targetWeek !== currentWeekKey && (
                      <button
                        type="button"
                        onClick={() => setForm((f) => ({ ...f, targetWeek: currentWeekKey }))}
                        className="px-2.5 py-2 rounded-xl border border-amber-300 bg-amber-50 text-[11px] font-bold text-amber-900 cursor-pointer"
                      >
                        Tuần này
                      </button>
                    )}
                  </div>
                </div>
              )}

              <div className={form.scheduleType === 'general' ? 'sm:col-span-2' : ''}>
                <label className="text-xs font-bold text-slate-700 block mb-1">Chủ đề lời dạy</label>
                <input
                  type="text"
                  value={form.theme}
                  onChange={(e) => setForm((f) => ({ ...f, theme: e.target.value }))}
                  placeholder="VD: Kỷ luật tự giác, Cần Kiệm Liêm Chính..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white outline-none focus:border-flag-red"
                />
              </div>
            </div>

            {/* Gợi ý nhanh chủ đề */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-slate-500 font-medium">Chủ đề gợi ý:</span>
              {THEME_SUGGESTIONS.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, theme: t }))}
                  className={`px-2 py-0.5 rounded-full text-[11px] border transition cursor-pointer ${
                    form.theme === t
                      ? 'bg-flag-red text-white border-flag-red font-semibold'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-amber-300'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                Nội dung Lời Bác dạy *
              </label>
              <textarea
                rows={3}
                required
                value={form.text}
                onChange={(e) => setForm((f) => ({ ...f, text: e.target.value }))}
                placeholder='Nhập nội dung lời dạy của Chủ tịch Hồ Chí Minh (VD: "Thi đua là yêu nước, yêu nước thì phải thi đua...")'
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs sm:text-sm bg-white outline-none focus:border-flag-red leading-relaxed"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                Nguồn trích / Hoàn cảnh ra đời
              </label>
              <input
                type="text"
                value={form.source}
                onChange={(e) => setForm((f) => ({ ...f, source: e.target.value }))}
                placeholder="VD: Lời kêu gọi Thi đua ái quốc (11/6/1948)"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white outline-none focus:border-flag-red"
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
              {editingId && (
                <button
                  type="button"
                  onClick={() => resetForm()}
                  className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Hủy chỉnh sửa
                </button>
              )}
              <button
                type="submit"
                disabled={savingSingle}
                className="px-5 py-2.5 rounded-xl red-gradient text-white text-xs font-bold flex items-center gap-2 shadow cursor-pointer disabled:opacity-60"
              >
                {savingSingle ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                {editingId ? 'Lưu cập nhật Lời dạy' : 'Lưu & Áp dụng Lời Bác dạy'}
              </button>
            </div>
          </form>
        )}

        {/* CHẾ ĐỘ B: LẬP LỊCH NHANH CẢ TUẦN (THỨ 2 → CHỦ NHẬT) */}
        {mode === 'week-planner' && (
          <div className="space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 bg-amber-50/80 border border-amber-200 rounded-xl p-3">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPlannerWeekKey((wk) => shiftIsoWeekKey(wk, -1))}
                  className="p-1.5 rounded-lg bg-white border border-amber-300 hover:bg-amber-100 text-slate-700 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <div className="px-2">
                  <p className="text-xs sm:text-sm font-bold text-flag-dark">
                    {formatWeekLabel(plannerWeekKey)}
                    {plannerWeekKey === currentWeekKey ? ' (Tuần hiện tại)' : ''}
                  </p>
                  <p className="text-[11px] text-slate-600">
                    Từ Thứ Hai {plannerDays[0]?.displayDate} đến Chủ Nhật{' '}
                    {plannerDays[6]?.displayDate}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPlannerWeekKey((wk) => shiftIsoWeekKey(wk, 1))}
                  className="p-1.5 rounded-lg bg-white border border-amber-300 hover:bg-amber-100 text-slate-700 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                {plannerWeekKey !== currentWeekKey && (
                  <button
                    type="button"
                    onClick={() => setPlannerWeekKey(currentWeekKey)}
                    className="px-2.5 py-1 rounded-lg bg-white border border-amber-300 text-[11px] font-bold text-amber-900 hover:bg-amber-100 cursor-pointer"
                  >
                    Về tuần này
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  setMode('single');
                  resetForm({ scheduleType: 'week', targetWeek: plannerWeekKey });
                }}
                className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Calendar className="w-3.5 h-3.5" /> Gán 1 lời dạy chung cho cả tuần này
              </button>
            </div>

            {weeklyQuotesForPlannerWeek.length > 0 && (
              <div className="p-3 rounded-xl bg-blue-50/80 border border-blue-200 text-xs text-blue-900 space-y-1">
                <p className="font-bold flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                  Đang có {weeklyQuotesForPlannerWeek.length} lời dạy chủ đề chung cho{' '}
                  {formatWeekLabel(plannerWeekKey)} (sẽ hiển thị cho các ngày để trống bên dưới):
                </p>
                {weeklyQuotesForPlannerWeek.map((wq) => (
                  <p key={wq.id} className="italic text-[11px] text-blue-800 pl-5">
                    • “{wq.text}” — {wq.source}
                  </p>
                ))}
              </div>
            )}

            <div className="space-y-2.5">
              {plannerDays.map((day) => {
                const draft = weekDrafts[day.dateKey] || {
                  id: null,
                  theme: 'Lời Bác Dạy',
                  text: '',
                  source: 'Lời căn dặn của Chủ tịch Hồ Chí Minh',
                  dirty: false,
                };
                const isToday = day.dateKey === todayKey;
                const hasSaved = Boolean(draft.id);

                return (
                  <div
                    key={day.dateKey}
                    className={`p-3.5 rounded-xl border transition space-y-2 ${
                      isToday
                        ? 'bg-red-50/50 border-flag-red/50'
                        : draft.dirty
                        ? 'bg-amber-50/60 border-amber-300'
                        : 'bg-white border-slate-200'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`px-2.5 py-0.5 rounded-lg text-xs font-bold ${
                            isToday
                              ? 'bg-flag-red text-white'
                              : 'bg-slate-100 text-slate-800'
                          }`}
                        >
                          {day.dayLabel} • {day.displayDate}
                        </span>
                        {isToday && (
                          <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-amber-100 text-amber-900">
                            Hôm nay
                          </span>
                        )}
                        {hasSaved && !draft.dirty && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" /> Đã lên lịch riêng
                          </span>
                        )}
                        {draft.dirty && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-200 text-amber-950">
                            Chưa lưu thay đổi
                          </span>
                        )}
                      </div>

                      <input
                        type="text"
                        value={draft.theme}
                        onChange={(e) =>
                          setWeekDrafts((prev) => ({
                            ...prev,
                            [day.dateKey]: { ...draft, theme: e.target.value, dirty: true },
                          }))
                        }
                        placeholder="Chủ đề ngày..."
                        className="px-2.5 py-1 rounded-lg border border-slate-200 text-[11px] bg-white w-44 outline-none focus:border-flag-red"
                      />
                    </div>

                    <textarea
                      rows={2}
                      value={draft.text}
                      onChange={(e) =>
                        setWeekDrafts((prev) => ({
                          ...prev,
                          [day.dateKey]: { ...draft, text: e.target.value, dirty: true },
                        }))
                      }
                      placeholder={`Nhập Lời Bác dạy riêng cho ${day.dayLabel} (${day.shortDate}) — để trống nếu muốn dùng lịch tuần hoặc xoay vòng tự động...`}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs bg-white outline-none focus:border-flag-red"
                    />

                    <input
                      type="text"
                      value={draft.source}
                      onChange={(e) =>
                        setWeekDrafts((prev) => ({
                          ...prev,
                          [day.dateKey]: { ...draft, source: e.target.value, dirty: true },
                        }))
                      }
                      placeholder="Nguồn trích / hoàn cảnh..."
                      className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-[11px] bg-white outline-none focus:border-flag-red"
                    />
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <span className="text-xs text-slate-600">
                {dirtyPlannerCount > 0
                  ? `Đang có ${dirtyPlannerCount} ngày có thay đổi chờ lưu.`
                  : 'Nhập nội dung vào các ngày cần đặt lịch rồi bấm Lưu.'}
              </span>
              <button
                type="button"
                onClick={handleSaveWeekPlanner}
                disabled={savingBatch || dirtyPlannerCount === 0}
                className="px-5 py-2.5 rounded-xl red-gradient text-white text-xs font-bold flex items-center gap-2 shadow cursor-pointer disabled:opacity-50"
              >
                {savingBatch ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                Lưu lịch {formatWeekLabel(plannerWeekKey)} ({dirtyPlannerCount} ngày)
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 3. DANH SÁCH TOÀN BỘ LỜI BÁC DẠY & LỊCH ĐÃ THIẾT LẬP */}
      <div className="ceremonial-card rounded-2xl p-5 border border-amber-200/80 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="font-bold text-slate-800 text-sm flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-flag-red" />
            Kho Lời Bác Dạy & Lịch phát sóng ({quotes.length} lời dạy)
          </h4>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm nội dung, chủ đề, ngày..."
              className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs outline-none focus:border-flag-red"
            />
          </div>
        </div>

        {/* Bộ lọc nhanh */}
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'all', label: `Tất cả (${quotes.length})` },
            { id: 'date', label: `Theo Ngày (${dateCount})` },
            { id: 'week', label: `Theo Tuần (${weekCount})` },
            { id: 'general', label: `Kho chung (${generalCount})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterType(tab.id)}
              className={`px-3 py-1 rounded-full text-xs font-bold border transition cursor-pointer ${
                filterType === tab.id
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-amber-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {filteredQuotes.length === 0 ? (
          <div className="text-center py-8 text-xs text-slate-500">
            Không có lời Bác dạy nào khớp với bộ lọc hiện tại.
          </div>
        ) : (
          <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
            {filteredQuotes.map((q) => {
              const isShowingToday = q.id === todayResolved.quote?.id;
              const type = q.scheduleType || 'general';

              return (
                <div
                  key={q.id}
                  className={`p-3.5 rounded-xl border flex items-start justify-between gap-3 transition ${
                    isShowingToday
                      ? 'bg-red-50/50 border-flag-red/50 shadow-xs'
                      : 'bg-white border-slate-200'
                  }`}
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {isShowingToday && (
                        <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-flag-red text-white uppercase">
                          Đang phát hôm nay
                        </span>
                      )}
                      {type === 'date' && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                          Lịch ngày: {formatDateKeyVi(q.targetDate)}
                        </span>
                      )}
                      {type === 'week' && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800">
                          Lịch tuần: {formatWeekLabel(q.targetWeek)}
                        </span>
                      )}
                      {type === 'general' && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900">
                          Kho chung (xoay vòng)
                        </span>
                      )}
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                        {q.theme}
                      </span>
                    </div>

                    <p className="text-xs sm:text-[13px] font-serif italic text-slate-900 leading-relaxed">
                      “{q.text}”
                    </p>
                    <p className="text-[11px] text-slate-500">
                      — {q.source}
                      {q.addedBy ? ` • Cập nhật bởi ${q.addedBy}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 flex-shrink-0">
                    <button
                      type="button"
                      onClick={() => handleEditQuote(q)}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-blue-700 hover:bg-blue-50 cursor-pointer transition"
                      title="Chỉnh sửa lời dạy"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteQuote(q)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer transition"
                      title="Xóa lời dạy"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
