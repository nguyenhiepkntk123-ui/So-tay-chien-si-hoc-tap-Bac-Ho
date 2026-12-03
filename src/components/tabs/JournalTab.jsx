import { useState } from 'react';
import {
  NotebookPen,
  PlusCircle,
  Trash2,
  Download,
  Search,
  Calendar,
  Tag,
  Sparkles,
} from 'lucide-react';

const JOURNAL_CATEGORIES = [
  'Tác phong & Kỷ luật',
  'Đoàn kết & Giúp đỡ đồng đội',
  'Thực hành tiết kiệm',
  'Tự học & Huấn luyện',
  'Công tác dân vận',
];

export function JournalTab({ state, todayKey, onAddEntry, onDeleteEntry, showToast }) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(JOURNAL_CATEGORIES[0]);
  const [content, setContent] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const earnedJournalToday = state.journalRewardDates.includes(todayKey);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      showToast('Vui lòng nhập đầy đủ tiêu đề và nội dung rèn luyện.', 'error');
      return;
    }
    onAddEntry({ title, category, content });
    setTitle('');
    setContent('');
  };

  const filteredEntries = state.journalEntries.filter((entry) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      entry.title.toLowerCase().includes(q) ||
      entry.content.toLowerCase().includes(q) ||
      entry.category.toLowerCase().includes(q)
    );
  });

  const handleExportMarkdown = () => {
    const header = `# NHẬT KÝ RÈN LUYỆN THEO LỜI BÁC\nQuân nhân: ${state.profile.rank} ${state.profile.name} (${state.profile.unit})\nTổng số ghi chép: ${state.journalEntries.length}\n\n---\n\n`;
    const body = state.journalEntries
      .map(
        (e) =>
          `## [${e.date}] ${e.title}\n- **Chủ đề:** ${e.category}\n\n${e.content}\n`
      )
      .join('\n---\n\n');

    const blob = new Blob([header + body], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nhat-ky-ren-luyen-${todayKey}.md`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Đã xuất Nhật ký rèn luyện ra file Markdown!', 'success');
  };

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Form ghi nhật ký mới */}
      <div className="ceremonial-card rounded-2xl p-5 border border-amber-200/80">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="font-bold text-flag-dark text-base sm:text-lg flex items-center gap-2">
              <NotebookPen className="w-5 h-5 text-flag-red" /> Nhật Ký Rèn Luyện Theo Lời Bác
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Ghi lại việc tốt, bài học tâm đắc hoặc mục tiêu tự soi - tự sửa mỗi ngày.
            </p>
          </div>
          <span
            className={`text-[11px] font-semibold px-3 py-1 rounded-full border flex items-center gap-1 ${
              earnedJournalToday
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-amber-50 text-amber-800 border-amber-200'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            {earnedJournalToday ? 'Đã nhận +15đ nhật ký hôm nay' : 'Ghi hôm nay nhận +15đ'}
          </span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tiêu đề ghi chép
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ví dụ: Hoàn thành tốt buổi huấn luyện điều lệnh đội ngũ..."
                className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-flag-red/20 focus:border-flag-red"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nội dung rèn luyện
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-flag-red/20 focus:border-flag-red"
              >
                {JOURNAL_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Suy ngẫm & kết quả thực hành
            </label>
            <textarea
              rows={3}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Ghi lại điều đồng chí đã thực hành tốt theo lời Bác dạy hôm nay, hoặc điểm cần khắc phục vào ngày mai..."
              className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-flag-red/20 focus:border-flag-red resize-none"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="px-5 py-2.5 red-gradient text-white font-bold rounded-xl text-xs sm:text-sm shadow hover:opacity-95 transition flex items-center gap-1.5 cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" /> Lưu vào Nhật ký
            </button>
          </div>
        </form>
      </div>

      {/* Danh sách nhật ký đã lưu */}
      <div className="ceremonial-card rounded-2xl p-5 border border-amber-200/80">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h3 className="font-bold text-slate-800 text-sm">
            Các trang nhật ký đã lưu ({state.journalEntries.length})
          </h3>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-56">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm trong nhật ký..."
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-flag-red"
              />
            </div>
            <button
              onClick={handleExportMarkdown}
              disabled={state.journalEntries.length === 0}
              className="px-3 py-1.5 text-xs font-semibold bg-amber-50 text-flag-dark border border-amber-200 rounded-lg hover:bg-amber-100 disabled:opacity-40 transition flex items-center gap-1 flex-shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Xuất .md
            </button>
          </div>
        </div>

        {filteredEntries.length === 0 ? (
          <div className="text-center py-8 text-xs text-slate-500">
            Không tìm thấy trang nhật ký nào phù hợp.
          </div>
        ) : (
          <div className="space-y-3">
            {filteredEntries.map((entry) => (
              <article
                key={entry.id}
                className="p-4 rounded-xl bg-white border border-slate-200 hover:border-amber-300 transition"
              >
                <div className="flex items-start justify-between gap-2 mb-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-army-green bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                      <Tag className="w-3 h-3" /> {entry.category}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                      <Calendar className="w-3 h-3" /> {entry.date}
                    </span>
                  </div>
                  <button
                    onClick={() => onDeleteEntry(entry.id)}
                    title="Xóa ghi chép"
                    className="p-1 text-slate-400 hover:text-red-600 transition cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <h4 className="font-bold text-slate-900 text-sm mb-1">{entry.title}</h4>
                <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed whitespace-pre-line">
                  {entry.content}
                </p>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
