const USER_AGENT = 'SoTayChienSiHocTapBacHo/2.0 (Educational Unit Handbook)';

const QUESTION_FILLER_REGEX =
  /\b(hãy|cho tôi biết|cho biết|xin hỏi|hỏi về|là gì|là ai|ở đâu|khi nào|năm nào|ngày nào|bao nhiêu|như thế nào|vì sao|tại sao|có mấy|có bao nhiêu|được viết|viết năm|diễn ra|kéo dài|giải thích|tóm tắt|giúp tôi|giúp mình|của bác hồ|của chủ tịch hồ chí minh)\b/gi;

function isNetworkError(err) {
  if (!err) return false;
  const code = err?.code || err?.cause?.code || '';
  const msg = String(err?.message || '').toLowerCase();
  return (
    ['ENOTFOUND', 'EAI_AGAIN', 'ECONNREFUSED', 'ETIMEDOUT', 'ENETUNREACH', 'EHOSTUNREACH'].includes(
      code
    ) ||
    err?.name === 'AbortError' ||
    msg.includes('fetch failed') ||
    msg.includes('network') ||
    msg.includes('timed out') ||
    msg.includes('enotfound') ||
    msg.includes('eai_again')
  );
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 9000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

export function buildCleanSearchQuery(question) {
  const cleaned = String(question || '')
    .replace(/[?!.,;:"'()[\]]/g, ' ')
    .replace(QUESTION_FILLER_REGEX, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned.length >= 3 ? cleaned : String(question || '').trim();
}

async function searchWithGeminiGoogleSearch(question, apiKey) {
  const trimmedKey = String(apiKey || '').trim();
  if (!trimmedKey) return null;

  for (const model of ['gemini-2.5-flash', 'gemini-2.0-flash']) {
    try {
      const res = await fetchWithTimeout(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
          trimmedKey
        )}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            system_instruction: {
              parts: [
                {
                  text: 'Bạn là Trợ Lý AI của Sổ Tay Chiến Sĩ Học Tập Bác Hồ. Hãy tra cứu Internet và trả lời ngắn gọn, chính xác, trang trọng bằng tiếng Việt (khoảng 100-220 từ), xưng "tôi" và "đồng chí".',
                },
              ],
            },
            contents: [{ role: 'user', parts: [{ text: question }] }],
            tools: [{ google_search: {} }],
            generationConfig: { temperature: 0.3, maxOutputTokens: 700 },
          }),
        },
        12000
      );

      if (!res.ok) continue;
      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      const groundingChunks =
        data?.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
      const firstUrl = groundingChunks.find((g) => g?.web?.uri)?.web?.uri || '';
      const firstTitle =
        groundingChunks.find((g) => g?.web?.title)?.web?.title ||
        `Tra cứu Internet: ${question.slice(0, 60)}`;

      if (text) {
        return {
          status: 'found',
          engine: `gemini-search (${model})`,
          title: firstTitle,
          url: firstUrl,
          answerText: text,
          fullContent: `Câu hỏi: ${question}\n\nNội dung tra cứu Internet:\n${text}`,
        };
      }
    } catch (err) {
      if (isNetworkError(err)) {
        return { status: 'offline', error: err.message };
      }
    }
  }
  return null;
}

async function searchVietnameseWikipedia(question) {
  const cleanQuery = buildCleanSearchQuery(question);
  const queriesToTry =
    cleanQuery.toLowerCase() !== String(question || '').trim().toLowerCase()
      ? [cleanQuery, String(question || '').trim()]
      : [cleanQuery];

  let hits = [];
  for (const q of queriesToTry) {
    const searchUrl = `https://vi.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
      q
    )}&srlimit=3&format=json`;
    const res = await fetchWithTimeout(searchUrl, {
      headers: { 'User-Agent': USER_AGENT },
    });
    if (!res.ok) continue;
    const data = await res.json();
    const list = data?.query?.search || [];
    if (list.length > 0) {
      hits = list;
      break;
    }
  }

  if (hits.length === 0) return null;

  // Prefer the most specific title that overlaps the cleaned query (longest matching title wins)
  const cleanLower = cleanQuery.toLowerCase();
  const titleScore = (t) => {
    const tl = String(t || '').toLowerCase();
    if (tl === cleanLower) return 1000 + tl.length;
    if (cleanLower.includes(tl)) return 100 + tl.length;
    if (tl.includes(cleanLower)) return 80 + cleanLower.length;
    return 0;
  };
  const sortedHits = [...hits].sort((a, b) => titleScore(b.title) - titleScore(a.title));

  const topHit = sortedHits[0];
  const extractUrl = `https://vi.wikipedia.org/w/api.php?action=query&prop=extracts&exintro=true&explaintext=true&exchars=1600&pageids=${topHit.pageid}&format=json`;
  const extRes = await fetchWithTimeout(extractUrl, {
    headers: { 'User-Agent': USER_AGENT },
  });
  if (!extRes.ok) return null;

  const extData = await extRes.json();
  const page = extData?.query?.pages?.[topHit.pageid];
  const extract = String(page?.extract || '').trim();
  if (!extract || extract.length < 30) return null;

  // Also grab full intro paragraphs (up to ~700 chars for chat answer, full extract saved to source file)
  const paragraphs = extract
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);
  const conciseAnswer = paragraphs.slice(0, 2).join('\n\n').slice(0, 850);
  const wikiUrl = `https://vi.wikipedia.org/wiki/${encodeURIComponent(
    topHit.title.replace(/\s+/g, '_')
  )}`;

  return {
    status: 'found',
    engine: 'wikipedia-vi',
    title: topHit.title,
    url: wikiUrl,
    answerText: conciseAnswer,
    fullContent: `${topHit.title}\n\n${extract}\n\n(Nguồn Internet: ${wikiUrl})`,
  };
}

async function searchDuckDuckGoInstant(question) {
  const cleanQuery = buildCleanSearchQuery(question);
  const url = `https://api.duckduckgo.com/?q=${encodeURIComponent(
    cleanQuery
  )}&format=json&no_html=1&skip_disambig=1`;
  const res = await fetchWithTimeout(url, {
    headers: { 'User-Agent': USER_AGENT },
  });
  if (!res.ok) return null;
  const data = await res.json();
  const abstract = String(data?.AbstractText || '').trim();
  if (!abstract) return null;
  const heading = data?.Heading || cleanQuery;
  const srcUrl = data?.AbstractURL || '';
  return {
    status: 'found',
    engine: 'duckduckgo',
    title: heading,
    url: srcUrl,
    answerText: abstract,
    fullContent: `${heading}\n\n${abstract}${srcUrl ? `\n\n(Nguồn Internet: ${srcUrl})` : ''}`,
  };
}

export async function searchInternetVietnamese(question, apiKey = '') {
  // 1. Try Gemini Google Search Grounding if API Key is configured
  if (apiKey && apiKey.trim()) {
    const gemRes = await searchWithGeminiGoogleSearch(question, apiKey);
    if (gemRes) return gemRes;
  }

  // 2. Try Vietnamese Wikipedia API (official, free, zero-key)
  try {
    const wikiRes = await searchVietnameseWikipedia(question);
    if (wikiRes) return wikiRes;

    const ddgRes = await searchDuckDuckGoInstant(question);
    if (ddgRes) return ddgRes;

    return { status: 'not_found' };
  } catch (err) {
    if (isNetworkError(err)) {
      return { status: 'offline', error: err.message };
    }
    return { status: 'offline', error: err?.message || 'Network error' };
  }
}
