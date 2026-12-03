import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import { getVoiceById } from '../src/data/voices.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DISK_CACHE_DIR = path.join(__dirname, 'data', 'tts-cache');

const audioCache = new Map();
const MAX_CACHE_ENTRIES = 80;

function escapeXmlForSsml(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function cleanTextForSpeech(rawText) {
  return String(rawText || '')
    .replace(/[•▪◦]/g, ', ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 3500);
}

function getCacheHash(voice, cleanedText) {
  return crypto
    .createHash('sha1')
    .update(
      `${voice.id}|${voice.edgeVoice || voice.engine}|${voice.pitch || ''}|${voice.rate || ''}|${cleanedText}`
    )
    .digest('hex');
}

function readDiskCache(hash) {
  try {
    const p = path.join(DISK_CACHE_DIR, `${hash}.mp3`);
    if (fs.existsSync(p)) {
      const buf = fs.readFileSync(p);
      if (buf.length > 256) return buf;
    }
  } catch {
    // Ignore disk cache errors
  }
  return null;
}

function writeDiskCache(hash, buffer) {
  try {
    if (!fs.existsSync(DISK_CACHE_DIR)) {
      fs.mkdirSync(DISK_CACHE_DIR, { recursive: true });
    }
    fs.writeFileSync(path.join(DISK_CACHE_DIR, `${hash}.mp3`), buffer);
  } catch {
    // Ignore read-only filesystem errors
  }
}

async function synthesizeWithEdgeFast(text, voice) {
  const tts = new MsEdgeTTS({ connectionTimeoutMs: 3200, synthesisTimeoutMs: 7000 });
  try {
    await tts.setMetadata(
      voice.edgeVoice,
      OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3
    );

    const safeText = escapeXmlForSsml(text);
    const { audioStream } = tts.toStream(safeText, {
      pitch: voice.pitch || '+0Hz',
      rate: voice.rate || '+0%',
    });

    const chunks = [];
    await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error('Edge TTS fast timeout'));
      }, 6500);

      audioStream.on('data', (chunk) => chunks.push(Buffer.from(chunk)));
      audioStream.on('end', () => {
        clearTimeout(timeout);
        resolve();
      });
      audioStream.on('error', (err) => {
        clearTimeout(timeout);
        reject(err);
      });
    });

    const buffer = Buffer.concat(chunks);
    if (buffer.length < 256) {
      throw new Error('Empty audio stream from Edge TTS');
    }
    return buffer;
  } finally {
    try {
      tts.close();
    } catch {
      // Ignore close errors
    }
  }
}

function splitTextIntoChunks(text, maxLen = 180) {
  const sentences = text.match(/[^.!?;:\n]+[.!?;:\n]*/g) || [text];
  const chunks = [];
  let current = '';

  for (const sentence of sentences) {
    const trimmed = sentence.trim();
    if (!trimmed) continue;

    if ((current + ' ' + trimmed).trim().length <= maxLen) {
      current = (current + ' ' + trimmed).trim();
    } else {
      if (current) chunks.push(current);
      if (trimmed.length <= maxLen) {
        current = trimmed;
      } else {
        const words = trimmed.split(/\s+/);
        let sub = '';
        for (const w of words) {
          if ((sub + ' ' + w).trim().length <= maxLen) {
            sub = (sub + ' ' + w).trim();
          } else {
            if (sub) chunks.push(sub);
            sub = w;
          }
        }
        current = sub;
      }
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

async function synthesizeWithGoogleVi(text) {
  const chunks = splitTextIntoChunks(text, 180);
  const buffers = [];

  for (const chunk of chunks) {
    const url = `https://translate.googleapis.com/translate_tts?client=gtx&ie=UTF-8&tl=vi&q=${encodeURIComponent(
      chunk
    )}`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
    });
    if (!res.ok) {
      throw new Error(`Google Vietnamese TTS HTTP ${res.status}`);
    }
    const arrayBuf = await res.arrayBuffer();
    buffers.push(Buffer.from(arrayBuf));
  }

  return Buffer.concat(buffers);
}

export async function synthesizeVietnameseSpeech({ text, voiceId }) {
  const cleaned = cleanTextForSpeech(text);
  if (!cleaned) {
    throw new Error('Nội dung cần đọc không được để trống.');
  }

  const voice = getVoiceById(voiceId);
  const hash = getCacheHash(voice, cleaned);

  // 1. Check in-memory cache (only holds genuine synthesis)
  if (audioCache.has(hash)) {
    return {
      buffer: audioCache.get(hash),
      voice,
      engine: voice.engine,
      cached: true,
    };
  }

  // 2. Check persistent disk cache
  const diskBuf = readDiskCache(hash);
  if (diskBuf) {
    audioCache.set(hash, diskBuf);
    return {
      buffer: diskBuf,
      voice,
      engine: voice.engine,
      cached: true,
    };
  }

  let buffer;
  let actualEngine = voice.engine;
  let isFallback = false;

  if (voice.engine === 'edge') {
    try {
      // Fast attempt at Microsoft Edge Neural TTS
      buffer = await synthesizeWithEdgeFast(cleaned, voice);
    } catch {
      // Instant fallback to Vietnamese MP3 + client Web Audio vocal-tract shaper (Nam/Nữ distinct!)
      buffer = await synthesizeWithGoogleVi(cleaned);
      actualEngine = 'google-fallback';
      isFallback = true;
    }
  } else {
    buffer = await synthesizeWithGoogleVi(cleaned);
  }

  // Only cache genuine synthesis; never poison Edge Neural cache with fallback
  if (!isFallback) {
    if (audioCache.size >= MAX_CACHE_ENTRIES) {
      const oldestKey = audioCache.keys().next().value;
      audioCache.delete(oldestKey);
    }
    audioCache.set(hash, buffer);
    writeDiskCache(hash, buffer);
  }

  return {
    buffer,
    voice,
    engine: actualEngine,
    cached: false,
  };
}
