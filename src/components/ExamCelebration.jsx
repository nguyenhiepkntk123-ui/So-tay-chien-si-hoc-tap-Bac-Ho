import { useEffect, useRef } from 'react';

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  try {
    const ctx = new Ctx();
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  } catch {
    return null;
  }
}

// Nhạc chúc mừng + tiếng pháo hoa rộn ràng cho người đạt điểm cao (>= 80/100)
export function playVictoryFireworksSound() {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  // Bright victory fanfare arpeggio (C5 - E5 - G5 - C6)
  const notes = [
    { freq: 523.25, start: 0.0, dur: 0.16 },
    { freq: 659.25, start: 0.14, dur: 0.16 },
    { freq: 783.99, start: 0.28, dur: 0.16 },
    { freq: 1046.5, start: 0.44, dur: 0.55 },
    { freq: 783.99, start: 0.44, dur: 0.55 },
  ];

  notes.forEach(({ freq, start, dur }) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now + start);
    gain.gain.setValueAtTime(0.001, now + start);
    gain.gain.exponentialRampToValueAtTime(0.18, now + start + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + start + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + start);
    osc.stop(now + start + dur + 0.04);
  });

  // 3 festive firework pop bursts using filtered white noise
  [0.25, 0.95, 1.65].forEach((offset) => {
    const bufferSize = Math.floor(ctx.sampleRate * 0.28);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.06));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(900 + Math.random() * 600, now + offset);
    filter.Q.value = 0.8;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.22, now + offset);
    gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.28);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now + offset);
  });

  setTimeout(() => {
    ctx.close().catch(() => {});
  }, 2600);
}

// Âm thanh FAIL / còi báo sai nhói tai dành cho bài thi không đạt (< 10 câu đúng)
export function playHarshFailSound() {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  // Sharp, piercing dissonant game-show fail buzzer (high screech + harsh tritone drop)
  const bursts = [
    { start: 0.0, dur: 0.26, f1: 1180, f2: 1245, endF1: 920, endF2: 970 },
    { start: 0.3, dur: 0.26, f1: 940, f2: 995, endF1: 710, endF2: 755 },
    { start: 0.6, dur: 0.72, f1: 680, f2: 725, endF1: 185, endF2: 198 },
  ];

  bursts.forEach(({ start, dur, f1, f2, endF1, endF2 }) => {
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const highPass = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc1.type = 'sawtooth';
    osc2.type = 'square';

    osc1.frequency.setValueAtTime(f1, now + start);
    osc1.frequency.exponentialRampToValueAtTime(endF1, now + start + dur);

    osc2.frequency.setValueAtTime(f2, now + start);
    osc2.frequency.exponentialRampToValueAtTime(endF2, now + start + dur);

    // Emphasize upper-mid harshness (~2kHz) for unmistakable "nhói tai" buzzer feel at safe gain
    highPass.type = 'peaking';
    highPass.frequency.value = 2100;
    highPass.gain.value = 9;
    highPass.Q.value = 1.4;

    gain.gain.setValueAtTime(0.001, now + start);
    gain.gain.linearRampToValueAtTime(0.24, now + start + 0.015);
    gain.gain.setValueAtTime(0.22, now + start + dur * 0.78);
    gain.gain.exponentialRampToValueAtTime(0.001, now + start + dur);

    osc1.connect(highPass);
    osc2.connect(highPass);
    highPass.connect(gain);
    gain.connect(ctx.destination);

    osc1.start(now + start);
    osc2.start(now + start);
    osc1.stop(now + start + dur + 0.03);
    osc2.stop(now + start + dur + 0.03);
  });

  setTimeout(() => {
    ctx.close().catch(() => {});
  }, 1700);
}

// Tiếng chuông nhẹ khi đạt mức trung bình (10-15 câu đúng)
export function playPassChimeSound() {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  [523.25, 659.25].forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now + i * 0.14);
    gain.gain.setValueAtTime(0.14, now + i * 0.14);
    gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.14 + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + i * 0.14);
    osc.stop(now + i * 0.14 + 0.38);
  });
  setTimeout(() => {
    ctx.close().catch(() => {});
  }, 900);
}

// Hình động Pháo Hoa rực rỡ (Canvas) phủ toàn màn hình trong ~5.5 giây
export function FireworksCanvas({ active, onDone }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const palette = ['#FACC15', '#EF4444', '#F59E0B', '#34D399', '#FDE047', '#FB7185', '#FFFFFF'];
    const particles = [];

    const spawnBurst = (x, y) => {
      const count = 48;
      const baseColor = palette[Math.floor(Math.random() * palette.length)];
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.18;
        const speed = 2.2 + Math.random() * 5.2;
        particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 1,
          decay: 0.012 + Math.random() * 0.012,
          size: 2.2 + Math.random() * 2.5,
          color: Math.random() > 0.35 ? baseColor : palette[Math.floor(Math.random() * palette.length)],
        });
      }
    };

    // Launch multiple bursts across the screen over 4.2 seconds
    const burstTimers = [];
    const scheduleBurst = (delayMs) => {
      const id = setTimeout(() => {
        const x = window.innerWidth * (0.15 + Math.random() * 0.7);
        const y = window.innerHeight * (0.14 + Math.random() * 0.38);
        spawnBurst(x, y);
      }, delayMs);
      burstTimers.push(id);
    };

    [50, 260, 580, 950, 1400, 1850, 2350, 2900, 3450, 3950].forEach(scheduleBurst);

    let rafId = 0;
    const startedAt = Date.now();
    const TOTAL_MS = 5600;

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.065; // gravity
        p.vx *= 0.985;
        p.alpha -= p.decay;

        if (p.alpha <= 0) {
          particles.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.fillStyle = p.color;
        ctx.shadowBlur = 10;
        ctx.shadowColor = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (Date.now() - startedAt < TOTAL_MS || particles.length > 0) {
        rafId = requestAnimationFrame(render);
      } else if (onDone) {
        onDone();
      }
    };

    rafId = requestAnimationFrame(render);

    return () => {
      burstTimers.forEach(clearTimeout);
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [active, onDone]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 z-[85] pointer-events-none"
      aria-hidden="true"
    />
  );
}
