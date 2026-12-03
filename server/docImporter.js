import mammoth from 'mammoth';

export function extractGoogleDocId(urlOrId) {
  const input = String(urlOrId || '').trim();
  if (!input) return null;

  // Match https://docs.google.com/document/d/<DOC_ID>/...
  const match = input.match(/\/document\/d\/([a-zA-Z0-9_-]{15,})/);
  if (match) return match[1];

  // Match id=<DOC_ID>
  const queryMatch = input.match(/[?&]id=([a-zA-Z0-9_-]{15,})/);
  if (queryMatch) return queryMatch[1];

  // Bare doc id
  if (/^[a-zA-Z0-9_-]{20,}$/.test(input)) return input;
  return null;
}

export function parseStoryFromPlainText(rawText, fallbackTitle = 'Câu chuyện mới về Bác Hồ') {
  const normalized = String(rawText || '')
    .replace(/\r\n/g, '\n')
    .replace(/\uFEFF/g, '')
    .trim();

  if (!normalized) {
    throw new Error('Tài liệu trống, không tìm thấy nội dung văn bản.');
  }

  const lines = normalized
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  let title = fallbackTitle;
  let category = 'Chuyện từ Google Docs';
  let summary = '';
  let lesson = '';
  const bodyLines = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const lower = line.toLowerCase();

    if (lower.startsWith('tiêu đề:') || lower.startsWith('tên chuyện:')) {
      title = line.split(':').slice(1).join(':').trim() || title;
    } else if (lower.startsWith('chuyên đề:') || lower.startsWith('chủ đề:')) {
      category = line.split(':').slice(1).join(':').trim() || category;
    } else if (lower.startsWith('tóm tắt:')) {
      summary = line.split(':').slice(1).join(':').trim();
    } else if (lower.startsWith('bài học:') || lower.startsWith('ý nghĩa:')) {
      lesson = line.split(':').slice(1).join(':').trim();
    } else if (i === 0 && line.length <= 120 && lines.length > 1) {
      title = line.replace(/^#+\s*/, '');
    } else {
      bodyLines.push(line);
    }
  }

  const content = (bodyLines.length > 0 ? bodyLines : lines).join('\n\n').trim();
  const wordCount = content.split(/\s+/).filter(Boolean).length;
  const estMinutes = Math.max(1, Math.round(wordCount / 145));

  if (!summary) {
    const firstSentence = content.split(/(?<=[.!?])\s+/)[0] || content.slice(0, 150);
    summary = firstSentence.length > 170 ? `${firstSentence.slice(0, 167)}...` : firstSentence;
  }

  if (!lesson) {
    lesson =
      'Học tập và làm theo tư tưởng, đạo đức, phong cách giản dị, mẫu mực và giàu lòng nhân ái của Chủ tịch Hồ Chí Minh trong công tác và đời sống hằng ngày.';
  }

  return {
    title,
    category,
    duration: `${estMinutes} phút nghe`,
    summary,
    lesson,
    content,
  };
}

export async function importStoryFromGoogleDocsUrl(url) {
  const docId = extractGoogleDocId(url);
  if (!docId) {
    throw new Error(
      'Link Google Docs không hợp lệ. Vui lòng dán link dạng https://docs.google.com/document/d/...'
    );
  }

  // Try exporting as DOCX first (preserves clean formatting), then fallback to TXT
  const docxExportUrl = `https://docs.google.com/document/d/${docId}/export?format=docx`;
  const txtExportUrl = `https://docs.google.com/document/d/${docId}/export?format=txt`;

  const resDocx = await fetch(docxExportUrl, {
    headers: { 'User-Agent': 'Mozilla/5.0' },
    redirect: 'follow',
  });

  if (
    resDocx.ok &&
    (resDocx.headers.get('content-type') || '').includes('wordprocessingml')
  ) {
    const buffer = Buffer.from(await resDocx.arrayBuffer());
    const extracted = await mammoth.extractRawText({ buffer });
    const parsed = parseStoryFromPlainText(extracted.value);
    return {
      ...parsed,
      sourceType: 'google-docs',
      sourceUrl: `https://docs.google.com/document/d/${docId}/edit`,
    };
  }

  const resTxt = await fetch(txtExportUrl, {
    headers: { 'User-Agent': 'Mozilla/5.0' },
    redirect: 'follow',
  });

  const contentType = (resTxt.headers.get('content-type') || '').toLowerCase();
  if (!resTxt.ok || contentType.includes('text/html')) {
    throw new Error(
      'Không đọc được Google Docs này. Hãy bật quyền chia sẻ "Bất kỳ ai có đường liên kết đều có thể xem", hoặc tải file .docx từ Google Docs rồi tải lên ở mục bên cạnh.'
    );
  }

  const text = await resTxt.text();
  const parsed = parseStoryFromPlainText(text);
  return {
    ...parsed,
    sourceType: 'google-docs',
    sourceUrl: `https://docs.google.com/document/d/${docId}/edit`,
  };
}

export async function importStoryFromDocxBase64(base64Data, fileName = 'cau-chuyen.docx') {
  if (!base64Data) {
    throw new Error('Không nhận được dữ liệu tệp .docx.');
  }
  const cleanBase64 = String(base64Data).includes(',')
    ? String(base64Data).split(',')[1]
    : String(base64Data);
  const buffer = Buffer.from(cleanBase64, 'base64');

  const result = await mammoth.extractRawText({ buffer });
  const fallbackTitle = String(fileName || 'Câu chuyện mới về Bác Hồ')
    .replace(/\.docx$/i, '')
    .replace(/[-_]+/g, ' ')
    .trim();

  const parsed = parseStoryFromPlainText(result.value, fallbackTitle);
  return {
    ...parsed,
    sourceType: 'docx-file',
    sourceFileName: fileName,
  };
}

export function generateDraftQuestionsFromStory(story) {
  const title = story.title || 'câu chuyện về Bác Hồ';
  const category = story.category || 'Đạo đức & Tác phong';
  const lesson = story.lesson || 'Học tập và làm theo tư tưởng, đạo đức, phong cách Hồ Chí Minh.';
  const sentences = String(story.content || '')
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 25);

  const keyFact = sentences[0] || story.summary || title;

  return [
    {
      q: `Bài học cốt lõi rút ra từ câu chuyện "${title}" là gì?`,
      options: [
        lesson.length > 130 ? `${lesson.slice(0, 127)}...` : lesson,
        'Chỉ quan tâm hoàn thành phần việc cá nhân, không cần phối hợp tập thể',
        'Làm việc theo cảm tính, không cần giữ gìn nền nếp kỷ luật',
        'Ưu tiên hình thức bên ngoài hơn hiệu quả thực chất',
      ],
      correct: 0,
      explain: `Câu chuyện "${title}" nhấn mạnh: ${lesson}`,
      topic: 'story-docx',
      source: 'story-docx',
      storyId: story.id,
      storyTitle: title,
    },
    {
      q: `Câu chuyện "${title}" thuộc nội dung giáo dục chủ đề nào trong Sổ Tay Chiến Sĩ?`,
      options: [
        category,
        'Kỹ thuật lập trình mạng máy tính',
        'Thể thao giải trí thương mại',
        'Kinh doanh chứng khoán quốc tế',
      ],
      correct: 0,
      explain: `Câu chuyện "${title}" thuộc chuyên đề "${category}". Nội dung tiêu biểu: ${keyFact.slice(0, 140)}`,
      topic: 'story-docx',
      source: 'story-docx',
      storyId: story.id,
      storyTitle: title,
    },
  ];
}
