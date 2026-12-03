import { useState, useEffect } from 'react';
import { Loader2 } from 'lucide-react';
import { useAppState } from './hooks/useAppState';
import { useSpeech } from './hooks/useSpeech';
import { Header } from './components/Header';
import { DesktopNavigation, MobileNavigation } from './components/Navigation';
import { ToastContainer } from './components/Toast';
import { ProfileModal } from './components/ProfileModal';
import { LearningCalendarModal } from './components/LearningCalendarModal';
import { AuthScreen } from './components/AuthScreen';
import { HomeTab } from './components/tabs/HomeTab';
import { StoriesTab } from './components/tabs/StoriesTab';
import { QuizTab } from './components/tabs/QuizTab';
import { JournalTab } from './components/tabs/JournalTab';
import { RewardsTab } from './components/tabs/RewardsTab';
import { AiAssistantTab } from './components/tabs/AiAssistantTab';
import { AdminTab } from './components/tabs/AdminTab';
import { UnitActivitiesMarquee } from './components/UnitActivitiesMarquee';

export default function App() {
  const [activeTab, setActiveTab] = useState('home');
  const [adminInitialSection, setAdminInitialSection] = useState('ranking');
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);

  const app = useAppState();
  const speech = useSpeech();

  useEffect(() => {
    if (app.isExamLocked && activeTab !== 'quiz') {
      speech.stop();
      setActiveTab('quiz');
      setIsCalendarOpen(false);
      setIsProfileOpen(false);
    }
  }, [app.isExamLocked, activeTab, speech]);

  const handleTabChange = (tabId) => {
    if (app.isExamLocked && tabId !== 'quiz') {
      app.showToast(
        'Đang trong Phòng Thi (20 phút) — đã khóa các mục khác (Chuyện kể, Trợ lý AI...) cho tới khi nộp bài!',
        'error'
      );
      return;
    }
    speech.stop();
    setActiveTab(tabId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (app.authStatus === 'checking') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-[#FAF6EE]">
        <Loader2 className="w-8 h-8 animate-spin text-flag-red" />
        <p className="text-xs font-semibold text-slate-600">
          Đang tải Sổ Tay Chiến Sĩ Học Tập Bác Hồ...
        </p>
      </div>
    );
  }

  if (app.authStatus !== 'authenticated' || !app.state) {
    return (
      <>
        <ToastContainer toasts={app.toasts} onDismiss={app.dismissToast} />
        <AuthScreen
          onLogin={async (creds) => {
            const u = await app.login(creds);
            setActiveTab(u?.role === 'admin' ? 'admin' : 'home');
          }}
          onRegister={async (payload) => {
            await app.register(payload);
            setActiveTab('home');
          }}
        />
      </>
    );
  }

  return (
    <div className="min-h-screen flex flex-col pb-20 md:pb-10">
      <Header
        profile={app.state.profile}
        role={app.state.role}
        points={app.state.points}
        streak={app.streak}
        isExamLocked={app.isExamLocked}
        onOpenProfile={() => setIsProfileOpen(true)}
        onOpenCalendar={() => setIsCalendarOpen(true)}
        onLogout={() => {
          speech.stop();
          app.logout();
          setActiveTab('home');
        }}
      />

      <DesktopNavigation
        activeTab={activeTab}
        onSelectTab={handleTabChange}
        isAdmin={app.isAdmin}
        isExamLocked={app.isExamLocked}
      />

      <ToastContainer toasts={app.toasts} onDismiss={app.dismissToast} />

      <main className="max-w-4xl mx-auto w-full px-4 py-5 flex-1">
        {activeTab === 'home' && (
          <HomeTab
            state={app.state}
            quotes={app.quotes}
            isAdmin={app.isAdmin}
            todayKey={app.todayKey}
            isCheckedInToday={app.isCheckedInToday}
            streak={app.streak}
            onClaimDaily={app.claimDailyCheckIn}
            onToggleAction={app.toggleDailyAction}
            onToggleFavorite={app.toggleFavoriteQuote}
            onOpenCalendar={() => setIsCalendarOpen(true)}
            onManageQuotes={() => {
              setAdminInitialSection('quotes');
              handleTabChange('admin');
            }}
            speech={speech}
          />
        )}

        {activeTab === 'stories' && (
          <StoriesTab
            state={app.state}
            stories={app.stories}
            speech={speech}
            onMarkListened={app.markStoryListened}
          />
        )}

        {activeTab === 'quiz' && (
          <QuizTab
            state={app.state}
            settings={app.settings}
            weeklyQuiz={app.weeklyQuiz}
            onStartQuiz={app.startWeeklyQuiz}
            onReportViolation={app.reportQuizViolation}
            onFinishQuiz={app.finishWeeklyQuiz}
            onRecordAnswer={app.recordWeeklyQuizAnswer}
            onGoToStories={() => handleTabChange('stories')}
          />
        )}

        {activeTab === 'journal' && (
          <JournalTab
            state={app.state}
            todayKey={app.todayKey}
            onAddEntry={app.addJournalEntry}
            onDeleteEntry={app.deleteJournalEntry}
            showToast={app.showToast}
          />
        )}

        {activeTab === 'rewards' && (
          <RewardsTab
            state={app.state}
            weeklyQuiz={app.weeklyQuiz}
            onRedeem={app.redeemReward}
            onOpenProfile={() => setIsProfileOpen(true)}
          />
        )}

        {activeTab === 'ai' && (
          <AiAssistantTab
            state={app.state}
            isAdmin={app.isAdmin}
            onSaveApiKey={app.updateGeminiApiKey}
            speech={speech}
            showToast={app.showToast}
          />
        )}

        {activeTab === 'admin' && app.isAdmin && (
          <AdminTab
            initialSection={adminInitialSection}
            onContentChanged={app.refreshBootstrap}
            showToast={app.showToast}
          />
        )}
      </main>

      {/* Băng truyền hình ảnh hoạt động đơn vị chạy liên tục ở cuối trang */}
      <UnitActivitiesMarquee
        photos={app.unitActivities}
        isAdmin={app.isAdmin}
        onContentChanged={app.refreshBootstrap}
        showToast={app.showToast}
      />

      <footer className="hidden md:block text-center text-[11px] text-slate-400 py-4 border-t border-amber-200/50">
        Sổ Tay Chiến Sĩ Học Tập Bác Hồ • Đẩy mạnh học tập, thực hành tư tưởng, đạo đức, phương pháp phong cách Hồ Chí Minh • Tài khoản:{' '}
        {app.state.profile.rank} {app.state.profile.name} (@{app.state.username})
      </footer>

      <MobileNavigation
        activeTab={activeTab}
        onSelectTab={handleTabChange}
        isAdmin={app.isAdmin}
        isExamLocked={app.isExamLocked}
      />

      <ProfileModal
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        profile={app.state.profile}
        onSave={app.updateProfile}
      />

      <LearningCalendarModal
        isOpen={isCalendarOpen}
        onClose={() => setIsCalendarOpen(false)}
        loginDates={app.state.loginDates || []}
        dailyLearningLog={app.state.dailyLearningLog || {}}
        completedActionsByDate={app.state.completedActionsByDate || {}}
        streak={app.streak}
        todayKey={app.todayKey}
      />
    </div>
  );
}
