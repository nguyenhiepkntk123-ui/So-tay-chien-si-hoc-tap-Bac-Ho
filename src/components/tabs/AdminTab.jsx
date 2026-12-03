import { useState, useEffect, useCallback } from 'react';
import {
  ShieldCheck,
  Users,
  FileText,
  Database,
  RefreshCw,
  Upload,
  Link2,
  PlusCircle,
  Trash2,
  Download,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Loader2,
  Search,
  EyeOff,
  Gift,
  Clock,
  PackageCheck,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Calendar,
  Quote,
  Camera,
} from 'lucide-react';
import { api } from '../../services/api';
import { AdminQuotesManager } from '../admin/AdminQuotesManager';
import { AdminUnitActivitiesManager } from '../admin/AdminUnitActivitiesManager';
import {
  formatWeekLabel,
  getCurrentWeekKey,
  formatDurationCentiseconds,
} from '../../data/quiz';

const EMPTY_QUESTION = {
  q: '',
  options: ['', '', '', ''],
  correct: 0,
  explain: '',
  topic: 'admin-bank',
  pinToCurrentWeek: true,
};

function getCurrentMonthKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function shiftMonthKey(monthKey, delta) {
  const [y, m] = String(monthKey || getCurrentMonthKey()).split('-').map(Number);
  const d = new Date(y, (m || 1) - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function formatMonthLabel(monthKey) {
  const [y, m] = String(monthKey || getCurrentMonthKey()).split('-');
  return `Tháng ${Number(m)} / ${y}`;
}

export function AdminTab({ initialSection = 'ranking', onContentChanged, showToast }) {
  const [section, setSection] = useState(initialSection); // 'ranking' | 'quotes' | 'gifts' | 'stories' | 'questions'

  useEffect(() => {
    if (initialSection) setSection(initialSection);
  }, [initialSection]);
  const [weekKey] = useState(getCurrentWeekKey());
  const [monthKey, setMonthKey] = useState(getCurrentMonthKey);
  const [periodMode, setPeriodMode] = useState('weekly'); // 'weekly' | 'monthly'
  const [expandedWeeks, setExpandedWeeks] = useState(() => ({ [getCurrentWeekKey()]: true }));
  const [monthlyExpanded, setMonthlyExpanded] = useState(true);
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);

  // Filters for Weekly Ranking & Gifts
  const [tierFilter, setTierFilter] = useState('all'); // 'all' | 'good' | 'average' | 'under10'
  const [accountSearch, setAccountSearch] = useState('');
  const [giftFilter, setGiftFilter] = useState('all'); // 'all' | 'pending' | 'delivered'
  const [updatingGiftId, setUpdatingGiftId] = useState(null);

  // Google Docs / DOCX import state
  const [gdocsUrl, setGdocsUrl] = useState('');
  const [importingDoc, setImportingDoc] = useState(false);
  const [storyDraft, setStoryDraft] = useState({
    title: '',
    category: 'Chuyện từ Google Docs',
    duration: '2 phút nghe',
    summary: '',
    lesson: '',
    content: '',
    sourceType: 'manual',
    sourceUrl: '',
    sourceFileName: '',
  });
  const [storyQuestionsDraft, setStoryQuestionsDraft] = useState([]);
  const [savingStory, setSavingStory] = useState(false);

  // Question Bank form state
  const [qForm, setQForm] = useState(EMPTY_QUESTION);
  const [savingQuestion, setSavingQuestion] = useState(false);
  const [rebuildingWeek, setRebuildingWeek] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getAdminDashboard(weekKey, monthKey);
      setDashboard(data);
    } catch (err) {
      showToast(err?.message || 'Không tải được dữ liệu quản trị.', 'error');
    } finally {
      setLoading(false);
    }
  }, [weekKey, monthKey, showToast]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  // Import from Google Docs URL
  const handleImportGoogleDocs = async (e) => {
    e.preventDefault();
    if (!gdocsUrl.trim()) return;
    setImportingDoc(true);
    try {
      const res = await api.importGoogleDoc(gdocsUrl.trim());
      setStoryDraft(res.story);
      setStoryQuestionsDraft(res.draftQuestions || []);
      showToast(
        'Đã đọc xong văn bản từ Google Docs và gợi ý sẵn 2 câu hỏi kiểm tra!',
        'success'
      );
    } catch (err) {
      showToast(err?.message || 'Không đọc được link Google Docs.', 'error');
    } finally {
      setImportingDoc(false);
    }
  };

  // Import from .docx file upload (exported from Google Docs or MS Word)
  const handleUploadDocx = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.docx')) {
      showToast('Vui lòng chọn tệp định dạng .docx (xuất từ Google Docs hoặc Word).', 'error');
      return;
    }

    setImportingDoc(true);
    try {
      const base64 = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Không đọc được tệp từ máy tính.'));
        reader.readAsDataURL(file);
      });

      const res = await api.importDocxFile(base64, file.name);
      setStoryDraft(res.story);
      setStoryQuestionsDraft(res.draftQuestions || []);
      showToast(
        `Đã trích xuất văn bản từ "${file.name}" và tạo sẵn 2 câu hỏi đi kèm!`,
        'success'
      );
    } catch (err) {
      showToast(err?.message || 'Lỗi đọc tệp .docx.', 'error');
    } finally {
      setImportingDoc(false);
      e.target.value = '';
    }
  };

  const handleSaveStory = async (e) => {
    e.preventDefault();
    if (!storyDraft.title.trim() || !storyDraft.content.trim()) {
      showToast('Vui lòng nhập tiêu đề và nội dung câu chuyện.', 'error');
      return;
    }
    setSavingStory(true);
    try {
      const validQuestions = storyQuestionsDraft.filter(
        (q) => q.q.trim() && q.options.every((o) => o.trim())
      );
      const res = await api.saveStoryWithQuestions(storyDraft, validQuestions);
      showToast(
        `Đã lưu câu chuyện "${res.story.title}" và bổ sung ${res.addedQuestions.length} câu hỏi vào bộ 20 câu tuần này!`,
        'success'
      );
      setStoryDraft({
        title: '',
        category: 'Chuyện từ Google Docs',
        duration: '2 phút nghe',
        summary: '',
        lesson: '',
        content: '',
        sourceType: 'manual',
        sourceUrl: '',
        sourceFileName: '',
      });
      setStoryQuestionsDraft([]);
      setGdocsUrl('');
      await loadDashboard();
      if (onContentChanged) onContentChanged();
    } catch (err) {
      showToast(err?.message || 'Không lưu được câu chuyện.', 'error');
    } finally {
      setSavingStory(false);
    }
  };

  const handleDeleteStory = async (storyId) => {
    try {
      await api.deleteStory(storyId);
      showToast('Đã xóa câu chuyện khỏi kho.', 'info');
      await loadDashboard();
      if (onContentChanged) onContentChanged();
    } catch (err) {
      showToast(err?.message || 'Lỗi xóa câu chuyện.', 'error');
    }
  };

  const handleAddQuestion = async (e) => {
    e.preventDefault();
    if (!qForm.q.trim() || qForm.options.some((o) => !o.trim())) {
      showToast('Vui lòng nhập đầy đủ câu hỏi và 4 đáp án A, B, C, D.', 'error');
      return;
    }
    setSavingQuestion(true);
    try {
      await api.addQuestion({
        ...qForm,
        source: 'admin-bank',
      });
      showToast('Đã thêm câu hỏi vào Ngân hàng câu hỏi của Quản lý!', 'success');
      setQForm(EMPTY_QUESTION);
      await loadDashboard();
      if (onContentChanged) onContentChanged();
    } catch (err) {
      showToast(err?.message || 'Không thể thêm câu hỏi.', 'error');
    } finally {
      setSavingQuestion(false);
    }
  };

  const handleDeleteQuestion = async (questionId) => {
    try {
      await api.deleteQuestion(questionId);
      showToast('Đã xóa câu hỏi khỏi ngân hàng.', 'info');
      await loadDashboard();
      if (onContentChanged) onContentChanged();
    } catch (err) {
      showToast(err?.message || 'Không thể xóa câu hỏi.', 'error');
    }
  };

  const handleRebuildWeekly = async () => {
    setRebuildingWeek(true);
    try {
      await api.rebuildWeeklyQuiz(weekKey);
      showToast(
        'Đã tổng hợp lại bộ 20 câu hỏi tuần này (ưu tiên câu từ chuyện DOCX + Ngân hàng Quản lý + ngẫu nhiên)!',
        'success'
      );
      await loadDashboard();
      if (onContentChanged) onContentChanged();
    } catch (err) {
      showToast(err?.message || 'Không thể làm mới đề tuần.', 'error');
    } finally {
      setRebuildingWeek(false);
    }
  };

  const handleExportWeekCsv = (targetWeekKey, rankingRows) => {
    const rowsData = rankingRows || dashboard?.weeklyRanking || [];
    const headers = [
      'Hạng',
      'Tài khoản',
      'Cấp bậc',
      'Họ và tên',
      'Đơn vị',
      'Số câu đã làm (/20)',
      'Số câu đúng (/20)',
      'Điểm tuần (/100)',
      'Thời gian làm bài',
      'Phân loại',
      'Tổng điểm tích lũy',
      'Ngày điểm danh',
      'Chuyện đã nghe',
      'Nhật ký',
      'Quà đã đổi',
    ];
    const rows = rowsData.map((row, idx) => [
      idx + 1,
      row.username,
      row.profile.rank,
      row.profile.name,
      row.profile.unit,
      row.answeredCount,
      row.correctCount,
      row.weeklyScore,
      row.durationMs != null ? formatDurationCentiseconds(row.durationMs) : 'Chưa nộp',
      row.tierLabel,
      row.totalEarnedPoints,
      row.checkedInDays,
      row.listenedStoriesCount,
      row.journalCount,
      (row.redemptions || [])
        .map(
          (r) =>
            `${r.rewardName} (${r.code} - ${
              r.status === 'delivered' ? 'Đã trao' : 'Chờ phát'
            })`
        )
        .join(' | ') || 'Chưa đổi',
    ]);

    const csv =
      '\uFEFF' +
      [headers, ...rows]
        .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
        .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `xep-hang-thi-dua-${targetWeekKey || weekKey}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Đã xuất báo cáo ${formatWeekLabel(targetWeekKey || weekKey)} (.csv)!`, 'success');
  };

  const handleExportMonthlyCsv = () => {
    if (!dashboard) return;
    const headers = [
      'Hạng',
      'Tài khoản',
      'Cấp bậc',
      'Họ và tên',
      'Đơn vị',
      'Tổng điểm tháng',
      'Điểm đố vui tháng',
      'Số câu đúng trong tháng',
      'Số tuần đã thi',
      'Số ngày đã học trong tháng',
      'Phân loại tháng',
    ];
    const rows = (dashboard.monthlyRanking || []).map((row, idx) => [
      idx + 1,
      row.username,
      row.profile.rank,
      row.profile.name,
      row.profile.unit,
      row.monthTotalScore,
      row.monthQuizScore,
      row.monthQuizCorrect,
      `${row.weeksParticipated}/${row.totalWeeksInMonth}`,
      row.monthStudiedDays,
      row.tierLabel,
    ]);

    const csv =
      '\uFEFF' +
      [headers, ...rows]
        .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
        .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tong-hop-thi-dua-${monthKey}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Đã xuất bảng tổng hợp ${formatMonthLabel(monthKey)} (.csv)!`, 'success');
  };

  const handleToggleGiftDelivered = async (giftItem) => {
    setUpdatingGiftId(giftItem.id);
    const nextStatus = giftItem.status === 'delivered' ? 'pending' : 'delivered';
    try {
      await api.updateRedemptionStatus(giftItem.userId, giftItem.id, nextStatus);
      showToast(
        nextStatus === 'delivered'
          ? `Đã xác nhận trao quà "${giftItem.rewardName}" cho ${giftItem.profile.rank} ${giftItem.profile.name}!`
          : `Đã chuyển lại trạng thái "Chờ phát" cho mã ${giftItem.code}.`,
        nextStatus === 'delivered' ? 'success' : 'info'
      );
      await loadDashboard();
    } catch (err) {
      showToast(err?.message || 'Không thể cập nhật trạng thái phát quà.', 'error');
    } finally {
      setUpdatingGiftId(null);
    }
  };

  const handleExportGiftsCsv = () => {
    if (!dashboard) return;
    const headers = [
      'STT',
      'Cấp bậc',
      'Họ và tên',
      'Tài khoản',
      'Đơn vị',
      'Phần thưởng đã chọn',
      'Điểm đổi',
      'Mã xác nhận',
      'Thời gian đổi',
      'Trạng thái phát quà',
    ];
    const rows = (dashboard.allRedemptions || []).map((g, idx) => [
      idx + 1,
      g.profile.rank,
      g.profile.name,
      g.username,
      g.profile.unit,
      g.rewardName,
      g.cost,
      g.code,
      new Date(g.redeemedAt).toLocaleString('vi-VN'),
      g.status === 'delivered' ? 'Đã trao quà' : 'Chờ chuẩn bị & phát',
    ]);

    const csv =
      '\uFEFF' +
      [headers, ...rows]
        .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
        .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `danh-sach-phat-qua-${weekKey}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Đã xuất Danh sách chuẩn bị & phát quà trước tập thể (.csv)!', 'success');
  };

  const filteredRedemptions = (dashboard?.allRedemptions || []).filter((g) => {
    if (giftFilter !== 'all' && g.status !== giftFilter) return false;
    return true;
  });

  const filterAccountRow = (acc) => {
    if (tierFilter !== 'all' && acc.tier !== tierFilter) return false;
    const q = accountSearch.toLowerCase().trim();
    if (!q) return true;
    return (
      acc.profile.name.toLowerCase().includes(q) ||
      acc.username.toLowerCase().includes(q) ||
      acc.profile.unit.toLowerCase().includes(q)
    );
  };

  const toggleWeekAccordion = (wk) => {
    setExpandedWeeks((prev) => ({ ...prev, [wk]: !prev[wk] }));
  };

  const expandOrCollapseAllWeeks = (expand) => {
    const next = {};
    for (const w of dashboard?.weeksInMonth || []) {
      next[w.weekKey] = expand;
    }
    setExpandedWeeks(next);
  };

  const filteredMonthlyRanking = (dashboard?.monthlyRanking || []).filter(filterAccountRow);

  const weeklySetIdSet = new Set(dashboard?.weeklyQuestionIds || []);

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Header Quản lý điều hành */}
      <div className="army-gradient text-white rounded-2xl p-5 border border-army-light/50 shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-flag-yellow bg-white/10 px-2.5 py-0.5 rounded-full mb-1.5">
              <ShieldCheck className="w-3.5 h-3.5" /> Trung tâm Quản lý & Điều hành
            </span>
            <h2 className="font-display font-bold text-lg sm:text-xl text-white">
              Theo dõi Tài khoản, Nội dung Google Docs/DOCX & Thi Đua Tuần
            </h2>
            <p className="text-xs text-slate-200 mt-1 flex items-center gap-1.5">
              <EyeOff className="w-3.5 h-3.5 text-amber-300 flex-shrink-0" />
              Bảng xếp hạng thi đua chỉ hiển thị cho Quản lý điều hành — tài khoản chiến sĩ không xem được bảng xếp hạng.
            </p>
          </div>
          <button
            onClick={loadDashboard}
            className="px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Làm mới
          </button>
        </div>

        {/* Điều hướng 6 phân hệ quản trị */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 mt-4">
          <button
            onClick={() => setSection('ranking')}
            className={`px-3 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
              section === 'ranking'
                ? 'bg-flag-yellow text-flag-dark shadow'
                : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <Users className="w-4 h-4 flex-shrink-0" /> Tài khoản & Xếp hạng
          </button>
          <button
            onClick={() => setSection('quotes')}
            className={`px-3 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
              section === 'quotes'
                ? 'bg-flag-yellow text-flag-dark shadow'
                : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <Quote className="w-4 h-4 flex-shrink-0" />
            <span>Lời Bác Dạy</span>
            {(dashboard?.summary?.scheduledQuotesCount || 0) > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-extrabold leading-none">
                {dashboard.summary.scheduledQuotesCount}
              </span>
            )}
          </button>
          <button
            onClick={() => setSection('activities')}
            className={`px-3 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
              section === 'activities'
                ? 'bg-flag-yellow text-flag-dark shadow'
                : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <Camera className="w-4 h-4 flex-shrink-0" />
            <span>Ảnh Hoạt Động</span>
            {(dashboard?.summary?.totalUnitActivities || 0) > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-white/20 text-current text-[10px] font-extrabold leading-none">
                {dashboard.summary.totalUnitActivities}
              </span>
            )}
          </button>
          <button
            onClick={() => setSection('gifts')}
            className={`px-3 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
              section === 'gifts'
                ? 'bg-flag-yellow text-flag-dark shadow'
                : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <Gift className="w-4 h-4 flex-shrink-0" />
            <span>Quản lý Đổi Quà</span>
            {(dashboard?.summary?.pendingRedemptionsCount || 0) > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-extrabold leading-none">
                {dashboard.summary.pendingRedemptionsCount}
              </span>
            )}
          </button>
          <button
            onClick={() => setSection('stories')}
            className={`px-3 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
              section === 'stories'
                ? 'bg-flag-yellow text-flag-dark shadow'
                : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <FileText className="w-4 h-4 flex-shrink-0" /> Chuyện Docs / DOCX
          </button>
          <button
            onClick={() => setSection('questions')}
            className={`px-3 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
              section === 'questions'
                ? 'bg-flag-yellow text-flag-dark shadow'
                : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <Database className="w-4 h-4 flex-shrink-0" /> Ngân hàng 20 câu
          </button>
        </div>
      </div>

      {loading && !dashboard ? (
        <div className="ceremonial-card rounded-2xl p-10 text-center text-xs text-slate-500 flex flex-col items-center gap-2">
          <Loader2 className="w-6 h-6 animate-spin text-flag-red" />
          Đang tải dữ liệu quản lý điều hành...
        </div>
      ) : (
        <>
          {/* ================= SECTION 1: TÀI KHOẢN & XẾP HẠNG TUẦN ================= */}
          {section === 'ranking' && dashboard && (
            <div className="space-y-4">
              {/* Thống kê tổng quan */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-white rounded-xl p-3.5 border border-slate-200 shadow-xs">
                  <p className="text-[11px] font-semibold text-slate-500">Tổng tài khoản tham gia</p>
                  <p className="text-2xl font-bold text-slate-900 mt-1">
                    {dashboard.summary.totalAccounts}
                  </p>
                  <p className="text-[10px] text-slate-500 mt-0.5">
                    Gồm {dashboard.summary.soldierAccounts} chiến sĩ
                  </p>
                </div>

                <div className="bg-emerald-50 rounded-xl p-3.5 border border-emerald-300 shadow-xs">
                  <p className="text-[11px] font-bold text-emerald-800">Trả lời tốt (≥16 câu)</p>
                  <p className="text-2xl font-bold text-emerald-700 mt-1">
                    {dashboard.summary.goodCount}
                  </p>
                  <p className="text-[10px] text-emerald-700 mt-0.5">Tô màu xanh nổi bật</p>
                </div>

                <div className="bg-amber-50 rounded-xl p-3.5 border border-amber-300 shadow-xs">
                  <p className="text-[11px] font-bold text-amber-800">Đạt yêu cầu (10–15 câu)</p>
                  <p className="text-2xl font-bold text-amber-700 mt-1">
                    {dashboard.summary.averageCount}
                  </p>
                  <p className="text-[10px] text-amber-700 mt-0.5">Tô màu vàng hổ phách</p>
                </div>

                <div className="bg-red-50 rounded-xl p-3.5 border border-red-300 shadow-xs">
                  <p className="text-[11px] font-bold text-red-800">Dưới 10 câu (Cần nhắc)</p>
                  <p className="text-2xl font-bold text-red-700 mt-1">
                    {dashboard.summary.under10Count}
                  </p>
                  <p className="text-[10px] text-red-700 mt-0.5">Tô màu đỏ cảnh báo</p>
                </div>
              </div>

              {/* Bảng quản lý điều hành phân tách theo Tuần & Tháng (có thu gọn/mở rộng, xếp điểm cao -> thấp) */}
              <div className="ceremonial-card rounded-2xl p-5 border border-amber-200/90 space-y-4">
                {/* Thanh chọn Tháng & chuyển chế độ Theo Tuần / Theo Tháng */}
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-amber-100">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex items-center gap-1 bg-amber-50 border border-amber-300 rounded-xl p-1">
                      <button
                        type="button"
                        onClick={() => setMonthKey((m) => shiftMonthKey(m, -1))}
                        className="p-1.5 rounded-lg hover:bg-white text-flag-dark transition cursor-pointer"
                        title="Tháng trước"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <span className="px-2.5 text-xs sm:text-sm font-extrabold text-flag-dark inline-flex items-center gap-1.5">
                        <Calendar className="w-4 h-4 text-flag-red" />
                        {formatMonthLabel(monthKey)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setMonthKey((m) => shiftMonthKey(m, 1))}
                        className="p-1.5 rounded-lg hover:bg-white text-flag-dark transition cursor-pointer"
                        title="Tháng sau"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="inline-flex items-center bg-slate-100 p-1 rounded-xl">
                      <button
                        type="button"
                        onClick={() => setPeriodMode('weekly')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                          periodMode === 'weekly'
                            ? 'bg-white text-flag-red shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Theo từng Tuần ({(dashboard.weeksInMonth || []).length} tuần)
                      </button>
                      <button
                        type="button"
                        onClick={() => setPeriodMode('monthly')}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                          periodMode === 'monthly'
                            ? 'bg-white text-flag-red shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        Tổng hợp Theo Tháng
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {periodMode === 'weekly' ? (
                      <>
                        <button
                          type="button"
                          onClick={() => expandOrCollapseAllWeeks(true)}
                          className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-amber-50 border border-slate-200 text-[11px] font-bold text-slate-700 cursor-pointer"
                        >
                          Mở tất cả
                        </button>
                        <button
                          type="button"
                          onClick={() => expandOrCollapseAllWeeks(false)}
                          className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-amber-50 border border-slate-200 text-[11px] font-bold text-slate-700 cursor-pointer"
                        >
                          Thu gọn tất cả
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={handleExportMonthlyCsv}
                        className="px-3.5 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-flag-dark border border-amber-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" /> Xuất Excel Tháng (.csv)
                      </button>
                    )}
                  </div>
                </div>

                {/* Bộ lọc màu & tìm kiếm */}
                <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3 border-b border-amber-100">
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { id: 'all', label: 'Tất cả', cls: 'bg-slate-800 text-white' },
                      { id: 'good', label: '🟢 Trả lời tốt (≥16 câu)', cls: 'bg-emerald-600 text-white' },
                      { id: 'average', label: '🟡 Đạt (10–15 câu)', cls: 'bg-amber-500 text-white' },
                      { id: 'under10', label: '🔴 Dưới 10 câu', cls: 'bg-red-600 text-white' },
                    ].map((f) => (
                      <button
                        key={f.id}
                        onClick={() => setTierFilter(f.id)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition cursor-pointer ${
                          tierFilter === f.id
                            ? `${f.cls} border-transparent`
                            : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>

                  <div className="relative w-full sm:w-56">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={accountSearch}
                      onChange={(e) => setAccountSearch(e.target.value)}
                      placeholder="Tìm tên, tài khoản, đơn vị..."
                      className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-flag-red"
                    />
                  </div>
                </div>

                {/* CHẾ ĐỘ 1: THU GỌN THEO TỪNG TUẦN TRONG THÁNG (Sắp xếp điểm Cao → Thấp) */}
                {periodMode === 'weekly' && (
                  <div className="space-y-3">
                    {(dashboard.weeksInMonth || []).map((wkBlock) => {
                      const isOpen = Boolean(expandedWeeks[wkBlock.weekKey]);
                      const rows = wkBlock.ranking.filter(filterAccountRow);

                      return (
                        <div
                          key={wkBlock.weekKey}
                          className={`rounded-2xl border overflow-hidden transition ${
                            wkBlock.isCurrentWeek
                              ? 'border-flag-gold bg-amber-50/30 shadow-xs'
                              : 'border-slate-200 bg-white'
                          }`}
                        >
                          {/* Thanh tiêu đề từng tuần — bấm để mở rộng / thu gọn */}
                          <div
                            onClick={() => toggleWeekAccordion(wkBlock.weekKey)}
                            role="button"
                            tabIndex={0}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                toggleWeekAccordion(wkBlock.weekKey);
                              }
                            }}
                            className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 hover:bg-amber-50/70 transition cursor-pointer select-none"
                          >
                            <div className="flex flex-wrap items-center gap-2">
                              {isOpen ? (
                                <ChevronUp className="w-4 h-4 text-flag-red flex-shrink-0" />
                              ) : (
                                <ChevronDown className="w-4 h-4 text-slate-500 flex-shrink-0" />
                              )}
                              <span className="font-bold text-sm text-flag-dark">
                                Tuần {wkBlock.indexInMonth} ({formatWeekLabel(wkBlock.weekKey)})
                              </span>
                              <span className="text-[11px] font-medium text-slate-500 bg-white px-2 py-0.5 rounded-md border border-slate-200">
                                {wkBlock.dateRange}
                              </span>
                              {wkBlock.isCurrentWeek && (
                                <span className="text-[10px] font-extrabold bg-flag-red text-white px-2 py-0.5 rounded-full">
                                  Tuần hiện tại
                                </span>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                              <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                                🟢 {wkBlock.stats.goodCount}
                              </span>
                              <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                                🟡 {wkBlock.stats.averageCount}
                              </span>
                              <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-800">
                                🔴 {wkBlock.stats.under10Count}
                              </span>
                              <span className="px-2 py-0.5 rounded-md bg-white border border-amber-300 text-flag-dark">
                                Cao nhất: {wkBlock.stats.topScore}/100đ
                              </span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleExportWeekCsv(wkBlock.weekKey, wkBlock.ranking);
                                }}
                                title="Xuất Excel riêng tuần này"
                                className="p-1.5 rounded-lg bg-white hover:bg-amber-100 border border-amber-200 text-flag-dark cursor-pointer"
                              >
                                <Download className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {/* Nội dung danh sách chiến sĩ của tuần (đã sắp xếp từ điểm cao nhất -> thấp nhất) */}
                          {isOpen && (
                            <div className="px-4 pb-4 pt-2 border-t border-amber-100 space-y-2.5 bg-[#FFFDF9] animate-fade-in">
                              {rows.length === 0 ? (
                                <p className="text-center py-4 text-xs text-slate-500">
                                  Không có tài khoản nào khớp bộ lọc trong tuần này.
                                </p>
                              ) : (
                                rows.map((acc, idx) => {
                                  const rowTheme =
                                    acc.tier === 'under10'
                                      ? 'bg-red-50/90 border-red-300 border-l-4 border-l-red-600'
                                      : acc.tier === 'good'
                                      ? 'bg-emerald-50/90 border-emerald-300 border-l-4 border-l-emerald-600'
                                      : 'bg-amber-50/85 border-amber-300 border-l-4 border-l-amber-500';

                                  const badgeTheme =
                                    acc.tier === 'under10'
                                      ? 'bg-red-600 text-white'
                                      : acc.tier === 'good'
                                      ? 'bg-emerald-700 text-white'
                                      : 'bg-amber-500 text-white';

                                  return (
                                    <div
                                      key={acc.id}
                                      className={`p-3.5 rounded-xl border transition flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${rowTheme}`}
                                    >
                                      <div className="flex items-start gap-3 min-w-0">
                                        <div className="w-8 h-8 rounded-lg bg-white/90 border border-slate-200 flex items-center justify-center font-bold text-sm text-slate-800 flex-shrink-0 shadow-2xs">
                                          #{idx + 1}
                                        </div>
                                        <div className="min-w-0">
                                          <div className="flex flex-wrap items-center gap-1.5">
                                            <p className="font-bold text-sm text-slate-900">
                                              {acc.profile.rank} {acc.profile.name}
                                            </p>
                                            <span className="font-mono text-[10px] bg-white/80 px-1.5 py-0.5 rounded border border-slate-200 text-slate-600">
                                              @{acc.username}
                                            </span>
                                          </div>
                                          <p className="text-[11px] text-slate-600 mt-0.5">
                                            {acc.profile.unit} • Điểm danh: {acc.checkedInDays} ngày • Nghe: {acc.listenedStoriesCount} chuyện • Nhật ký: {acc.journalCount}
                                          </p>
                                          <p className="text-[10px] text-slate-500 mt-0.5">
                                            Hoạt động gần nhất: {new Date(acc.lastActiveAt).toLocaleString('vi-VN')}
                                          </p>
                                          {Array.isArray(acc.redemptions) && acc.redemptions.length > 0 && (
                                            <div className="mt-1.5 flex flex-wrap gap-1.5">
                                              {acc.redemptions.map((g) => (
                                                <button
                                                  key={g.id}
                                                  type="button"
                                                  onClick={() => setSection('gifts')}
                                                  title="Nhấn để sang mục Quản lý Đổi Quà & xác nhận phát quà"
                                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border transition cursor-pointer ${
                                                    g.status === 'delivered'
                                                      ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                                                      : 'bg-amber-100 text-amber-950 border-amber-400 hover:bg-amber-200'
                                                  }`}
                                                >
                                                  <Gift className="w-3 h-3" />
                                                  {g.rewardName} ({g.code} •{' '}
                                                  {g.status === 'delivered' ? 'Đã trao' : 'Chờ phát'})
                                                </button>
                                              ))}
                                            </div>
                                          )}
                                        </div>
                                      </div>

                                      <div className="flex flex-wrap sm:flex-col items-center sm:items-end justify-between gap-1.5 flex-shrink-0">
                                        <span
                                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${badgeTheme}`}
                                        >
                                          {acc.tier === 'under10' ? (
                                            <AlertTriangle className="w-3 h-3" />
                                          ) : (
                                            <CheckCircle2 className="w-3 h-3" />
                                          )}
                                          {acc.tierLabel}
                                        </span>

                                        <div className="flex flex-wrap items-center gap-1.5 text-xs">
                                          <span className="bg-white/90 px-2 py-0.5 rounded-md border border-slate-200 font-semibold text-slate-700">
                                            Làm: <strong>{acc.answeredCount}/20</strong> • Đúng:{' '}
                                            <strong>{acc.correctCount}/20</strong>
                                            {acc.durationMs != null && (
                                              <> • {formatDurationCentiseconds(acc.durationMs)}</>
                                            )}
                                          </span>
                                          {acc.tabSwitchCount > 0 && (
                                            <span className="bg-red-100 text-red-800 border border-red-300 px-2 py-0.5 rounded-md font-bold text-[10px]">
                                              ⚠ Rời tab: {acc.tabSwitchCount} lần
                                            </span>
                                          )}
                                          <span className="bg-white px-2.5 py-0.5 rounded-md border border-flag-gold font-extrabold text-flag-red tabular-nums">
                                            {acc.weeklyScore}/100đ
                                          </span>
                                        </div>
                                      </div>
                                    </div>
                                  );
                                })
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* CHẾ ĐỘ 2: TỔNG HỢP THEO THÁNG (Có nút Thu gọn / Mở rộng, xếp từ điểm cao nhất → thấp nhất) */}
                {periodMode === 'monthly' && (
                  <div className="rounded-2xl border border-flag-gold/80 overflow-hidden bg-white">
                    <div
                      onClick={() => setMonthlyExpanded((v) => !v)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setMonthlyExpanded((v) => !v);
                        }
                      }}
                      className="px-4 py-3 bg-amber-50/70 flex flex-wrap items-center justify-between gap-2 cursor-pointer select-none"
                    >
                      <div className="flex items-center gap-2">
                        {monthlyExpanded ? (
                          <ChevronUp className="w-4 h-4 text-flag-red" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-slate-500" />
                        )}
                        <h3 className="font-bold text-sm text-flag-dark">
                          Bảng Tổng Hợp Thi Đua {formatMonthLabel(monthKey)} (Cao nhất → Thấp nhất)
                        </h3>
                      </div>
                      <span className="text-xs font-semibold text-slate-600">
                        {filteredMonthlyRanking.length} chiến sĩ • {(dashboard.weeksInMonth || []).length} tuần trong tháng
                      </span>
                    </div>

                    {monthlyExpanded && (
                      <div className="p-4 space-y-2.5 animate-fade-in">
                        {filteredMonthlyRanking.length === 0 ? (
                          <p className="text-center py-6 text-xs text-slate-500">
                            Không có tài khoản nào khớp bộ lọc trong tháng này.
                          </p>
                        ) : (
                          filteredMonthlyRanking.map((acc, idx) => {
                            const rowTheme =
                              acc.tier === 'under10'
                                ? 'bg-red-50/90 border-red-300 border-l-4 border-l-red-600'
                                : acc.tier === 'good'
                                ? 'bg-emerald-50/90 border-emerald-300 border-l-4 border-l-emerald-600'
                                : 'bg-amber-50/85 border-amber-300 border-l-4 border-l-amber-500';

                            const badgeTheme =
                              acc.tier === 'under10'
                                ? 'bg-red-600 text-white'
                                : acc.tier === 'good'
                                ? 'bg-emerald-700 text-white'
                                : 'bg-amber-500 text-white';

                            return (
                              <div
                                key={acc.id}
                                className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${rowTheme}`}
                              >
                                <div className="flex items-start gap-3 min-w-0">
                                  <div className="w-8 h-8 rounded-lg bg-white/90 border border-slate-200 flex items-center justify-center font-bold text-sm text-slate-800 flex-shrink-0">
                                    #{idx + 1}
                                  </div>
                                  <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <p className="font-bold text-sm text-slate-900">
                                        {acc.profile.rank} {acc.profile.name}
                                      </p>
                                      <span className="font-mono text-[10px] bg-white/80 px-1.5 py-0.5 rounded border border-slate-200 text-slate-600">
                                        @{acc.username}
                                      </span>
                                    </div>
                                    <p className="text-[11px] text-slate-600 mt-0.5">
                                      {acc.profile.unit} • Đã thi:{' '}
                                      <strong>
                                        {acc.weeksParticipated}/{acc.totalWeeksInMonth} tuần
                                      </strong>{' '}
                                      • Đúng tháng: <strong>{acc.monthQuizCorrect} câu</strong> • Học trong tháng:{' '}
                                      <strong>{acc.monthStudiedDays} ngày</strong>
                                    </p>
                                  </div>
                                </div>

                                <div className="flex flex-wrap sm:flex-col items-center sm:items-end justify-between gap-1.5 flex-shrink-0">
                                  <span
                                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${badgeTheme}`}
                                  >
                                    {acc.tierLabel}
                                  </span>
                                  <div className="flex items-center gap-1.5 text-xs">
                                    <span className="bg-white/90 px-2 py-0.5 rounded-md border border-slate-200 font-semibold text-slate-700">
                                      Đố vui: <strong>{acc.monthQuizScore}đ</strong>
                                    </span>
                                    <span className="bg-white px-2.5 py-0.5 rounded-md border border-flag-gold font-extrabold text-flag-red tabular-nums">
                                      Tổng tháng: {acc.monthTotalScore}đ
                                    </span>
                                  </div>
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ================= SECTION 1.5: QUẢN LÝ ĐỔI QUÀ & CHUẨN BỊ PHÁT QUÀ ================= */}
          {section === 'gifts' && dashboard && (
            <div className="space-y-4">
              {/* Tổng hợp số lượng quà cần chuẩn bị trước tập thể */}
              <div className="ceremonial-card rounded-2xl p-5 border border-amber-200/90 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-flag-dark text-base flex items-center gap-2">
                      <Gift className="w-5 h-5 text-flag-red" /> Tổng Hợp Quà Cần Chuẩn Bị Phát Trước Tập Thể
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Tự động thống kê số lượng từng loại phần thưởng chiến sĩ đã chọn đổi (đang chờ phát).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleExportGiftsCsv}
                    disabled={(dashboard.allRedemptions || []).length === 0}
                    className="px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-flag-dark border border-amber-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                  >
                    <Download className="w-3.5 h-3.5" /> Xuất DS Phát Quà (.csv)
                  </button>
                </div>

                {(dashboard.pendingGiftSummary || []).length === 0 ? (
                  <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs text-emerald-800 font-medium flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                    Hiện không có phần quà nào đang tồn đọng chờ chuẩn bị.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {dashboard.pendingGiftSummary.map((item) => (
                      <div
                        key={item.rewardName}
                        className="p-3.5 rounded-xl bg-amber-50/80 border border-amber-300 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 truncate">
                            {item.rewardName}
                          </p>
                          <p className="text-[11px] text-amber-900 mt-0.5">
                            Cần chuẩn bị phát trước đơn vị
                          </p>
                        </div>
                        <span className="px-3 py-1 rounded-xl red-gradient text-flag-yellow font-extrabold text-sm flex-shrink-0 shadow-xs">
                          ×{item.count}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Danh sách chi tiết từng yêu cầu đổi quà của chiến sĩ */}
              <div className="ceremonial-card rounded-2xl p-5 border border-amber-200/90 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-amber-100">
                  <h4 className="font-bold text-slate-900 text-sm">
                    Danh sách chiến sĩ đã đổi quà ({(dashboard.allRedemptions || []).length} lượt)
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { id: 'all', label: `Tất cả (${(dashboard.allRedemptions || []).length})` },
                      {
                        id: 'pending',
                        label: `⏳ Chờ phát (${dashboard.summary.pendingRedemptionsCount || 0})`,
                      },
                      {
                        id: 'delivered',
                        label: `✅ Đã trao (${dashboard.summary.deliveredRedemptionsCount || 0})`,
                      },
                    ].map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setGiftFilter(f.id)}
                        className={`px-3 py-1 rounded-full text-[11px] font-bold border transition cursor-pointer ${
                          giftFilter === f.id
                            ? 'bg-flag-red text-white border-flag-red'
                            : 'bg-white text-slate-600 border-slate-200 hover:border-flag-gold'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                {filteredRedemptions.length === 0 ? (
                  <p className="text-center py-8 text-xs text-slate-500">
                    Chưa có lượt đổi quà nào trong mục này.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {filteredRedemptions.map((g) => {
                      const isDelivered = g.status === 'delivered';
                      const isBusy = updatingGiftId === g.id;
                      return (
                        <div
                          key={g.id}
                          className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition ${
                            isDelivered
                              ? 'bg-emerald-50/70 border-emerald-300 border-l-4 border-l-emerald-600'
                              : 'bg-amber-50/75 border-amber-300 border-l-4 border-l-amber-500'
                          }`}
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-bold text-sm text-slate-900">
                                {g.profile.rank} {g.profile.name}
                              </span>
                              <span className="font-mono text-[10px] bg-white px-1.5 py-0.5 rounded border border-slate-200 text-slate-600">
                                @{g.username}
                              </span>
                              <span className="text-[11px] text-slate-500">• {g.profile.unit}</span>
                            </div>

                            <p className="text-xs font-bold text-flag-red flex items-center gap-1.5">
                              <Gift className="w-3.5 h-3.5 flex-shrink-0" />
                              {g.rewardName}{' '}
                              <span className="font-mono text-[11px] text-slate-700 bg-white px-2 py-0.5 rounded border border-amber-300">
                                Mã: {g.code}
                              </span>
                            </p>

                            <p className="text-[11px] text-slate-500">
                              Đổi lúc: {new Date(g.redeemedAt).toLocaleString('vi-VN')} • Dùng {g.cost} điểm
                              {isDelivered && g.deliveredAt && (
                                <> • Đã trao lúc: {new Date(g.deliveredAt).toLocaleString('vi-VN')}</>
                              )}
                            </p>
                          </div>

                          <div className="flex items-center gap-2 flex-shrink-0">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                                isDelivered
                                  ? 'bg-emerald-700 text-white'
                                  : 'bg-amber-500 text-white'
                              }`}
                            >
                              {isDelivered ? (
                                <>
                                  <PackageCheck className="w-3.5 h-3.5" /> Đã trao quà
                                </>
                              ) : (
                                <>
                                  <Clock className="w-3.5 h-3.5" /> Chờ phát
                                </>
                              )}
                            </span>

                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleToggleGiftDelivered(g)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer disabled:opacity-50 ${
                                isDelivered
                                  ? 'bg-white text-slate-600 border-slate-300 hover:bg-slate-100'
                                  : 'bg-[#1B4D2E] hover:bg-[#143A22] text-white border-emerald-900 shadow-xs'
                              }`}
                            >
                              {isDelivered ? 'Hoàn tác' : 'Xác nhận Đã trao'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ================= SECTION 2: THÊM CHUYỆN TỪ GOOGLE DOCS / DOCX ================= */}
          {section === 'stories' && dashboard && (
            <div className="space-y-4">
              {/* Khung nhập nhanh từ Google Docs hoặc file .docx */}
              <div className="ceremonial-card rounded-2xl p-5 border border-amber-200/90 space-y-4">
                <div>
                  <h3 className="font-bold text-flag-dark text-base flex items-center gap-2">
                    <FileText className="w-5 h-5 text-flag-red" /> Nhập Câu Chuyện Bác Hồ Từ Google Docs / File .docx
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Dán liên kết Google Docs công khai hoặc tải lên file <code className="bg-slate-100 px-1 rounded">.docx</code> (tải về từ Google Docs: Tệp → Tải xuống → Microsoft Word .docx). Hệ thống tự động trích xuất văn bản và tạo câu hỏi gắn với câu chuyện!
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {/* Cách 1: Link Google Docs */}
                  <form
                    onSubmit={handleImportGoogleDocs}
                    className="p-4 rounded-xl bg-blue-50/60 border border-blue-200 space-y-2.5"
                  >
                    <label className="text-xs font-bold text-blue-900 flex items-center gap-1.5">
                      <Link2 className="w-4 h-4 text-blue-700" /> Cách 1: Dán link Google Docs
                    </label>
                    <input
                      type="url"
                      value={gdocsUrl}
                      onChange={(e) => setGdocsUrl(e.target.value)}
                      placeholder="https://docs.google.com/document/d/..."
                      className="w-full px-3 py-2 text-xs bg-white rounded-lg border border-blue-200 focus:outline-none focus:border-blue-500"
                    />
                    <button
                      type="submit"
                      disabled={importingDoc || !gdocsUrl.trim()}
                      className="w-full py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold rounded-lg transition flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                    >
                      {importingDoc ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Link2 className="w-3.5 h-3.5" />
                      )}
                      Tải nội dung từ Google Docs
                    </button>
                  </form>

                  {/* Cách 2: Upload .docx */}
                  <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 space-y-2.5 flex flex-col justify-between">
                    <div>
                      <p className="text-xs font-bold text-flag-dark flex items-center gap-1.5">
                        <Upload className="w-4 h-4 text-flag-red" /> Cách 2: Tải lên tệp .docx từ máy tính
                      </p>
                      <p className="text-[11px] text-slate-600 mt-1">
                        Hoạt động cả với tài liệu nội bộ không bật chia sẻ công khai trên Google Drive.
                      </p>
                    </div>
                    <label className="w-full py-2 red-gradient text-white text-xs font-bold rounded-lg transition flex items-center justify-center gap-1.5 cursor-pointer hover:opacity-95">
                      <Upload className="w-3.5 h-3.5" /> Chọn file .docx để nhập
                      <input
                        type="file"
                        accept=".docx"
                        onChange={handleUploadDocx}
                        disabled={importingDoc}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>

                {/* Form duyệt & lưu câu chuyện + câu hỏi đi kèm */}
                <form onSubmit={handleSaveStory} className="space-y-3 pt-3 border-t border-amber-100">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Tiêu đề câu chuyện *
                      </label>
                      <input
                        type="text"
                        value={storyDraft.title}
                        onChange={(e) => setStoryDraft({ ...storyDraft, title: e.target.value })}
                        required
                        placeholder="Ví dụ: Chiếc đồng hồ và bài học đoàn kết..."
                        className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 focus:outline-none focus:border-flag-red"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Chuyên đề
                      </label>
                      <input
                        type="text"
                        value={storyDraft.category}
                        onChange={(e) => setStoryDraft({ ...storyDraft, category: e.target.value })}
                        className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 focus:outline-none focus:border-flag-red"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Tóm tắt ngắn
                      </label>
                      <input
                        type="text"
                        value={storyDraft.summary}
                        onChange={(e) => setStoryDraft({ ...storyDraft, summary: e.target.value })}
                        placeholder="Tóm tắt 1-2 câu về câu chuyện..."
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-flag-red"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Bài học rút ra
                      </label>
                      <input
                        type="text"
                        value={storyDraft.lesson}
                        onChange={(e) => setStoryDraft({ ...storyDraft, lesson: e.target.value })}
                        placeholder="Ý nghĩa giáo dục đối với chiến sĩ..."
                        className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-flag-red"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Nội dung toàn văn câu chuyện * (sẽ tự động đọc được bằng 5 giọng tiếng Việt AI)
                    </label>
                    <textarea
                      rows={5}
                      value={storyDraft.content}
                      onChange={(e) => setStoryDraft({ ...storyDraft, content: e.target.value })}
                      required
                      placeholder="Nội dung văn bản trích xuất từ Google Docs / .docx hoặc nhập trực tiếp tại đây..."
                      className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 focus:outline-none focus:border-flag-red"
                    />
                  </div>

                  {/* Câu hỏi đính kèm theo câu chuyện DOCX */}
                  <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold text-army-olive flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4 text-army-green" />
                        Câu hỏi trắc nghiệm gắn với câu chuyện này ({storyQuestionsDraft.length})
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          setStoryQuestionsDraft((prev) => [
                            ...prev,
                            {
                              q: '',
                              options: ['', '', '', ''],
                              correct: 0,
                              explain: '',
                            },
                          ])
                        }
                        className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-white border border-emerald-300 text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                      >
                        + Thêm câu hỏi cho chuyện
                      </button>
                    </div>

                    {storyQuestionsDraft.map((sq, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-lg bg-white border border-emerald-200 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-flag-red">
                            Câu hỏi đính kèm #{idx + 1} (tự động ghim vào đề 20 câu tuần này)
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setStoryQuestionsDraft((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="text-slate-400 hover:text-red-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <input
                          type="text"
                          value={sq.q}
                          onChange={(e) => {
                            const next = [...storyQuestionsDraft];
                            next[idx] = { ...sq, q: e.target.value };
                            setStoryQuestionsDraft(next);
                          }}
                          placeholder="Nội dung câu hỏi..."
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200"
                        />
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                          {sq.options.map((opt, optIdx) => (
                            <div key={optIdx} className="flex items-center gap-1.5">
                              <input
                                type="radio"
                                name={`sq-correct-${idx}`}
                                checked={sq.correct === optIdx}
                                onChange={() => {
                                  const next = [...storyQuestionsDraft];
                                  next[idx] = { ...sq, correct: optIdx };
                                  setStoryQuestionsDraft(next);
                                }}
                                title="Chọn làm đáp án đúng"
                              />
                              <input
                                type="text"
                                value={opt}
                                onChange={(e) => {
                                  const next = [...storyQuestionsDraft];
                                  const opts = [...sq.options];
                                  opts[optIdx] = e.target.value;
                                  next[idx] = { ...sq, options: opts };
                                  setStoryQuestionsDraft(next);
                                }}
                                placeholder={`Phương án ${String.fromCharCode(65 + optIdx)}`}
                                className="flex-1 px-2 py-1 text-xs rounded-lg border border-slate-200"
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={savingStory}
                      className="px-5 py-2.5 red-gradient text-white text-xs sm:text-sm font-bold rounded-xl shadow hover:opacity-95 flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                    >
                      {savingStory ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <PlusCircle className="w-4 h-4" />
                      )}
                      Lưu Câu Chuyện & Đưa Câu Hỏi Vào Đề Tuần
                    </button>
                  </div>
                </form>
              </div>

              {/* Danh sách câu chuyện đang có trong kho */}
              <div className="ceremonial-card rounded-2xl p-5 border border-amber-200/80 space-y-3">
                <h4 className="font-bold text-slate-800 text-sm">
                  Kho câu chuyện hiện hành ({dashboard.stories.length} chuyện)
                </h4>
                <div className="space-y-2">
                  {dashboard.stories.map((s) => (
                    <div
                      key={s.id}
                      className="p-3 rounded-xl bg-white border border-slate-200 flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="font-bold text-xs sm:text-sm text-slate-900">{s.title}</p>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              s.sourceType === 'google-docs'
                                ? 'bg-blue-100 text-blue-800'
                                : s.sourceType === 'docx-file'
                                ? 'bg-amber-100 text-amber-900'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {s.sourceType === 'google-docs'
                              ? 'Google Docs'
                              : s.sourceType === 'docx-file'
                              ? `File .docx (${s.sourceFileName || ''})`
                              : s.sourceType === 'manual'
                              ? 'Quản lý thêm'
                              : 'Mặc định'}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">{s.summary}</p>
                      </div>
                      {s.sourceType !== 'builtin' && (
                        <button
                          onClick={() => handleDeleteStory(s.id)}
                          className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                          title="Xóa câu chuyện"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ================= SECTION 3: NGÂN HÀNG CÂU HỎI & BỘ 20 CÂU TUẦN ================= */}
          {section === 'questions' && dashboard && (
            <div className="space-y-4">
              {/* Cơ cấu bộ 20 câu tuần này */}
              <div className="ceremonial-card rounded-2xl p-5 border border-amber-200/90 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-flag-dark text-base">
                      Cơ cấu Bộ Đề {formatWeekLabel(dashboard.weekKey)} — Tổng 20 câu (5 điểm/câu)
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Tự động kết hợp: Câu hỏi từ chuyện Docs/DOCX + Ngân hàng Quản lý + Câu hỏi ngẫu nhiên.
                    </p>
                  </div>
                  <button
                    onClick={handleRebuildWeekly}
                    disabled={rebuildingWeek}
                    className="px-4 py-2 red-gradient text-white text-xs font-bold rounded-xl shadow hover:opacity-95 flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${rebuildingWeek ? 'animate-spin' : ''}`} />
                    Trộn / Cập nhật bộ 20 câu tuần này
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <p className="text-[11px] text-slate-500 font-semibold">Tổng đề tuần</p>
                    <p className="text-xl font-extrabold text-flag-red">
                      {dashboard.summary.weeklySetBreakdown.total} câu
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-blue-50 border border-blue-200">
                    <p className="text-[11px] text-blue-700 font-semibold">Từ chuyện Docs/DOCX</p>
                    <p className="text-xl font-extrabold text-blue-800">
                      {dashboard.summary.weeklySetBreakdown.fromDocxStories} câu
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
                    <p className="text-[11px] text-amber-800 font-semibold">Ngân hàng Quản lý</p>
                    <p className="text-xl font-extrabold text-amber-900">
                      {dashboard.summary.weeklySetBreakdown.fromAdminBank} câu
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                    <p className="text-[11px] text-emerald-700 font-semibold">Ngẫu nhiên bổ sung</p>
                    <p className="text-xl font-extrabold text-emerald-800">
                      {dashboard.summary.weeklySetBreakdown.fromRandomBank} câu
                    </p>
                  </div>
                </div>

                {/* Công tắc Quản lý mở cổng thi ngoài khung giờ Thứ Bảy để kiểm thử / thi đột xuất */}
                <div className="pt-3 border-t border-amber-100 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-slate-800">
                      Chế độ mở cổng Đố Vui Tuần (Mặc định: 00:00 Thứ Bảy → 00:00 Chủ Nhật)
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Bật tùy chọn này nếu anh muốn mở cổng thi ngay ngoài ngày Thứ Bảy để kiểm thử hoặc tổ chức thi đột xuất (vẫn giữ điều kiện nghe đủ 3 câu chuyện, khóa chống gian lận và giới hạn 20 phút).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        const nextVal = !dashboard.settings?.forceOpenWeeklyQuiz;
                        await api.updateAdminSettings({ forceOpenWeeklyQuiz: nextVal });
                        showToast(
                          nextVal
                            ? 'Đã BẬT mở cổng thi ngay lập tức (chế độ kiểm thử / đột xuất)!'
                            : 'Đã chuyển về đúng lịch chuẩn: 00:00 Thứ Bảy → 00:00 Chủ Nhật.',
                          'info'
                        );
                        await loadDashboard();
                        if (onContentChanged) onContentChanged();
                      } catch (err) {
                        showToast(err?.message || 'Không cập nhật được cấu hình.', 'error');
                      }
                    }}
                    className={`px-4 py-2 rounded-xl text-xs font-bold border transition cursor-pointer flex-shrink-0 ${
                      dashboard.settings?.forceOpenWeeklyQuiz
                        ? 'bg-emerald-700 text-white border-emerald-800'
                        : 'bg-white text-slate-700 border-slate-300 hover:border-flag-red'
                    }`}
                  >
                    {dashboard.settings?.forceOpenWeeklyQuiz
                      ? 'Đang mở thi ngay (Nhấn để về lịch Thứ 7)'
                      : 'Theo lịch Thứ 7 (Nhấn để mở thử ngay)'}
                  </button>
                </div>
              </div>

              {/* Form thêm câu hỏi vào Ngân hàng Quản lý */}
              <form
                onSubmit={handleAddQuestion}
                className="ceremonial-card rounded-2xl p-5 border border-amber-200/90 space-y-3"
              >
                <h4 className="font-bold text-flag-dark text-sm flex items-center gap-1.5">
                  <PlusCircle className="w-4 h-4 text-flag-red" /> Thêm Câu Hỏi Mới Vào Ngân Hàng Quản Lý
                </h4>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nội dung câu hỏi *
                  </label>
                  <textarea
                    rows={2}
                    value={qForm.q}
                    onChange={(e) => setQForm({ ...qForm, q: e.target.value })}
                    required
                    placeholder="Nhập câu hỏi trắc nghiệm mới..."
                    className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 focus:outline-none focus:border-flag-red"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {qForm.options.map((opt, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="admin-q-correct"
                        checked={qForm.correct === idx}
                        onChange={() => setQForm({ ...qForm, correct: idx })}
                        title="Đánh dấu là đáp án đúng"
                        className="accent-flag-red cursor-pointer"
                      />
                      <input
                        type="text"
                        value={opt}
                        onChange={(e) => {
                          const opts = [...qForm.options];
                          opts[idx] = e.target.value;
                          setQForm({ ...qForm, options: opts });
                        }}
                        required
                        placeholder={`Đáp án ${String.fromCharCode(65 + idx)}`}
                        className="flex-1 px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-flag-red"
                      />
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                  <input
                    type="text"
                    value={qForm.explain}
                    onChange={(e) => setQForm({ ...qForm, explain: e.target.value })}
                    placeholder="Giải thích đáp án đúng (hiển thị sau khi chiến sĩ trả lời)..."
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-flag-red"
                  />
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={qForm.pinToCurrentWeek}
                      onChange={(e) =>
                        setQForm({ ...qForm, pinToCurrentWeek: e.target.checked })
                      }
                      className="w-4 h-4 accent-flag-red rounded"
                    />
                    Ghim ngay vào bộ 20 câu tuần này
                  </label>
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={savingQuestion}
                    className="px-5 py-2 red-gradient text-white text-xs font-bold rounded-xl shadow hover:opacity-95 flex items-center gap-1.5 cursor-pointer"
                  >
                    <PlusCircle className="w-4 h-4" /> Lưu vào Ngân hàng câu hỏi
                  </button>
                </div>
              </form>

              {/* Danh sách Ngân hàng câu hỏi */}
              <div className="ceremonial-card rounded-2xl p-5 border border-amber-200/80 space-y-2.5">
                <h4 className="font-bold text-slate-800 text-sm">
                  Toàn bộ Ngân hàng câu hỏi ({dashboard.questionBank.length} câu)
                </h4>
                <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
                  {dashboard.questionBank.map((q) => {
                    const inThisWeek = weeklySetIdSet.has(q.id);
                    return (
                      <div
                        key={q.id}
                        className="p-3 rounded-xl bg-white border border-slate-200 flex items-start justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5 mb-1">
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                q.source === 'story-docx'
                                  ? 'bg-blue-100 text-blue-800'
                                  : q.source === 'admin-bank'
                                  ? 'bg-amber-100 text-amber-900'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {q.source === 'story-docx'
                                ? `Chuyện DOCX${q.storyTitle ? `: ${q.storyTitle}` : ''}`
                                : q.source === 'admin-bank'
                                ? 'Ngân hàng Quản lý'
                                : 'Ngẫu nhiên'}
                            </span>
                            {inThisWeek && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                                Có trong đề tuần này
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-bold text-slate-900">{q.q}</p>
                          <p className="text-[11px] text-emerald-700 mt-0.5">
                            Đáp án đúng: {String.fromCharCode(65 + q.correct)}.{' '}
                            {q.options[q.correct]}
                          </p>
                        </div>

                        <button
                          onClick={() => handleDeleteQuestion(q.id)}
                          className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer flex-shrink-0"
                          title="Xóa câu hỏi"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ================= SECTION 5: QUẢN LÝ LỜI BÁC DẠY THEO NGÀY / TUẦN ================= */}
          {section === 'quotes' && dashboard && (
            <AdminQuotesManager
              quotes={dashboard.quotes || []}
              onReloadDashboard={loadDashboard}
              onContentChanged={onContentChanged}
              showToast={showToast}
            />
          )}

          {/* ================= SECTION 6: QUẢN LÝ ẢNH HOẠT ĐỘNG ĐƠN VỊ ================= */}
          {section === 'activities' && dashboard && (
            <AdminUnitActivitiesManager
              activities={dashboard.unitActivities || []}
              onReloadDashboard={loadDashboard}
              onContentChanged={onContentChanged}
              showToast={showToast}
            />
          )}
        </>
      )}
    </div>
  );
}
