import { useState, useEffect, useRef, useCallback } from 'react';
import {
  VIETNAMESE_VOICES,
  DEFAULT_VOICE_ID,
  getVoiceById,
} from '../data/voices';

const VOICE_STORAGE_KEY = 'so_tay_vietnamese_voice_id';

export function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function setPreservesPitch(audio, preserve) {
  try {
    if ('preservesPitch' in audio) audio.preservesPitch = preserve;
    if ('mozPreservesPitch' in audio) audio.mozPreservesPitch = preserve;
    if ('webkitPreservesPitch' in audio) audio.webkitPreservesPitch = preserve;
  } catch {
    // Ignore unsupported browser property
  }
}

export function useSpeech() {
  const [selectedVoiceId, setSelectedVoiceId] = useState(() => {
    try {
      const saved = localStorage.getItem(VOICE_STORAGE_KEY);
      if (saved && VIETNAMESE_VOICES.some((v) => v.id === saved)) return saved;
    } catch {
      // Ignore storage error
    }
    return DEFAULT_VOICE_ID;
  });

  const [rate, setRateState] = useState(1.0);
  const [status, setStatus] = useState('idle'); // 'idle' | 'loading' | 'playing' | 'paused'
  const [progress, setProgress] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [activeId, setActiveId] = useState(null);
  const [error, setError] = useState('');

  const audioRef = useRef(null);
  const abortRef = useRef(null);
  const blobCacheRef = useRef(new Map());
  const lastPlaybackRef = useRef(null); // { text, id, onComplete }
  const onCompleteRef = useRef(null);
  const lastTimeRef = useRef(0);
  const maxNaturalTimeRef = useRef(0);
  const currentEngineRef = useRef('edge');
  const currentVoiceRef = useRef(getVoiceById(selectedVoiceId));
  const ttsApiUnavailableRef = useRef(false);

  // Web Audio EQ nodes for authentic Male/Female timbre shaping when fallback is used
  const audioCtxRef = useRef(null);
  const bassFilterRef = useRef(null);
  const presenceFilterRef = useRef(null);
  const trebleFilterRef = useRef(null);

  const selectedVoice = getVoiceById(selectedVoiceId);

  useEffect(() => {
    currentVoiceRef.current = selectedVoice;
    try {
      localStorage.setItem(VOICE_STORAGE_KEY, selectedVoiceId);
    } catch {
      // Ignore
    }
  }, [selectedVoiceId, selectedVoice]);

  const ensureWebAudioChain = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || typeof window === 'undefined') return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    if (!audioCtxRef.current) {
      try {
        const ctx = new AudioCtx();
        const source = ctx.createMediaElementSource(audio);

        const bass = ctx.createBiquadFilter();
        bass.type = 'lowshelf';
        bass.frequency.value = 185;

        const presence = ctx.createBiquadFilter();
        presence.type = 'peaking';
        presence.frequency.value = 1400;
        presence.Q.value = 1.1;

        const treble = ctx.createBiquadFilter();
        treble.type = 'highshelf';
        treble.frequency.value = 3400;

        source.connect(bass);
        bass.connect(presence);
        presence.connect(treble);
        treble.connect(ctx.destination);

        audioCtxRef.current = ctx;
        bassFilterRef.current = bass;
        presenceFilterRef.current = presence;
        trebleFilterRef.current = treble;
      } catch {
        // Fallback gracefully to plain HTMLAudioElement
      }
    }

    if (audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {});
    }
  }, []);

  const applyVoiceAcoustics = useCallback(
    (voice, engine, userRate) => {
      const audio = audioRef.current;
      if (!audio) return;

      const useShaper = engine === 'google-fallback' || engine === 'google';
      const profile = voice?.fallbackAudio || {
        preservesPitch: true,
        pitchRate: 1.0,
        bassDb: 0,
        presenceDb: 0,
        trebleDb: 0,
      };

      if (useShaper) {
        setPreservesPitch(audio, profile.preservesPitch);
        // Combine vocal-tract pitch rate with user speed multiplier cleanly
        const combinedRate = Math.max(0.65, Math.min(1.6, profile.pitchRate * userRate));
        audio.playbackRate = combinedRate;

        if (bassFilterRef.current) bassFilterRef.current.gain.value = profile.bassDb || 0;
        if (presenceFilterRef.current) presenceFilterRef.current.gain.value = profile.presenceDb || 0;
        if (trebleFilterRef.current) trebleFilterRef.current.gain.value = profile.trebleDb || 0;
      } else {
        // Pure authentic Microsoft Edge Neural voice
        setPreservesPitch(audio, true);
        audio.playbackRate = userRate;
        if (bassFilterRef.current) bassFilterRef.current.gain.value = 0;
        if (presenceFilterRef.current) presenceFilterRef.current.gain.value = 0;
        if (trebleFilterRef.current) trebleFilterRef.current.gain.value = 0;
      }
    },
    []
  );

  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'auto';
    audioRef.current = audio;

    const handleLoadedMetadata = () => {
      if (Number.isFinite(audio.duration)) {
        setDuration(audio.duration);
      }
    };

    const handleTimeUpdate = () => {
      const t = audio.currentTime || 0;
      if (t >= lastTimeRef.current && t - lastTimeRef.current <= 2.2) {
        maxNaturalTimeRef.current = Math.max(maxNaturalTimeRef.current, t);
      }
      lastTimeRef.current = t;
      setCurrentTime(t);
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
        setProgress(Math.min(100, Math.round((t / audio.duration) * 100)));
      }
    };

    const handleEnded = () => {
      setStatus('idle');
      setProgress(100);
      const dur = audio.duration;
      const listenedEnough =
        !Number.isFinite(dur) || dur <= 0 || maxNaturalTimeRef.current >= dur * 0.85;
      if (onCompleteRef.current && listenedEnough) {
        const cb = onCompleteRef.current;
        onCompleteRef.current = null;
        cb();
      }
    };

    const handleError = () => {
      setStatus('idle');
      setError('Không phát được tệp âm thanh tiếng Việt.');
    };

    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('error', handleError);

    return () => {
      if (abortRef.current) abortRef.current.abort();
      audio.pause();
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('error', handleError);
      for (const entry of blobCacheRef.current.values()) {
        URL.revokeObjectURL(entry.url);
      }
      blobCacheRef.current.clear();
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const setRate = useCallback(
    (newRate) => {
      setRateState(newRate);
      applyVoiceAcoustics(currentVoiceRef.current, currentEngineRef.current, newRate);
    },
    [applyVoiceAcoustics]
  );

  const stop = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    onCompleteRef.current = null;
    setStatus('idle');
    setProgress(0);
    setCurrentTime(0);
    setDuration(0);
    setActiveId(null);
    setError('');
  }, []);

  const speakWithBrowserFallback = useCallback(
    (text, id, onComplete) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        setStatus('idle');
        setError('Trình duyệt không hỗ trợ phát giọng nói ngoại tuyến.');
        return false;
      }
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'vi-VN';
      const voiceProfile = currentVoiceRef.current;
      utterance.rate = Math.max(0.7, Math.min(1.5, rate));
      utterance.pitch = voiceProfile?.gender === 'Nam' ? 0.85 : 1.05;
      const voices = window.speechSynthesis.getVoices();
      const viVoice = voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('vi'));
      if (viVoice) utterance.voice = viVoice;

      utterance.onstart = () => {
        setStatus('playing');
        setActiveId(id);
      };
      utterance.onend = () => {
        setStatus('idle');
        setProgress(100);
        if (onComplete) onComplete();
      };
      utterance.onerror = () => {
        setStatus('idle');
      };
      window.speechSynthesis.speak(utterance);
      return true;
    },
    [rate]
  );

  const speak = useCallback(
    async (text, id = 'default', onComplete, overrideVoiceId) => {
      const cleaned = String(text || '').trim();
      if (!cleaned) return false;

      const voiceIdToUse = overrideVoiceId || selectedVoiceId;
      const voiceObj = getVoiceById(voiceIdToUse);
      currentVoiceRef.current = voiceObj;

      if (abortRef.current) {
        abortRef.current.abort();
      }
      if (audioRef.current) {
        audioRef.current.pause();
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }

      lastPlaybackRef.current = { text: cleaned, id, onComplete };
      onCompleteRef.current = onComplete || null;
      lastTimeRef.current = 0;
      maxNaturalTimeRef.current = 0;
      setError('');
      setActiveId(id);
      setProgress(0);
      setCurrentTime(0);
      setDuration(0);

      const cacheKey = `${voiceIdToUse}::${cleaned}`;
      let cachedEntry = blobCacheRef.current.get(cacheKey);

      if (!cachedEntry) {
        // Nếu đang mất mạng (Offline) hoặc không có API TTS cục bộ (ví dụ bản static trên Vercel)
        // chuyển ngay sang giọng đọc nội bộ của trình duyệt (0ms trễ, không lỗi 404)
        const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
        if (isOffline || ttsApiUnavailableRef.current) {
          return speakWithBrowserFallback(cleaned, id, onComplete);
        }

        setStatus('loading');
        const controller = new AbortController();
        abortRef.current = controller;

        try {
          const response = await fetch('/api/tts', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text: cleaned, voiceId: voiceIdToUse }),
            signal: controller.signal,
          });

          if (!response.ok) {
            if (response.status === 404 || response.status === 405) {
              ttsApiUnavailableRef.current = true;
            }
            throw new Error(`HTTP ${response.status}`);
          }

          const blob = await response.blob();
          const engineHeader = response.headers.get('X-TTS-Engine') || voiceObj.engine;
          const url = URL.createObjectURL(blob);
          cachedEntry = { url, engine: engineHeader };

          // Cache genuine audio (or google-vi) cleanly
          if (engineHeader !== 'google-fallback') {
            blobCacheRef.current.set(cacheKey, cachedEntry);
          }
        } catch (err) {
          if (err?.name === 'AbortError') return false;
          return speakWithBrowserFallback(cleaned, id, onComplete);
        } finally {
          if (abortRef.current === controller) {
            abortRef.current = null;
          }
        }
      }

      const audio = audioRef.current;
      if (!audio) return false;

      ensureWebAudioChain();
      currentEngineRef.current = cachedEntry.engine;
      audio.src = cachedEntry.url;
      applyVoiceAcoustics(voiceObj, cachedEntry.engine, rate);

      try {
        await audio.play();
        // Re-apply after play() because some Chromium builds reset playbackRate on new src load
        applyVoiceAcoustics(voiceObj, cachedEntry.engine, rate);
        setStatus('playing');
        return true;
      } catch (playErr) {
        setStatus('idle');
        setError('Trình duyệt chặn tự động phát âm thanh, vui lòng nhấn nút Phát lại.');
        console.warn('[Audio play error]', playErr);
        return false;
      }
    },
    [selectedVoiceId, rate, ensureWebAudioChain, applyVoiceAcoustics, speakWithBrowserFallback]
  );

  const selectVoice = useCallback(
    (voiceId, { autoPreview = false, replayIfPlaying = true } = {}) => {
      setSelectedVoiceId(voiceId);
      const voice = getVoiceById(voiceId);
      currentVoiceRef.current = voice;

      if (
        replayIfPlaying &&
        (status === 'playing' || status === 'paused' || status === 'loading') &&
        lastPlaybackRef.current &&
        activeId &&
        !activeId.startsWith('voice-preview-')
      ) {
        const { text, id, onComplete } = lastPlaybackRef.current;
        speak(text, id, onComplete, voiceId);
      } else if (autoPreview) {
        speak(voice.sampleText, `voice-preview-${voiceId}`, null, voiceId);
      }
    },
    [status, activeId, speak]
  );

  const previewVoice = useCallback(
    (voiceId) => {
      const voice = getVoiceById(voiceId);
      setSelectedVoiceId(voiceId);
      currentVoiceRef.current = voice;
      speak(voice.sampleText, `voice-preview-${voiceId}`, null, voiceId);
    },
    [speak]
  );

  const pause = useCallback(() => {
    if (audioRef.current && !audioRef.current.paused) {
      audioRef.current.pause();
      setStatus('paused');
    } else if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.pause();
      setStatus('paused');
    }
  }, []);

  const resume = useCallback(async () => {
    if (audioRef.current && audioRef.current.src) {
      try {
        ensureWebAudioChain();
        applyVoiceAcoustics(currentVoiceRef.current, currentEngineRef.current, rate);
        await audioRef.current.play();
        setStatus('playing');
      } catch {
        setStatus('idle');
      }
    } else if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.resume();
      setStatus('playing');
    }
  }, [rate, ensureWebAudioChain, applyVoiceAcoustics]);

  const seek = useCallback((percent, { allowForward = true } = {}) => {
    const audio = audioRef.current;
    if (!audio || !Number.isFinite(audio.duration) || audio.duration <= 0) return;
    const clamped = Math.max(0, Math.min(100, percent));
    let targetTime = (clamped / 100) * audio.duration;
    if (!allowForward && targetTime > maxNaturalTimeRef.current) {
      targetTime = maxNaturalTimeRef.current;
    }
    audio.currentTime = targetTime;
    lastTimeRef.current = targetTime;
    setCurrentTime(targetTime);
    setProgress(Math.round((targetTime / audio.duration) * 100));
  }, []);

  return {
    isSupported: true,
    voices: VIETNAMESE_VOICES,
    selectedVoiceId,
    selectedVoice,
    selectVoice,
    previewVoice,
    rate,
    setRate,
    status,
    progress,
    currentTime,
    duration,
    activeId,
    error,
    speak,
    pause,
    resume,
    stop,
    seek,
  };
}
