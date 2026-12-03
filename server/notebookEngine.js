import { dailyQuotes } from '../src/data/quotes.js';
import { searchInternetVietnamese } from './internetSearch.js';

const GENERIC_DOMAIN_TOKENS = new Set([
  'bac', 'ho', 'chi', 'minh', 'chu', 'tich', 'viet', 'nam',
  'quan', 'doi', 'nguoi', 'cau', 'chuyen', 'bai', 'hoc', 'don', 'vi',
]);

const VIETNAMESE_STOPWORDS = new Set([
  'là', 'của', 'và', 'có', 'được', 'trong', 'cho', 'về', 'các', 'những', 'một',
  'để', 'khi', 'từ', 'với', 'như', 'nào', 'gì', 'hãy', 'biết', 'tôi', 'anh', 'em',
  'bạn', 'đồng', 'chí', 'này', 'đó', 'thì', 'mà', 'hay', 'hoặc', 'ở', 'tại', 'vào',
  'ra', 'lên', 'xuống', 'đi', 'lại', 'đến', 'đã', 'đang', 'sẽ', 'không', 'chưa',
  'rất', 'nhiều', 'ít', 'hơn', 'nhất', 'cũng', 'vẫn', 'nên', 'phải', 'cần', 'muốn',
  'xin', 'hỏi', 'giúp', 'trả', 'lời', 'nói', 'rằng', 'theo', 'vì', 'do', 'bởi',
  'bao', 'nhiêu', 'sao', 'thế', 'nào', 'vậy', 'nhé', 'ạ', 'ơi', 'nha',
]);

export function stripVietnameseTones(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenize(text, includeAccent = true) {
  const cleaned = includeAccent
    ? String(text || '')
        .toLowerCase()
        .replace(/[^\p{L}\p{N}\s]/gu, ' ')
        .replace(/\s+/g, ' ')
        .trim()
    : stripVietnameseTones(text);

  return cleaned
    .split(' ')
    .filter((w) => w.length >= 2 && !VIETNAMESE_STOPWORDS.has(w));
}

function getBigrams(tokens) {
  const out = [];
  for (let i = 0; i < tokens.length - 1; i++) {
    out.push(`${tokens[i]} ${tokens[i + 1]}`);
  }
  return out;
}

// Expand common Vietnamese question intents to improve recall across sources
function expandQuerySynonyms(question) {
  const norm = stripVietnameseTones(question);
  const extras = [];
  if (norm.includes('sinh nam') || norm.includes('ngay sinh') || norm.includes('nam sinh') || norm.includes('sinh ra')) {
    extras.push('19 05 1890', '1890', 'ngay sinh', 'lang sen', 'kim lien', 'nghe an');
  }
  if (norm.includes('mat nam') || norm.includes('qua doi') || norm.includes('tu tran')) {
    extras.push('02 09 1969', '1969', 'di chuc');
  }
  if (norm.includes('que huong') || norm.includes('que quan') || norm.includes('o dau')) {
    extras.push('lang sen', 'kim lien', 'nam dan', 'nghe an', 'hoang tru');
  }
  if (norm.includes('ra di') || norm.includes('cuu nuoc') || norm.includes('nha rong')) {
    extras.push('05 06 1911', '1911', 'nha rong', 'latouche treville', 'van ba');
  }
  if (norm.includes('tuyen ngon') || norm.includes('doc lap') || norm.includes('ba dinh')) {
    extras.push('02 09 1945', '1945', 'ba dinh');
  }
  if (norm.includes('thanh lap quan doi') || norm.includes('giai phong quan') || norm.includes('22 12')) {
    extras.push('22 12 1944', '1944', 'vo nguyen giap', 'tuyen truyen giai phong quan');
  }
  if (norm.includes('thanh lap dang') || norm.includes('dang cong san')) {
    extras.push('03 02 1930', '1930', 'huong cang');
  }
  if (norm.includes('can kiem') || norm.includes('liem chinh') || norm.includes('bon duc')) {
    extras.push('can kiem liem chinh', 'chi cong vo tu', 'tiet kiem');
  }
  if (norm.includes('ten khai sinh') || norm.includes('ten that') || norm.includes('ten goi')) {
    extras.push('nguyen sinh cung', 'nguyen tat thanh', 'nguyen ai quoc', 'ho chi minh');
  }
  return extras.join(' ');
}

function splitIntoChunks(text, maxChars = 420) {
  const paragraphs = String(text || '')
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const chunks = [];
  for (const para of paragraphs) {
    if (para.length <= maxChars) {
      chunks.push(para);
      continue;
    }
    const sentences = para.match(/[^.!?]+[.!?]*/g) || [para];
    let current = '';
    for (const s of sentences) {
      const trimmed = s.trim();
      if (!trimmed) continue;
      if ((current + ' ' + trimmed).trim().length <= maxChars) {
        current = (current + ' ' + trimmed).trim();
      } else {
        if (current) chunks.push(current);
        current = trimmed;
      }
    }
    if (current) chunks.push(current);
  }
  return chunks;
}

export function buildKnowledgeCorpus(db, enabledSourceIds = null) {
  const enabledSet =
    Array.isArray(enabledSourceIds) && enabledSourceIds.length > 0
      ? new Set(enabledSourceIds)
      : null;

  const isEnabled = (sourceId) => !enabledSet || enabledSet.has(sourceId);
  const documents = [];

  // 1. Custom AI Sources uploaded/added by Admin (highest priority!)
  for (const src of db.aiSources || []) {
    if (src.enabled === false) continue;
    if (!isEnabled(src.id)) continue;
    documents.push({
      sourceId: src.id,
      sourceTitle: src.title,
      sourceType: 'Tài liệu nguồn',
      category: src.category || 'Tài liệu đơn vị',
      priorityBoost: 1.35,
      chunks: splitIntoChunks(src.content, 420),
    });
  }

  // 2. All Stories (including Google Docs / .docx imported stories)
  for (const story of db.stories || []) {
    const sid = `story:${story.id}`;
    if (!isEnabled(sid)) continue;
    const combined = `${story.title}. ${story.summary}\n${story.content}\nBài học rút ra: ${story.lesson}`;
    documents.push({
      sourceId: sid,
      sourceTitle: `Chuyện: ${story.title}`,
      sourceType:
        story.sourceType === 'google-docs' || story.sourceType === 'docx-file'
          ? 'Chuyện Google Docs/DOCX'
          : 'Câu chuyện về Bác',
      category: story.category,
      priorityBoost: story.sourceType === 'builtin' ? 1.1 : 1.3,
      chunks: splitIntoChunks(combined, 420),
    });
  }

  // 3. Daily Quotes & Action lessons
  if (isEnabled('builtin:quotes')) {
    const quoteChunks = dailyQuotes.map(
      (q) =>
        `Chủ đề ${q.theme}: "${q.text}" (${q.source}). Hành động rèn luyện: ${q.actions.join('; ')}`
    );
    documents.push({
      sourceId: 'builtin:quotes',
      sourceTitle: 'Kho Lời Bác Dạy & Hành Động Mẫu',
      sourceType: 'Bài học Lời Bác',
      category: 'Lời dạy hằng ngày',
      priorityBoost: 1.15,
      chunks: quoteChunks,
    });
  }

  // 4. Question Bank explanations (rich verified factual Q&A knowledge)
  if (isEnabled('builtin:quiz-bank')) {
    const qaChunks = (db.questionBank || []).map(
      (q) =>
        `Hỏi: ${q.q} Đáp án đúng: ${q.options[q.correct]}. Giải thích: ${q.explain}`
    );
    documents.push({
      sourceId: 'builtin:quiz-bank',
      sourceTitle: 'Ngân Hàng Kiến Thức & Lịch Sử',
      sourceType: 'Ngân hàng câu hỏi',
      category: 'Hỏi - Đáp chuẩn',
      priorityBoost: 1.05,
      chunks: qaChunks,
    });
  }

  return documents;
}

export function retrieveRelevantChunks(question, documents, topK = 5) {
  const expanded = `${question} ${expandQuerySynonyms(question)}`;
  const qTokensAccent = tokenize(expanded, true);
  const qTokensPlain = tokenize(expanded, false);
  const qBigrams = getBigrams(qTokensPlain);
  const rawQuestionPlain = stripVietnameseTones(question);

  const scored = [];

  for (const doc of documents) {
    const titlePlain = stripVietnameseTones(doc.sourceTitle);

    for (let i = 0; i < doc.chunks.length; i++) {
      const chunk = doc.chunks[i];
      const chunkAccent = chunk.toLowerCase();
      const chunkPlain = stripVietnameseTones(chunk);
      let score = 0;

      // Exact phrase match bonus
      if (rawQuestionPlain.length >= 6 && chunkPlain.includes(rawQuestionPlain)) {
        score += 12;
      }

      // Bigram overlap bonus (captures Vietnamese compound words like "sinh nam", "ky luat", "nha rong")
      for (const bg of qBigrams) {
        if (chunkPlain.includes(bg)) score += 3.2;
        if (titlePlain.includes(bg)) score += 1.8;
      }

      // Accented token overlap
      for (const tk of qTokensAccent) {
        if (chunkAccent.includes(tk)) score += 1.8;
      }

      // Plain token overlap
      for (const tk of qTokensPlain) {
        if (chunkPlain.includes(tk)) score += 1.0;
        if (titlePlain.includes(tk)) score += 0.9;
      }

      // Bonus for numbers/years matching (e.g. 1890, 1911, 1944, 1945, 22/12)
      const yearsInChunk = chunk.match(/\b(18\d{2}|19\d{2}|20\d{2})\b/g);
      if (
        yearsInChunk &&
        (rawQuestionPlain.includes('nam') ||
          rawQuestionPlain.includes('ngay') ||
          rawQuestionPlain.includes('bao nhieu') ||
          rawQuestionPlain.includes('khi nao'))
      ) {
        score += 2.2;
      }

      if (score > 0) {
        scored.push({
          score: score * (doc.priorityBoost || 1),
          sourceId: doc.sourceId,
          sourceTitle: doc.sourceTitle,
          sourceType: doc.sourceType,
          text: chunk,
        });
      }
    }
  }

  scored.sort((a, b) => b.score - a.score);

  // Deduplicate near-identical chunks while keeping diversity across sources
  const selected = [];
  const seenText = new Set();
  for (const item of scored) {
    const key = item.text.slice(0, 80);
    if (seenText.has(key)) continue;
    seenText.add(key);
    selected.push(item);
    if (selected.length >= topK) break;
  }

  return selected;
}

const NOTEBOOK_SYSTEM_PROMPT = `Bạn là Trợ Lý AI kiểu NotebookLM của ứng dụng "Sổ Tay Chiến Sĩ Học Tập Bác Hồ".
Nguyên tắc bắt buộc:
1. Trả lời CHÍNH XÁC, trang trọng, gần gũi bằng tiếng Việt (xưng "tôi" và "đồng chí") dựa trên CÁC TÀI LIỆU NGUỒN được cung cấp bên dưới.
2. Ghi rõ trích dẫn dạng [Nguồn 1], [Nguồn 2] tương ứng với đoạn tài liệu được sử dụng.
3. Nếu câu hỏi liên quan đến nội dung bài học/câu chuyện/tài liệu nguồn do người quản lý đưa vào, hãy bám sát và tóm tắt mạch lạc, có thể gợi ý thêm 1-2 hành động thực hành tại đơn vị.
4. Nếu tài liệu nguồn không có thông tin về câu hỏi, hãy nói rõ tài liệu hiện tại chưa đề cập và gợi ý Quản lý bổ sung tài liệu nguồn tương ứng.`;

function hasStrongLocalMatch(question, retrieved) {
  if (!retrieved || retrieved.length === 0) return false;
  const top = retrieved[0];
  if (top.score < 3.0) return false;

  const topPlain = stripVietnameseTones(`${top.sourceTitle} ${top.text}`);
  const allQuestionTokens = tokenize(question, false);
  const distinctive = allQuestionTokens.filter((t) => !GENERIC_DOMAIN_TOKENS.has(t));

  // If query had known intent expansion (e.g. "sinh năm", "quê hương", "ra đi", "22/12") and top score is strong
  const expanded = expandQuerySynonyms(question);
  if (expanded && top.score >= 5.5) {
    return true;
  }

  if (distinctive.length === 0) {
    return top.score >= 4.0;
  }

  let matchedCount = 0;
  for (const tk of distinctive) {
    if (topPlain.includes(tk)) matchedCount += 1;
  }

  const coverage = matchedCount / distinctive.length;
  // Require meaningful coverage of the user's actual distinctive keywords
  if (distinctive.length === 1) return matchedCount === 1 && top.score >= 3.2;
  if (distinctive.length === 2) return matchedCount >= 2 || (matchedCount >= 1 && top.score >= 6.5);
  return coverage >= 0.55 && matchedCount >= 2;
}

export async function answerWithNotebookLM({
  question,
  history = [],
  db,
  enabledSourceIds = null,
  apiKey = '',
  clientOffline = false,
  onSaveInternetSource = null,
}) {
  const documents = buildKnowledgeCorpus(db, enabledSourceIds);
  const retrieved = retrieveRelevantChunks(question, documents, 5);
  const strongLocal = hasStrongLocalMatch(question, retrieved);
  const citations = retrieved.slice(0, 4).map((c, idx) => ({
    index: idx + 1,
    sourceId: c.sourceId,
    sourceTitle: c.sourceTitle,
    sourceType: c.sourceType,
    excerpt: c.text.length > 220 ? `${c.text.slice(0, 217)}...` : c.text,
  }));

  const trimmedKey = String(apiKey || '').trim();

  // Case A: Answer found strongly in local sources (works 100% OFFLINE!)
  if (strongLocal) {
    // Optional Gemini refinement over local retrieved chunks if API key is provided and online
    if (trimmedKey && !clientOffline) {
      const contextBlock = retrieved
        .map(
          (c, i) => `[Nguồn ${i + 1} - ${c.sourceTitle} (${c.sourceType})]:\n${c.text}`
        )
        .join('\n\n');

      const contents = [
        ...history.slice(-4).map((m) => ({
          role: m.role === 'user' ? 'user' : 'model',
          parts: [{ text: m.text }],
        })),
        {
          role: 'user',
          parts: [
            {
              text: `TÀI LIỆU NGUỒN THAM KHẢO:\n${contextBlock}\n\nCÂU HỎI CỦA ĐỒNG CHÍ:\n${question}`,
            },
          ],
        },
      ];

      for (const model of ['gemini-2.5-flash', 'gemini-2.0-flash']) {
        try {
          const res = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
              trimmedKey
            )}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                system_instruction: { parts: [{ text: NOTEBOOK_SYSTEM_PROMPT }] },
                contents,
                generationConfig: { temperature: 0.35, maxOutputTokens: 700 },
              }),
            }
          );
          if (!res.ok) continue;
          const data = await res.json();
          const replyText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (replyText) {
            return {
              source: 'notebook-gemini',
              model,
              title: 'Trả lời tổng hợp từ Kho Nguồn (NotebookLM + Gemini)',
              text: replyText.trim(),
              citations,
              searchedSourcesCount: documents.length,
            };
          }
        } catch {
          // Fallback to local RAG below
        }
      }
    }

    const topPassages = retrieved.slice(0, 3);
    const primary = topPassages[0];

    const formatPassage = (txt) =>
      txt
        .replace(/^Hỏi:\s*.*?\s*Đáp án đúng:\s*/i, '')
        .replace(/\s*Giải thích:\s*/i, ' — ')
        .trim();

    const lines = [];
    lines.push(`Dựa trên tài liệu nguồn hiện có, tôi xin thông tin tới đồng chí:`);
    lines.push('');
    lines.push(`• ${formatPassage(primary.text)} [Nguồn 1]`);

    for (let i = 1; i < topPassages.length; i++) {
      if (topPassages[i].score >= primary.score * 0.5) {
        lines.push('');
        lines.push(`• ${formatPassage(topPassages[i].text)} [Nguồn ${i + 1}]`);
      }
    }

    return {
      source: 'notebook-rag',
      title: `Tổng hợp từ ${citations.length} trích dẫn nguồn`,
      text: lines.join('\n'),
      citations,
      searchedSourcesCount: documents.length,
    };
  }

  // Case B: Not in local sources -> Check Internet connection & search Internet!
  if (clientOffline) {
    return {
      source: 'offline-required',
      requiresInternet: true,
      title: 'Vui lòng kết nối Internet',
      text: 'Vui lòng kết nối Internet để tra cứu thông tin này (nội dung chưa có sẵn trong kho dữ liệu ngoại tuyến).',
      citations: [],
      searchedSourcesCount: documents.length,
    };
  }

  const webResult = await searchInternetVietnamese(question, trimmedKey);

  if (webResult.status === 'offline') {
    return {
      source: 'offline-required',
      requiresInternet: true,
      title: 'Vui lòng kết nối Internet',
      text: 'Vui lòng kết nối Internet để tra cứu thông tin này (nội dung chưa có sẵn trong kho dữ liệu ngoại tuyến).',
      citations: [],
      searchedSourcesCount: documents.length,
    };
  }

  if (webResult.status === 'found') {
    let savedSource = null;
    if (typeof onSaveInternetSource === 'function') {
      try {
        savedSource = onSaveInternetSource({
          title: webResult.title,
          content: webResult.fullContent,
          sourceUrl: webResult.url,
          engine: webResult.engine,
          originalQuestion: question,
        });
      } catch (err) {
        console.warn('[AutoSave Internet Source] Error:', err?.message);
      }
    }

    const webCitations = [
      {
        index: 1,
        sourceId: savedSource?.id || 'internet',
        sourceTitle: savedSource?.title || `[Internet] ${webResult.title}`,
        sourceType: 'Tự động lưu từ Internet',
        excerpt: webResult.answerText.slice(0, 220),
      },
    ];

    return {
      source: 'internet-auto-saved',
      savedToLocalSource: Boolean(savedSource),
      savedSourceFile: savedSource?.sourceFileName || '',
      title: `Tra cứu từ Internet (${webResult.title})`,
      text: `${webResult.answerText}${
        webResult.url ? `\n\n(Nguồn tham khảo: ${webResult.url})` : ''
      }`,
      citations: webCitations,
      searchedSourcesCount: documents.length + 1,
    };
  }

  // Online, searched Internet, still nothing relevant
  return {
    source: 'not-found',
    title: 'Chưa tìm thấy thông tin phù hợp',
    text: 'Tôi đã kiểm tra cả Kho dữ liệu nội bộ và tra cứu trên Internet nhưng chưa tìm thấy thông tin chính xác cho câu hỏi này. Đồng chí có thể diễn đạt lại câu hỏi rõ hơn hoặc bổ sung thêm từ khóa cụ thể.',
    citations: [],
    searchedSourcesCount: documents.length,
  };
}

// Auto-generate Flashcards from a source document (NotebookLM Studio style!)
export function generateFlashcardsFromSource({
  sourceId,
  sourceTitle,
  category = 'Tài liệu nguồn',
  content,
  maxCards = 5,
}) {
  const cards = [];
  const paragraphs = String(content || '')
    .split(/\n+/)
    .map((p) => p.trim())
    .filter((p) => p.length >= 25);

  const usedFronts = new Set();

  for (const para of paragraphs) {
    if (cards.length >= maxCards) break;

    // Pattern 1: "Term: Explanation" or "- Topic: Details"
    const colonMatch = para.match(/^[-•*]?\s*([^:]{6,75}):\s*(.{20,})$/);
    if (colonMatch) {
      const label = colonMatch[1].trim();
      const body = colonMatch[2].trim();
      const front = `Trong "${sourceTitle}", nội dung về "${label}" nêu rõ điều gì?`;
      if (!usedFronts.has(front)) {
        usedFronts.add(front);
        cards.push({
          front,
          back: body,
          sourceId,
          sourceTitle,
          category,
        });
        continue;
      }
    }

    // Pattern 2: Date / historical milestone (dd/mm/yyyy or năm yyyy)
    const dateMatch = para.match(/(\d{1,2}\/\d{1,2}\/\d{4}|năm\s+\d{4})/i);
    if (dateMatch) {
      const dateStr = dateMatch[1];
      const front = `Mốc thời gian ${dateStr} trong "${sourceTitle}" gắn liền với sự kiện nào?`;
      if (!usedFronts.has(front)) {
        usedFronts.add(front);
        cards.push({
          front,
          back: para,
          sourceId,
          sourceTitle,
          category,
        });
        continue;
      }
    }

    // Pattern 3: Quote inside "..."
    const quoteMatch = para.match(/[“"]([^”"]{20,160})[”"]/);
    if (quoteMatch) {
      const front = `Hãy nêu ý nghĩa và bối cảnh của lời dạy/trích dẫn: "${quoteMatch[1]}"?`;
      if (!usedFronts.has(front)) {
        usedFronts.add(front);
        cards.push({
          front,
          back: para,
          sourceId,
          sourceTitle,
          category,
        });
        continue;
      }
    }

    // Pattern 4: General key takeaway card
    const sentences = para.match(/[^.!?]+[.!?]*/g) || [para];
    const lead = (sentences[0] || para).trim();
    const front = `Ý chính quan trọng cần ghi nhớ trong mục "${sourceTitle}" (${cards.length + 1}) là gì?`;
    if (!usedFronts.has(front)) {
      usedFronts.add(front);
      cards.push({
        front,
        back: lead.length > 260 ? `${lead.slice(0, 257)}...` : para.slice(0, 320),
        sourceId,
        sourceTitle,
        category,
      });
    }
  }

  return cards;
}
