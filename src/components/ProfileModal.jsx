import { useState, useEffect } from 'react';
import { X, Shield, Save } from 'lucide-react';

const RANK_SUGGESTIONS = [
  'Binh nhì',
  'Binh nhất',
  'Hạ sĩ',
  'Trung sĩ',
  'Thượng sĩ',
  'Chiến sĩ',
  'Thiếu úy',
  'Trung úy',
];

export function ProfileModal({ isOpen, onClose, profile, onSave }) {
  const [name, setName] = useState(profile.name);
  const [rank, setRank] = useState(profile.rank);
  const [unit, setUnit] = useState(profile.unit);

  useEffect(() => {
    if (isOpen) {
      setName(profile.name);
      setRank(profile.rank);
      setUnit(profile.unit);
    }
  }, [isOpen, profile]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({ name, rank, unit });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[70] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-amber-200 max-w-md w-full overflow-hidden animate-fade-in">
        <div className="red-gradient px-5 py-4 text-white flex items-center justify-between border-b-2 border-flag-gold">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-flag-yellow/20 border border-flag-yellow/50 flex items-center justify-center">
              <Shield className="w-4 h-4 text-flag-yellow" />
            </div>
            <div>
              <h3 className="font-display font-bold text-base text-flag-yellow">
                Hồ Sơ Quân Nhân
              </h3>
              <p className="text-[11px] text-amber-100/90">
                Hiển thị trên Bảng Vinh Danh & Nhật Ký Rèn Luyện
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/10 transition"
            aria-label="Đóng"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Họ và tên đồng chí
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              placeholder="Ví dụ: Nguyễn Minh Quân"
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-flag-red/20 focus:border-flag-red"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Cấp bậc / Chức vụ
            </label>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {RANK_SUGGESTIONS.map((item) => (
                <button
                  type="button"
                  key={item}
                  onClick={() => setRank(item)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium border transition ${
                    rank === item
                      ? 'bg-flag-red text-white border-flag-red'
                      : 'bg-amber-50/70 text-slate-700 border-amber-200 hover:border-flag-gold'
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={rank}
              onChange={(e) => setRank(e.target.value)}
              required
              placeholder="Nhập cấp bậc..."
              className="w-full px-3.5 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-flag-red/20 focus:border-flag-red"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Đơn vị / Tiểu đội
            </label>
            <input
              type="text"
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              required
              placeholder="Ví dụ: Tiểu đội 1 - Đại đội 2"
              className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-flag-red/20 focus:border-flag-red"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-xs font-bold text-white red-gradient rounded-xl shadow-md hover:opacity-95 transition flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" /> Lưu hồ sơ
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
