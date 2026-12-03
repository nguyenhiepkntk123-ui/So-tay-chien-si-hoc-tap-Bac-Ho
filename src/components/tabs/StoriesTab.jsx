import { useState, useMemo, useEffect } from 'react';
import {
  Headphones,
  Play,
  Pause,
  Square,
  Volume2,
  CheckCircle2,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Gauge,
  Sparkles,
  Loader2,
  FileText,
} from 'lucide-react';
import { formatTime } from '../../hooks/useSpeech';
import { VoicePicker } from '../VoicePicker';

export function StoriesTab({ state, stories, speech, onMarkListened }) {
  const [selectedCategory, setSelectedCategory] = useState('Tất cả');
  const [currentStory, setCurrentStory] = useState(stories[0]);
  const [expandedStoryId, setExpandedStoryId] = useState(stories[0]?.id || null);
  const [showVoicePanel, setShowVoicePanel] = useState(true);

  useEffect(() => {
    if (stories.length > 0 && (!currentStory || !stories.some((s) => s.id === currentStory.id))) {
      setCurrentStory(stories[0]);
      setExpandedStoryId(stories[0].id);
    }
  }, [stories, currentStory]);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(stories.map((s) => s.category).filter(Boolean)));
    return ['Tất cả', ...unique];
  }, [stories]);

  const filteredStories =
    selectedCategory === 'Tất cả'
      ? stories
      : stories.filter((s) => s.category === selectedCategory);

  const activeStory = currentStory || stories[0];
  const currentStoryAudioId = activeStory ? `story-${activeStory.id}` : '';
  const isCurrentActive = speech.activeId === currentStoryAudioId;
  const isLoadingCurrent = speech.status === 'loading' && isCurrentActive;
  const isPlayingCurrent = speech.status === 'playing' && isCurrentActive;
  const isPausedCurrent = speech.status === 'paused' && isCurrentActive;

  const playStory = (story) => {
    setCurrentStory(story);
    setExpandedStoryId(story.id);
    speech.speak(
      `${story.title}. ${story.content}`,
      `story-${story.id}`,
      () => onMarkListened(story.id, story.title)
    );
  };

  const handleTogglePlay = () => {
    if (!activeStory || isLoadingCurrent) return;
    if (isPlayingCurrent) {
      speech.pause();
    } else if (isPausedCurrent) {
      speech.resume();
    } else {
      playStory(activeStory);
    }
  };

  const progressPct = isCurrentActive ? speech.progress : 0;

  return (
    <div className="space-y-4 animate-fade-in">
      <div className="ceremonial-card rounded-2xl p-5 border border-amber-200/80">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-flag-dark flex items-center gap-2">
              <Headphones className="w-5 h-5 text-flag-red" /> Kho Chuyện Kể Về Bác
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Giọng đọc AI tiếng Việt tự nhiên — tự động cập nhật thêm câu chuyện mới từ Google Docs / .docx của đơn vị.
            </p>
          </div>
          <span className="text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 px-3 py-1 rounded-full">
            Đã nghe {state.listenedStoryIds.length}/{stories.length} chuyện
          </span>
        </div>

        {/* Trình phát Audio Player MP3 Tiếng Việt */}
        {activeStory && (
          <div className="bg-gradient-to-br from-amber-50 to-orange-50/70 rounded-xl p-4 border border-amber-200/90 mb-4 shadow-xs space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-bold text-amber-800 uppercase tracking-wider flex items-center gap-1.5">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isPlayingCurrent
                        ? 'bg-flag-red animate-pulse'
                        : isLoadingCurrent
                        ? 'bg-amber-500 animate-ping'
                        : 'bg-amber-400'
                    }`}
                  />
                  {isLoadingCurrent
                    ? 'Đang tạo giọng đọc tiếng Việt...'
                    : isPlayingCurrent
                    ? `Đang phát • ${speech.selectedVoice.name}`
                    : isPausedCurrent
                    ? 'Đang tạm dừng'
                    : `Sẵn sàng phát • ${speech.selectedVoice.name}`}
                </p>
                <h4 className="font-serif font-bold text-slate-900 text-base truncate mt-0.5">
                  {activeStory.title}
                </h4>
                <p className="text-[11px] text-slate-600">
                  {activeStory.category} • {activeStory.duration}
                </p>
              </div>

              <div className="flex items-center gap-2 flex-shrink-0">
                <button
                  onClick={handleTogglePlay}
                  disabled={isLoadingCurrent}
                  className="w-11 h-11 rounded-full red-gradient text-white flex items-center justify-center shadow-md hover:scale-105 disabled:opacity-75 transition cursor-pointer"
                  aria-label={isPlayingCurrent ? 'Tạm dừng' : 'Phát câu chuyện'}
                >
                  {isLoadingCurrent ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : isPlayingCurrent ? (
                    <Pause className="w-5 h-5 fill-current" />
                  ) : (
                    <Play className="w-5 h-5 fill-current ml-0.5" />
                  )}
                </button>
                <button
                  onClick={speech.stop}
                  className="w-9 h-9 rounded-full bg-white border border-amber-200 text-slate-700 flex items-center justify-center hover:bg-amber-100 transition cursor-pointer"
                  aria-label="Dừng phát"
                >
                  <Square className="w-3.5 h-3.5 fill-current" />
                </button>
              </div>
            </div>

            <div className="space-y-1">
              <input
                type="range"
                min={0}
                max={100}
                value={progressPct}
                onChange={(e) =>
                  speech.seek(Number(e.target.value), {
                    allowForward: state.listenedStoryIds.includes(activeStory.id),
                  })
                }
                disabled={!isCurrentActive || speech.duration <= 0}
                className="w-full h-2 accent-flag-red cursor-pointer disabled:cursor-default"
                aria-label="Tua tiến trình câu chuyện"
              />
              <div className="flex justify-between text-[11px] font-medium text-amber-900/80 tabular-nums">
                <span>{isCurrentActive ? formatTime(speech.currentTime) : '00:00'}</span>
                {!state.listenedStoryIds.includes(activeStory.id) && isCurrentActive && (
                  <span className="text-[10px] text-flag-red font-semibold">
                    Nghe hết câu chuyện để hoàn thành (+10đ)
                  </span>
                )}
                <span>
                  {isCurrentActive && speech.duration > 0
                    ? formatTime(speech.duration)
                    : activeStory.duration}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] pt-1 border-t border-amber-200/70">
              <div className="flex items-center gap-1.5">
                <Gauge className="w-3.5 h-3.5 text-amber-800" />
                <span className="text-amber-900 font-medium">Tốc độ:</span>
                {[0.85, 1.0, 1.15, 1.3].map((r) => (
                  <button
                    key={r}
                    onClick={() => speech.setRate(r)}
                    className={`px-2 py-0.5 rounded-md font-semibold transition cursor-pointer ${
                      speech.rate === r
                        ? 'bg-flag-red text-white'
                        : 'bg-white/90 text-slate-700 border border-amber-200 hover:bg-amber-100'
                    }`}
                  >
                    {r === 1 ? '1.0x' : `${r}x`}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setShowVoicePanel((v) => !v)}
                className="px-2.5 py-1 rounded-lg bg-white border border-amber-300 text-flag-dark font-semibold hover:bg-amber-100 transition inline-flex items-center gap-1 cursor-pointer"
              >
                Đổi giọng đọc ({speech.selectedVoice.shortLabel})
                {showVoicePanel ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>
            </div>

            {speech.error && (
              <p className="text-[11px] text-red-700 bg-red-50 border border-red-200 rounded-lg px-2.5 py-1.5">
                {speech.error}
              </p>
            )}
          </div>
        )}

        {showVoicePanel && (
          <div className="mb-5 animate-fade-in">
            <VoicePicker speech={speech} />
          </div>
        )}

        {/* Bộ lọc chủ đề */}
        <div className="flex gap-1.5 overflow-x-auto pb-2 mb-3">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-flag-red text-white border-flag-red shadow-xs'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-flag-gold'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Danh sách câu chuyện */}
        <div className="space-y-3">
          {filteredStories.map((story) => {
            const listened = state.listenedStoryIds.includes(story.id);
            const isSelected = activeStory?.id === story.id;
            const isExpanded = expandedStoryId === story.id;

            return (
              <div
                key={story.id}
                className={`rounded-xl border transition overflow-hidden ${
                  isSelected
                    ? 'border-flag-gold bg-amber-50/40 shadow-xs'
                    : 'border-slate-200 bg-white hover:border-amber-300'
                }`}
              >
                <div className="p-4 flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 mb-1">
                      <span className="text-[10px] font-bold text-army-green bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                        {story.category}
                      </span>
                      {(story.sourceType === 'google-docs' || story.sourceType === 'docx-file') && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-blue-800 bg-blue-50 px-2 py-0.5 rounded-full border border-blue-200">
                          <FileText className="w-3 h-3" />
                          {story.sourceType === 'google-docs' ? 'Google Docs' : 'DOCX'}
                        </span>
                      )}
                      <span className="text-[10px] text-slate-500">{story.duration}</span>
                      {listened && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 bg-emerald-100/80 px-2 py-0.5 rounded-full">
                          <CheckCircle2 className="w-3 h-3" /> Đã nghe xong (+10đ)
                        </span>
                      )}
                    </div>
                    <h4 className="font-serif font-bold text-slate-900 text-sm sm:text-base">
                      {story.title}
                    </h4>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                      {story.summary}
                    </p>
                  </div>

                  <div className="flex flex-col items-center gap-1.5 flex-shrink-0">
                    <button
                      onClick={() => playStory(story)}
                      title="Nghe câu chuyện này bằng giọng tiếng Việt"
                      className={`p-2.5 rounded-full transition shadow-xs cursor-pointer ${
                        isSelected && (isPlayingCurrent || isLoadingCurrent)
                          ? 'red-gradient text-white'
                          : 'bg-red-50 text-flag-red hover:bg-flag-red hover:text-white'
                      }`}
                    >
                      {isSelected && isLoadingCurrent ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Volume2 className="w-4 h-4" />
                      )}
                    </button>
                    <button
                      onClick={() => setExpandedStoryId(isExpanded ? null : story.id)}
                      className="text-[11px] font-medium text-slate-500 hover:text-flag-red flex items-center gap-0.5 cursor-pointer"
                    >
                      <BookOpen className="w-3 h-3" />
                      {isExpanded ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="px-4 pb-4 pt-2 border-t border-amber-200/60 bg-white/80 space-y-3 animate-fade-in">
                    <p className="font-serif text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                      {story.content}
                    </p>
                    <div className="p-3 rounded-lg bg-army-olive/5 border border-army-green/20 flex items-start gap-2">
                      <Sparkles className="w-4 h-4 text-army-green flex-shrink-0 mt-0.5" />
                      <p className="text-xs text-army-olive leading-relaxed">
                        <strong className="font-bold">Bài học rút ra:</strong> {story.lesson}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
