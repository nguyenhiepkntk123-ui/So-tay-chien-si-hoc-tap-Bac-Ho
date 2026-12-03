import { Volume2, Loader2, Mic, Check } from 'lucide-react';

export function VoicePicker({ speech, compact = false }) {
  if (compact) {
    return (
      <div className="flex flex-wrap items-center justify-center gap-2 bg-amber-50/70 border border-amber-200/80 rounded-xl px-3 py-2 text-xs">
        <span className="inline-flex items-center gap-1 font-semibold text-amber-900">
          <Mic className="w-3.5 h-3.5 text-flag-red" /> Giọng tiếng Việt:
        </span>
        <select
          value={speech.selectedVoiceId}
          onChange={(e) => speech.selectVoice(e.target.value, { replayIfPlaying: true })}
          className="bg-white border border-amber-300 rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-800 focus:outline-none focus:border-flag-red cursor-pointer"
          aria-label="Chọn giọng đọc tiếng Việt"
        >
          {speech.voices.map((v) => (
            <option key={v.id} value={v.id}>
              {v.name} ({v.gender})
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => speech.previewVoice(speech.selectedVoiceId)}
          disabled={speech.status === 'loading'}
          className="px-2.5 py-1 rounded-lg bg-white hover:bg-red-50 text-flag-red border border-red-200 font-semibold transition inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
        >
          {speech.status === 'loading' &&
          speech.activeId === `voice-preview-${speech.selectedVoiceId}` ? (
            <Loader2 className="w-3 h-3 animate-spin" />
          ) : (
            <Volume2 className="w-3 h-3" />
          )}
          Nghe thử
        </button>
      </div>
    );
  }

  return (
    <div className="bg-white/90 rounded-xl p-3.5 border border-amber-200/80 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-bold text-flag-dark flex items-center gap-1.5">
          <Mic className="w-3.5 h-3.5 text-flag-red" />
          Chọn giọng đọc Tiếng Việt AI (nhấn loa để nghe thử)
        </p>
        <span className="text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full">
          100% Tiếng Việt chuẩn
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
        {speech.voices.map((voice) => {
          const isSelected = speech.selectedVoiceId === voice.id;
          const isPreviewing =
            speech.activeId === `voice-preview-${voice.id}` &&
            (speech.status === 'loading' || speech.status === 'playing');

          return (
            <div
              key={voice.id}
              onClick={() => speech.selectVoice(voice.id, { replayIfPlaying: true })}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  speech.selectVoice(voice.id, { replayIfPlaying: true });
                }
              }}
              className={`p-2.5 rounded-xl border text-left transition cursor-pointer flex items-start justify-between gap-2 ${
                isSelected
                  ? 'bg-red-50/80 border-flag-red shadow-xs'
                  : 'bg-white border-slate-200 hover:border-flag-gold hover:bg-amber-50/40'
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span
                    className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                      voice.gender === 'Nam'
                        ? 'bg-army-green/15 text-army-olive'
                        : 'bg-amber-100 text-amber-900'
                    }`}
                  >
                    {voice.gender}
                  </span>
                  <p className="text-xs font-bold text-slate-900 truncate">{voice.name}</p>
                  {isSelected && (
                    <Check className="w-3.5 h-3.5 text-flag-red flex-shrink-0" />
                  )}
                </div>
                <p className="text-[11px] text-slate-500 mt-1 line-clamp-2 leading-snug">
                  {voice.style}
                </p>
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  speech.previewVoice(voice.id);
                }}
                title={`Nghe thử giọng ${voice.name}`}
                className={`p-1.5 rounded-lg border flex-shrink-0 transition cursor-pointer ${
                  isPreviewing
                    ? 'red-gradient text-white border-flag-red'
                    : 'bg-amber-50 text-flag-red border-amber-200 hover:bg-flag-red hover:text-white'
                }`}
              >
                {speech.status === 'loading' && isPreviewing ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
