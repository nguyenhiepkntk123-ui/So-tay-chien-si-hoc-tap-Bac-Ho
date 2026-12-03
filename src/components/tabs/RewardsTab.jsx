import { useState } from 'react';
import {
  Gift,
  Book,
  PhoneCall,
  PenTool,
  BookOpen,
  Award,
  Medal,
  History,
  CheckCircle2,
  Edit3,
  Shield,
  Lock,
} from 'lucide-react';
import { rewardsCatalog } from '../../data/rewards';
import { formatWeekLabel } from '../../data/quiz';

const ICON_MAP = {
  book: Book,
  'phone-call': PhoneCall,
  'pen-tool': PenTool,
  'book-open': BookOpen,
  award: Award,
  medal: Medal,
};

export function RewardsTab({ state, weeklyQuiz, onRedeem, onOpenProfile }) {
  const [subTab, setSubTab] = useState('catalog'); // 'catalog' | 'history'
  const [confirmReward, setConfirmReward] = useState(null);

  const weekKey = weeklyQuiz?.weekKey || '';
  const questions = weeklyQuiz?.questions || [];
  const pointsPerQ = weeklyQuiz?.pointsPerQuestion || 5;
  const userWeekAnswers = state.weeklyQuiz?.[weekKey] || {};
  const answeredCount = questions.filter((q) => Boolean(userWeekAnswers[q.id])).length;
  const correctCount = questions.filter((q) => userWeekAnswers[q.id]?.correct).length;
  const weeklyScore = correctCount * pointsPerQ;

  const handleConfirmRedeem = async () => {
    if (!confirmReward) return;
    await onRedeem(confirmReward);
    setConfirmReward(null);
  };

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Thẻ kết quả rèn luyện cá nhân (Không hiển thị bảng xếp hạng người khác) */}
      <div className="ceremonial-card rounded-2xl p-5 border border-amber-200/80">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-full red-gradient text-flag-yellow flex items-center justify-center shadow">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-flag-dark text-base sm:text-lg">
                Thành Tích Cá Nhân — {state.profile.rank} {state.profile.name}
              </h2>
              <p className="text-xs text-slate-500">
                {state.profile.unit} • Tài khoản <span className="font-mono">@{state.username}</span>
              </p>
            </div>
          </div>

          <button
            onClick={onOpenProfile}
            className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-amber-50 text-flag-dark border border-amber-200 hover:bg-amber-100 transition flex items-center gap-1 cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" /> Cập nhật hồ sơ
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200">
            <p className="text-[11px] font-semibold text-amber-900">
              Đố vui {formatWeekLabel(weekKey)}
            </p>
            <p className="text-xl font-extrabold text-flag-red mt-1">
              {answeredCount}/{questions.length} câu
            </p>
            <p className="text-[11px] text-slate-600 mt-0.5">
              Trả lời đúng {correctCount} câu ({weeklyScore}/{questions.length * pointsPerQ}đ)
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200">
            <p className="text-[11px] font-semibold text-emerald-900">Điểm đổi quà khả dụng</p>
            <p className="text-xl font-extrabold text-emerald-700 mt-1">{state.points} điểm</p>
            <p className="text-[11px] text-slate-600 mt-0.5">
              Tổng điểm đã tích lũy: {state.totalEarnedPoints} điểm
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col justify-center">
            <p className="text-[11px] font-bold text-slate-700 flex items-center gap-1">
              <Lock className="w-3.5 h-3.5 text-flag-red" /> Quy định xếp hạng thi đua
            </p>
            <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">
              Bảng xếp hạng thi đua theo tuần được tổng hợp bảo mật tại bộ phận Quản lý điều hành đơn vị.
            </p>
          </div>
        </div>
      </div>

      {/* Khu vực Đổi Quà & Lịch Sử Đổi Quà */}
      <div className="ceremonial-card rounded-2xl p-5 border border-amber-200/80">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-xl">
            <button
              onClick={() => setSubTab('catalog')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                subTab === 'catalog'
                  ? 'bg-white text-flag-red shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Gift className="w-3.5 h-3.5" /> Danh mục đổi thưởng
            </button>
            <button
              onClick={() => setSubTab('history')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                subTab === 'history'
                  ? 'bg-white text-flag-red shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <History className="w-3.5 h-3.5" /> Lịch sử đổi ({state.redemptionHistory.length})
            </button>
          </div>

          <div className="text-xs font-semibold text-slate-600">
            Điểm khả dụng:{' '}
            <span className="text-flag-red font-bold text-sm">{state.points} điểm</span>
          </div>
        </div>

        {subTab === 'catalog' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {rewardsCatalog.map((reward) => {
              const Icon = ICON_MAP[reward.icon] || Gift;
              const canAfford = state.points >= reward.cost;

              return (
                <div
                  key={reward.id}
                  className="border border-slate-200 hover:border-flag-gold rounded-xl p-4 flex flex-col justify-between bg-white transition shadow-xs"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-2.5">
                      <div className="w-9 h-9 rounded-xl bg-red-50 text-flag-red flex items-center justify-center">
                        <Icon className="w-4 h-4" />
                      </div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                        {reward.badge}
                      </span>
                    </div>
                    <h4 className="font-bold text-slate-900 text-sm">{reward.name}</h4>
                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                      {reward.description}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-xs font-bold text-flag-red">{reward.cost} điểm</span>
                    <button
                      onClick={() => setConfirmReward(reward)}
                      className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition cursor-pointer ${
                        canAfford
                          ? 'red-gradient text-white shadow-xs hover:opacity-95'
                          : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                      }`}
                    >
                      {canAfford ? 'Đổi phần thưởng' : `Thiếu ${reward.cost - state.points}đ`}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : state.redemptionHistory.length === 0 ? (
          <div className="text-center py-10 text-xs text-slate-500">
            Đồng chí chưa đổi phần thưởng nào. Hãy tích lũy điểm qua các hoạt động hằng ngày và bộ 20 câu hỏi tuần!
          </div>
        ) : (
          <div className="space-y-2.5">
            {state.redemptionHistory.map((item) => {
              const isDelivered = item.status === 'delivered';
              return (
                <div
                  key={item.id}
                  className={`p-3.5 rounded-xl border flex flex-wrap items-center justify-between gap-2 ${
                    isDelivered
                      ? 'bg-emerald-50/70 border-emerald-300'
                      : 'bg-amber-50/60 border-amber-200'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2
                      className={`w-4 h-4 mt-0.5 flex-shrink-0 ${
                        isDelivered ? 'text-emerald-700' : 'text-amber-600'
                      }`}
                    />
                    <div>
                      <p className="font-bold text-xs sm:text-sm text-slate-900">
                        {item.rewardName}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Đổi lúc: {new Date(item.redeemedAt).toLocaleString('vi-VN')} • -{item.cost} điểm
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${
                        isDelivered
                          ? 'bg-emerald-700 text-white'
                          : 'bg-amber-500 text-white'
                      }`}
                    >
                      {isDelivered ? '✓ Đã trao quà' : '⏳ Chờ đơn vị phát quà'}
                    </span>
                    <span className="font-mono text-xs font-bold bg-white text-flag-dark px-2.5 py-1 rounded-lg border border-amber-300">
                      Mã: {item.code}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal xác nhận đổi quà */}
      {confirmReward && (
        <div className="fixed inset-0 z-[70] bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-amber-200 max-w-sm w-full p-5 animate-fade-in">
            <h3 className="font-bold text-base text-flag-dark mb-1">
              Xác nhận đổi phần thưởng
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed mb-4">
              Đồng chí muốn dùng{' '}
              <strong className="text-flag-red">{confirmReward.cost} điểm</strong> để đổi{' '}
              <strong>"{confirmReward.name}"</strong>? Hệ thống sẽ cấp mã xác nhận để báo cáo Ban
              Chấp hành Chi đoàn.
            </p>
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setConfirmReward(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
              >
                Hủy
              </button>
              <button
                onClick={handleConfirmRedeem}
                className="px-4 py-2 text-xs font-bold text-white red-gradient rounded-xl shadow hover:opacity-95 cursor-pointer"
              >
                Xác nhận đổi
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
