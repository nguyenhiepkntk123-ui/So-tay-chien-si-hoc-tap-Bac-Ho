import {
  BookOpen,
  Headphones,
  HelpCircle,
  NotebookPen,
  Gift,
  Bot,
  ShieldCheck,
  Lock,
} from 'lucide-react';

const BASE_TABS = [
  { id: 'home', label: 'Lời Bác', desktopLabel: 'Lời Bác Hôm Nay', icon: BookOpen },
  { id: 'stories', label: 'Chuyện kể', desktopLabel: 'Nghe Chuyện Kể', icon: Headphones },
  { id: 'quiz', label: 'Đố vui', desktopLabel: 'Đố Vui Tuần (20 câu)', icon: HelpCircle },
  { id: 'journal', label: 'Nhật ký', desktopLabel: 'Nhật Ký', icon: NotebookPen },
  { id: 'rewards', label: 'Đổi quà', desktopLabel: 'Đổi Quà', icon: Gift },
  { id: 'ai', label: 'Trợ lý AI', desktopLabel: 'Trợ Lý AI', icon: Bot },
];

const ADMIN_TAB = {
  id: 'admin',
  label: 'Quản lý',
  desktopLabel: 'Quản Lý Điều Hành',
  icon: ShieldCheck,
};

export function getVisibleTabs(isAdmin) {
  return isAdmin ? [...BASE_TABS, ADMIN_TAB] : BASE_TABS;
}

export function DesktopNavigation({ activeTab, onSelectTab, isAdmin, isExamLocked = false }) {
  const tabs = getVisibleTabs(isAdmin);
  return (
    <nav
      aria-label="Điều hướng chính"
      className="hidden md:block bg-white/95 backdrop-blur-md shadow-xs border-b border-amber-200/80 sticky top-[68px] z-40"
    >
      <div className="max-w-5xl mx-auto px-2 flex items-center justify-between overflow-x-auto">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          const isAdminTab = tab.id === 'admin';
          const lockedOut = isExamLocked && tab.id !== 'quiz';

          return (
            <button
              key={tab.id}
              onClick={() => onSelectTab(tab.id)}
              title={
                lockedOut
                  ? 'Đang trong phòng thi — tạm khóa các mục khác cho tới khi nộp bài'
                  : tab.desktopLabel
              }
              className={`relative px-3 py-3.5 text-xs lg:text-sm font-semibold flex items-center gap-1.5 whitespace-nowrap transition ${
                lockedOut
                  ? 'text-slate-300 cursor-not-allowed opacity-60'
                  : active
                  ? isAdminTab
                    ? 'text-army-green cursor-pointer'
                    : 'text-flag-red cursor-pointer'
                  : isAdminTab
                  ? 'text-army-light hover:text-army-olive cursor-pointer'
                  : 'text-slate-600 hover:text-flag-red cursor-pointer'
              }`}
            >
              {lockedOut ? (
                <Lock className="w-3.5 h-3.5 text-slate-400" />
              ) : (
                <Icon
                  className={`w-4 h-4 ${
                    active
                      ? isAdminTab
                        ? 'text-army-green'
                        : 'text-flag-red'
                      : isAdminTab
                      ? 'text-army-light'
                      : 'text-slate-400'
                  }`}
                />
              )}
              <span>{tab.desktopLabel}</span>
              {active && (
                <span
                  className={`absolute bottom-0 left-2 right-2 h-0.5 rounded-full ${
                    isAdminTab ? 'bg-army-green' : 'bg-flag-red'
                  }`}
                />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}

export function MobileNavigation({ activeTab, onSelectTab, isAdmin, isExamLocked = false }) {
  const tabs = getVisibleTabs(isAdmin);
  return (
    <nav
      aria-label="Điều hướng di động"
      className="md:hidden fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-amber-200 z-50 px-1 py-1.5 shadow-[0_-4px_20px_rgba(0,0,0,0.06)]"
    >
      <div
        className="grid gap-0.5"
        style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          const lockedOut = isExamLocked && tab.id !== 'quiz';
          return (
            <button
              key={tab.id}
              onClick={() => onSelectTab(tab.id)}
              className={`flex flex-col items-center justify-center py-1 rounded-lg transition ${
                lockedOut
                  ? 'text-slate-300 opacity-60'
                  : active
                  ? 'text-flag-red bg-red-50/80'
                  : 'text-slate-500'
              }`}
            >
              {lockedOut ? (
                <Lock className="w-4 h-4" />
              ) : (
                <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
              )}
              <span
                className={`text-[9px] sm:text-[10px] mt-0.5 leading-tight truncate max-w-full ${
                  active ? 'font-bold' : 'font-medium'
                }`}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
