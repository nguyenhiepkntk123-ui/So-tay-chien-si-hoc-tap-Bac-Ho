import { synthesizeVietnameseSpeech } from '../server/ttsHandler.js';

export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    const { buffer, voice, engine } = await synthesizeVietnameseSpeech({
      text: body.text,
      voiceId: body.voiceId,
    });

    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('X-TTS-Voice', voice.id);
    res.setHeader('X-TTS-Engine', engine || voice.engine);
    res.setHeader('Cache-Control', 'public, max-age=3600');
    return res.status(200).send(buffer);
  } catch (err) {
    return res
      .status(500)
      .json({ error: err?.message || 'Không thể tổng hợp giọng đọc tiếng Việt' });
  }
}
