import { Award, Flame, UserCog, LogOut, ShieldCheck, Lock } from 'lucide-react';

export function Header({
  profile,
  role,
  points,
  streak,
  isExamLocked = false,
  onOpenProfile,
  onOpenCalendar,
  onLogout,
}) {
  const isAdmin = role === 'admin';

  return (
    <header className="red-gradient text-white shadow-lg sticky top-0 z-50 border-b-2 border-flag-gold">
      <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 sm:w-11 sm:h-11 flex items-center justify-center flex-shrink-0">
            <img
              src="/army-logo.png"
              alt="Quân hiệu Quân đội nhân dân Việt Nam"
              className="w-full h-full object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.35)]"
            />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="font-display font-bold text-sm sm:text-base md:text-lg leading-tight text-flag-yellow tracking-wide uppercase truncate">
                Sổ Tay Chiến Sĩ Học Tập Bác Hồ
              </h1>
              {isAdmin && (
                <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-flag-yellow text-flag-dark text-[10px] font-extrabold uppercase flex-shrink-0">
                  <ShieldCheck className="w-3 h-3" /> Quản lý
                </span>
              )}
            </div>
            <p className="text-[11px] sm:text-xs text-amber-100/90 truncate">
              Đẩy mạnh học tập, thực hành tư tưởng, đạo đức, phương pháp phong cách Hồ Chí Minh
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
          {isExamLocked ? (
            <span className="inline-flex items-center gap-1.5 bg-flag-yellow text-flag-dark px-3 py-1.5 rounded-full text-xs font-extrabold shadow">
              <Lock className="w-3.5 h-3.5" /> Đang trong phòng thi
            </span>
          ) : (
            <>
              <button
                type="button"
                onClick={onOpenCalendar}
                title="Nhấn để xem Lịch Hành Trình Học Tập"
                className="hidden md:flex items-center gap-1.5 bg-black/25 hover:bg-black/35 px-2.5 py-1.5 rounded-full border border-amber-400/35 transition cursor-pointer"
              >
                <Flame className="w-4 h-4 text-amber-400" />
                <span className="font-bold text-xs text-amber-200">{streak} ngày</span>
              </button>

              <div className="flex items-center gap-1.5 bg-black/30 px-2.5 sm:px-3 py-1.5 rounded-full border border-flag-yellow/50 shadow-inner">
                <Award className="w-4 h-4 text-flag-yellow" />
                <span className="font-bold text-sm text-flag-yellow tabular-nums">
                  {points}
                </span>
                <span className="text-[11px] text-amber-100 hidden sm:inline">điểm</span>
              </div>

              <button
                onClick={onOpenProfile}
                title={`${profile.rank} ${profile.name} (${profile.unit}) — Nhấn để chỉnh sửa`}
                className="flex items-center gap-1.5 bg-white/10 hover:bg-white/20 px-2.5 py-1.5 rounded-full border border-white/20 transition cursor-pointer"
              >
                <UserCog className="w-4 h-4 text-amber-100" />
                <span className="hidden md:inline text-xs font-medium text-white max-w-[115px] truncate">
                  {profile.name}
                </span>
              </button>

              <button
                onClick={onLogout}
                title="Đăng xuất tài khoản"
                className="p-2 rounded-full bg-black/20 hover:bg-black/35 border border-white/15 text-amber-100 hover:text-white transition cursor-pointer"
                aria-label="Đăng xuất"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
