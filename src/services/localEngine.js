// Bộ máy lưu trữ & xử lý nghiệp vụ độc lập hoàn toàn trên trình duyệt (localStorage + IndexedDB)
// Hoạt động 100% trên Vercel và khi mất mạng (Offline) — không phụ thuộc API server bên ngoài.

import { stories as defaultStories } from '../data/stories';
import {
  defaultQuizQuestions,
  getCurrentWeekKey,
  getWeeklyQuizWindow,
  WEEKLY_QUIZ_SIZE,
  POINTS_PER_QUIZ_QUESTION,
  REQUIRED_STORIES_FOR_QUIZ,
  WEEKLY_QUIZ_DURATION_MINUTES,
  WEEKLY_QUIZ_DURATION_MS,
  MAX_TAB_SWITCH_WARNINGS,
} from '../data/quiz';
import { dailyQuotes as defaultDailyQuotes, getTodayDateKey } from '../data/quotes';
import { DEFAULT_UNIT_ACTIVITY_PHOTOS } from '../data/unitActivities';
import {
  saveMediaDataUrl,
  deleteMediaDataUrl,
  resolveMediaSrc,
  saveStateSnapshotIdb,
  loadStateSnapshotIdb,
} from './idbMediaStore';

const DB_STORAGE_KEY = 'so_tay_local_db_v2';
const IDB_STATE_KEY = 'main_db_v2';
const HASH_SALT = 'sotaychiensi-local-v2';

// ==================== DEFAULT AI KNOWLEDGE & FLASHCARDS ====================

const DEFAULT_AI_SOURCES = [
  {
    id: 'src-bio-hcm',
    title: 'Tiểu sử & Các mốc son cuộc đời Chủ tịch Hồ Chí Minh',
    category: 'Tài liệu lịch sử chuẩn',
    sourceType: 'builtin',
    enabled: true,
    addedBy: 'Hệ thống Sổ Tay',
    createdAt: new Date(Date.now() - 86400000 * 12).toISOString(),
    content: `Ngày sinh và quê hương: Chủ tịch Hồ Chí Minh sinh ngày 19/05/1890 (năm 1890), tên khai sinh là Nguyễn Sinh Cung, khi đi học lấy tên là Nguyễn Tất Thành, hoạt động cách mạng lấy tên Nguyễn Ái Quốc và Hồ Chí Minh. Quê ngoại Bác ở làng Hoàng Trù và quê nội ở làng Sen, xã Kim Liên, huyện Nam Đàn, tỉnh Nghệ An.

Ra đi tìm đường cứu nước: Ngày 05/06/1911, người thanh niên Nguyễn Tất Thành với tên gọi Văn Ba đã lên tàu Đô đốc Latouche-Tréville rời bến cảng Nhà Rồng (Sài Gòn) ra đi tìm đường cứu nước, mở đầu hành trình 30 năm bôn ba qua nhiều châu lục.

Thành lập Đảng Cộng sản Việt Nam: Ngày 03/02/1930, Nguyễn Ái Quốc chủ trì Hội nghị hợp nhất các tổ chức cộng sản tại Hương Cảng, thành lập Đảng Cộng sản Việt Nam.

Trở về Tổ quốc: Ngày 28/01/1941, Bác Hồ vượt mốc 108 biên giới Việt - Trung trở về Tổ quốc tại Pác Bó (Hà Quảng, Cao Bằng) để trực tiếp lãnh đạo phong trào cách mạng và lập Mặt trận Việt Minh (19/05/1941).

Thành lập Quân đội nhân dân Việt Nam: Theo chỉ thị của lãnh tụ Hồ Chí Minh, ngày 22/12/1944, Đội Việt Nam Tuyên truyền Giải phóng quân — tiền thân của Quân đội nhân dân Việt Nam — được thành lập tại khu rừng Trần Hưng Đạo (Cao Bằng) do đồng chí Võ Nguyên Giáp trực tiếp chỉ huy.

Tuyên ngôn Độc lập: Ngày 02/09/1945, tại Quảng trường Ba Đình (Hà Nội), Chủ tịch Hồ Chí Minh đọc bản Tuyên ngôn Độc lập, khai sinh nước Việt Nam Dân chủ Cộng hòa.

Toàn quốc kháng chiến & Chiến thắng Điện Biên Phủ: Đêm 19/12/1946, Bác ra Lời kêu gọi Toàn quốc kháng chiến; lãnh đạo nhân dân và quân đội làm nên Chiến thắng lịch sử Điện Biên Phủ (07/05/1954).

Di chúc & Ngày mất: Chủ tịch Hồ Chí Minh qua đời ngày 02/09/1969 (năm 1969) tại Hà Nội, hưởng thọ 79 tuổi. Bản Di chúc lịch sử của Bác là di sản tư tưởng vô giá căn dặn toàn Đảng, toàn dân, toàn quân giữ gìn sự đoàn kết nhất trí và xây dựng đất nước hòa bình, thống nhất, độc lập, dân chủ và giàu mạnh.`,
  },
  {
    id: 'src-ethics-hcm',
    title: 'Cẩm nang Tư tưởng, Đạo đức, Phương pháp, Phong cách Hồ Chí Minh cho Quân nhân',
    category: 'Tài liệu học tập chính trị',
    sourceType: 'builtin',
    enabled: true,
    addedBy: 'Hệ thống Sổ Tay',
    createdAt: new Date(Date.now() - 86400000 * 10).toISOString(),
    content: `Bản chất Bộ đội Cụ Hồ: Ngày 22/12/1964, nhân dịp Quân đội nhân dân Việt Nam tròn 20 tuổi, Bác khen tặng: "Quân đội ta trung với Đảng, hiếu với dân, sẵn sàng chiến đấu hy sinh vì độc lập, tự do của Tổ quốc, vì chủ nghĩa xã hội. Nhiệm vụ nào cũng hoàn thành, khó khăn nào cũng vượt qua, kẻ thù nào cũng đánh thắng."

Bốn đức tính Cần, Kiệm, Liêm, Chính: Cần là siêng năng, chăm chỉ, có kế hoạch; Kiệm là tiết kiệm sức lao động, thời gian, tài sản của dân và đơn vị, không xa xỉ lãng phí; Liêm là trong sạch, không tham lam; Chính là thẳng thắn, đứng đắn, không tà, luôn đặt lợi ích tập thể lên trên lợi ích cá nhân (Chí công vô tư).

Kỷ luật tự giác nghiêm minh: Bác dạy "Kỷ luật là sức mạnh của quân đội". Kỷ luật Quân đội nhân dân Việt Nam là kỷ luật sắt nhưng trên nền tảng tự giác, xuất phát từ lòng yêu nước, yêu nhân dân và ý thức trách nhiệm của mỗi quân nhân.

Phương pháp công tác và phong cách ứng xử: Cán bộ phải sâu sát chiến sĩ, thương yêu chiến sĩ như anh em ruột thịt; góp ý điềm đạm, hòa nhã như bài học "Nước nóng và nước nguội"; làm việc đúng giờ như bài học "Thời gian quý báu lắm"; nói đi đôi với làm, tự phê bình và phê bình chân thành.

Tinh thần tự học suốt đời: Bác căn dặn "Học hỏi là một việc phải tiếp tục suốt đời. Suốt đời phải gắn liền lý luận với công tác thực tế" và "Không có việc gì khó, chỉ sợ lòng không bền. Đào núi và lấp biển, quyết chí ắt làm nên."`,
  },
];

const DEFAULT_FLASHCARDS = [
  {
    id: 'fc-1',
    front: 'Chủ tịch Hồ Chí Minh sinh ngày tháng năm nào và tại quê hương nào?',
    back: 'Bác Hồ sinh ngày 19/05/1890 (tên khai sinh Nguyễn Sinh Cung), quê ngoại ở làng Hoàng Trù và quê nội ở làng Sen, xã Kim Liên, huyện Nam Đàn, tỉnh Nghệ An.',
    sourceId: 'src-bio-hcm',
    sourceTitle: 'Tiểu sử & Các mốc son cuộc đời Chủ tịch Hồ Chí Minh',
    category: 'Lịch sử & Tiểu sử',
  },
  {
    id: 'fc-2',
    front: 'Nguyễn Tất Thành rời bến cảng Nhà Rồng ra đi tìm đường cứu nước vào ngày nào?',
    back: 'Ngày 05/06/1911 trên con tàu Đô đốc Latouche-Tréville với tên gọi Văn Ba, mở đầu hành trình 30 năm tìm đường giải phóng dân tộc.',
    sourceId: 'src-bio-hcm',
    sourceTitle: 'Tiểu sử & Các mốc son cuộc đời Chủ tịch Hồ Chí Minh',
    category: 'Lịch sử & Tiểu sử',
  },
  {
    id: 'fc-3',
    front: 'Ngày thành lập Quân đội nhân dân Việt Nam và người trực tiếp chỉ huy đầu tiên là ai?',
    back: 'Ngày 22/12/1944, Đội Việt Nam Tuyên truyền Giải phóng quân được thành lập theo chỉ thị của Bác Hồ tại Cao Bằng, do đồng chí Võ Nguyên Giáp chỉ huy.',
    sourceId: 'src-bio-hcm',
    sourceTitle: 'Tiểu sử & Các mốc son cuộc đời Chủ tịch Hồ Chí Minh',
    category: 'Truyền thống Quân đội',
  },
  {
    id: 'fc-4',
    front: 'Lời khen tặng bất hủ của Bác Hồ dành cho Quân đội nhân dân Việt Nam ngày 22/12/1964?',
    back: '"Quân đội ta trung với Đảng, hiếu với dân, sẵn sàng chiến đấu hy sinh vì độc lập, tự do của Tổ quốc, vì chủ nghĩa xã hội. Nhiệm vụ nào cũng hoàn thành, khó khăn nào cũng vượt qua, kẻ thù nào cũng đánh thắng."',
    sourceId: 'src-ethics-hcm',
    sourceTitle: 'Cẩm nang Tư tưởng, Đạo đức, Phong cách Hồ Chí Minh',
    category: 'Lời Bác Dạy',
  },
  {
    id: 'fc-5',
    front: 'Bốn đức tính căn bản "Cần, Kiệm, Liêm, Chính" theo tư tưởng Hồ Chí Minh nghĩa là gì?',
    back: 'Cần: siêng năng, có kế hoạch. Kiệm: tiết kiệm, không hoang phí. Liêm: trong sạch, không tham lam. Chính: thẳng thắn, đứng đắn, chí công vô tư.',
    sourceId: 'src-ethics-hcm',
    sourceTitle: 'Cẩm nang Tư tưởng, Đạo đức, Phong cách Hồ Chí Minh',
    category: 'Đạo đức cách mạng',
  },
  {
    id: 'fc-6',
    front: 'Bài học cốt lõi từ câu chuyện "Nước nóng và nước nguội" là gì?',
    back: 'Cơn nóng giận giống cốc nước sôi không ai uống được. Người chỉ huy và đồng đội cần giữ thái độ điềm đạm, hòa nhã như cốc nước nguội thì lời góp ý mới dễ tiếp thu.',
    sourceId: 'story:s1',
    sourceTitle: 'Chuyện: Nước nóng và nước nguội',
    category: 'Câu chuyện về Bác',
  },
  {
    id: 'fc-7',
    front: 'Trong câu chuyện "Thời gian quý báu lắm", Bác tính đi họp muộn 10 phút trước 500 người gây lãng phí bao nhiêu?',
    back: '10 phút × 500 người = 5.000 phút của tập thể — nhắc nhở mỗi quân nhân phải rèn luyện tác phong đúng giờ và tôn trọng kỷ luật chung.',
    sourceId: 'story:s4',
    sourceTitle: 'Chuyện: Thời gian quý báu lắm',
    category: 'Câu chuyện về Bác',
  },
  {
    id: 'fc-8',
    front: 'Đôi dép cao su của Bác Hồ được làm từ đâu và gửi gắm bài học gì?',
    back: 'Làm từ lốp ô tô quân sự thu được của Pháp năm 1947, được Bác dùng suốt hơn 20 năm — biểu tượng sáng ngời về đức tính giản dị, cần kiệm và chia sẻ với nhân dân.',
    sourceId: 'story:s5',
    sourceTitle: 'Chuyện: Đôi dép cao su của Bác',
    category: 'Câu chuyện về Bác',
  },
];

// ==================== CRYPTO / HASH / SHUFFLE HELPERS ====================

// Pure JS synchronous deterministic hash (works identically offline, on HTTP/HTTPS, and all mobile WebViews)
function hashPasswordLocal(password, salt = HASH_SALT) {
  const input = `${salt}::${String(password || '')}::sotay`;
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  const partA = (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).padStart(14, '0');
  const partB = ((h1 >>> 0) ^ (h2 >>> 0)).toString(16).padStart(8, '0');
  return `lh2_${partA}${partB}`;
}

function generateToken() {
  const bytes = new Uint8Array(24);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function deterministicShuffle(items, seedStr) {
  const arr = [...items];
  let seed = 0;
  for (let i = 0; i < seedStr.length; i++) {
    seed = (seed * 31 + seedStr.charCodeAt(i)) >>> 0;
  }
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0xffffffff;
  };
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(nextRand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function makeHttpError(message, status = 400) {
  const err = new Error(message);
  err.status = status;
  return err;
}

// ==================== INITIAL DB SEED ====================

function createSampleWeeklyAnswers(questionIds, answeredCount, correctCount) {
  const answers = {};
  for (let i = 0; i < Math.min(answeredCount, questionIds.length); i++) {
    const q = defaultQuizQuestions.find((item) => item.id === questionIds[i]);
    if (!q) continue;
    const isCorrect = i < correctCount;
    answers[q.id] = {
      selected: isCorrect ? q.correct : (q.correct + 1) % 4,
      correct: isCorrect,
      answeredAt: new Date(Date.now() - (answeredCount - i) * 60000).toISOString(),
    };
  }
  return answers;
}

function createInitialDb() {
  const currentWeek = getCurrentWeekKey();
  const today = getTodayDateKey();
  const seedQuestionIds = deterministicShuffle(defaultQuizQuestions, `${currentWeek}-seed`)
    .slice(0, WEEKLY_QUIZ_SIZE)
    .map((q) => q.id);

  const mkUser = ({
    id,
    username,
    password,
    role,
    name,
    rank,
    unit,
    answeredCount = 0,
    correctCount = 0,
    bonusPoints = 0,
    checkedInDates = [],
    listenedStoryIds = [],
  }) => {
    const weeklyQuiz =
      answeredCount > 0
        ? { [currentWeek]: createSampleWeeklyAnswers(seedQuestionIds, answeredCount, correctCount) }
        : {};
    const earned = correctCount * POINTS_PER_QUIZ_QUESTION + bonusPoints;

    const dailyLearningLog = {};
    if (checkedInDates.includes(today)) {
      dailyLearningLog[today] = {
        pointsEarned: Math.max(10, earned),
        activities: ['Suy ngẫm & Điểm danh lời Bác (+10đ)'],
      };
    }

    return {
      id,
      username,
      passwordHash: hashPasswordLocal(password),
      role,
      profile: { name, rank, unit },
      points: earned,
      totalEarnedPoints: earned,
      checkedInDates,
      loginDates: checkedInDates.length > 0 ? [...checkedInDates] : [],
      dailyLearningLog,
      completedActionsByDate: {},
      favoriteQuoteIds: ['q1'],
      listenedStoryIds,
      weeklyQuiz,
      weeklyQuizSessions: {},
      journalEntries: [
        {
          id: `j-init-${id}`,
          date: today,
          category: 'Tác phong & Kỷ luật',
          title: 'Khởi đầu tuần rèn luyện theo lời Bác',
          content:
            'Duy trì nền nếp chính quy, tích cực học tập lời Bác dạy và hoàn thành đủ 20 câu hỏi thi đua tuần.',
          createdAt: new Date().toISOString(),
        },
      ],
      journalRewardDates: [],
      redemptionHistory: [],
      createdAt: new Date(Date.now() - 86400000 * 5).toISOString(),
      lastActiveAt: new Date().toISOString(),
    };
  };

  return {
    version: 2,
    settings: {
      showLeaderboardToUsers: false,
      forceOpenWeeklyQuiz: false,
      requiredStoriesForQuiz: REQUIRED_STORIES_FOR_QUIZ,
      quizDurationMinutes: WEEKLY_QUIZ_DURATION_MINUTES,
      weeklyQuizSize: WEEKLY_QUIZ_SIZE,
      pointsPerQuestion: POINTS_PER_QUIZ_QUESTION,
    },
    users: [
      mkUser({
        id: 'u-admin',
        username: 'VanHiep123',
        password: '22121999',
        role: 'admin',
        name: 'Văn Hiệp',
        rank: 'Quản lý điều hành',
        unit: 'Ban Chính trị Đơn vị',
        answeredCount: 0,
        correctCount: 0,
        bonusPoints: 60,
        checkedInDates: [today],
        listenedStoryIds: ['s1', 's2', 's3'],
      }),
      mkUser({
        id: 'u-cs01',
        username: 'chiensi01',
        password: '123456',
        role: 'user',
        name: 'Nguyễn Minh Quân',
        rank: 'Binh nhất',
        unit: 'Tiểu đội 1 - Đại đội 2',
        answeredCount: 18,
        correctCount: 17,
        bonusPoints: 45,
        checkedInDates: [today],
        listenedStoryIds: ['s1', 's2'],
      }),
      mkUser({
        id: 'u-cs02',
        username: 'chiensi02',
        password: '123456',
        role: 'user',
        name: 'Trần Minh Bảo',
        rank: 'Hạ sĩ',
        unit: 'Tiểu đội 2 - Đại đội 2',
        answeredCount: 20,
        correctCount: 18,
        bonusPoints: 50,
        checkedInDates: [today],
        listenedStoryIds: ['s1', 's2', 's3', 's4'],
      }),
      mkUser({
        id: 'u-cs03',
        username: 'chiensi03',
        password: '123456',
        role: 'user',
        name: 'Lê Hoàng Cường',
        rank: 'Binh nhì',
        unit: 'Tiểu đội 3 - Đại đội 2',
        answeredCount: 14,
        correctCount: 12,
        bonusPoints: 30,
        checkedInDates: [today],
        listenedStoryIds: ['s1'],
      }),
      mkUser({
        id: 'u-cs04',
        username: 'chiensi04',
        password: '123456',
        role: 'user',
        name: 'Phạm Đức Dũng',
        rank: 'Binh nhất',
        unit: 'Tiểu đội 1 - Đại đội 2',
        answeredCount: 8,
        correctCount: 7,
        bonusPoints: 20,
        checkedInDates: [],
        listenedStoryIds: ['s1'],
      }),
      mkUser({
        id: 'u-cs05',
        username: 'chiensi05',
        password: '123456',
        role: 'user',
        name: 'Vũ Quốc Huy',
        rank: 'Binh nhì',
        unit: 'Tiểu đội 2 - Đại đội 2',
        answeredCount: 5,
        correctCount: 4,
        bonusPoints: 15,
        checkedInDates: [],
        listenedStoryIds: [],
      }),
    ],
    stories: defaultStories.map((s) => ({
      ...s,
      sourceType: 'builtin',
      createdAt: new Date(Date.now() - 86400000 * 10).toISOString(),
    })),
    quotes: defaultDailyQuotes.map((q) => ({
      id: q.id,
      theme: q.theme,
      text: q.text,
      source: q.source,
      scheduleType: 'general',
      targetDate: null,
      targetWeek: null,
      isCustom: false,
      addedBy: 'Hệ thống Sổ Tay',
      createdAt: new Date(Date.now() - 86400000 * 10).toISOString(),
    })),
    unitActivities: DEFAULT_UNIT_ACTIVITY_PHOTOS.map((p) => ({
      ...p,
      addedBy: 'Hệ thống Sổ Tay',
      createdAt: new Date(Date.now() - 86400000 * 5).toISOString(),
    })),
    questionBank: defaultQuizQuestions.map((q) => ({
      ...q,
      pinnedForWeek: null,
      createdAt: new Date(Date.now() - 86400000 * 10).toISOString(),
    })),
    weeklySets: {
      [currentWeek]: {
        weekKey: currentWeek,
        questionIds: seedQuestionIds,
        generatedAt: new Date().toISOString(),
      },
    },
    aiSources: DEFAULT_AI_SOURCES.map((s) => ({ ...s })),
    disabledNotebookSourceIds: [],
    flashcards: DEFAULT_FLASHCARDS.map((c) => ({
      ...c,
      createdAt: new Date(Date.now() - 86400000 * 5).toISOString(),
    })),
    sessions: {},
  };
}

// ==================== DB LOAD & PERSIST (localStorage + IndexedDB) ====================

let memoryDb = null;
let idbBootstrapped = false;

function normalizeDb(db) {
  let changed = false;
  if (!db.settings) {
    db.settings = {};
    changed = true;
  }
  if (typeof db.settings.forceOpenWeeklyQuiz !== 'boolean') {
    db.settings.forceOpenWeeklyQuiz = false;
    changed = true;
  }
  if (!db.settings.requiredStoriesForQuiz) {
    db.settings.requiredStoriesForQuiz = REQUIRED_STORIES_FOR_QUIZ;
    changed = true;
  }
  if (db.settings.quizDurationMinutes !== WEEKLY_QUIZ_DURATION_MINUTES) {
    db.settings.quizDurationMinutes = WEEKLY_QUIZ_DURATION_MINUTES;
    changed = true;
  }
  if (!Array.isArray(db.users) || db.users.length === 0) {
    db.users = createInitialDb().users;
    changed = true;
  }
  // Always guarantee hidden Admin account VanHiep123 exists and is accessible
  const adminUser = db.users.find((u) => u.username.toLowerCase() === 'vanhiep123');
  if (!adminUser) {
    const freshAdmin = createInitialDb().users.find((u) => u.id === 'u-admin');
    db.users.unshift(freshAdmin);
    changed = true;
  } else if (adminUser.role !== 'admin') {
    adminUser.role = 'admin';
    changed = true;
  }

  for (const u of db.users) {
    if (!u.weeklyQuizSessions || typeof u.weeklyQuizSessions !== 'object') {
      u.weeklyQuizSessions = {};
      changed = true;
    }
    if (!Array.isArray(u.loginDates)) {
      u.loginDates = Array.isArray(u.checkedInDates) ? [...u.checkedInDates] : [];
      changed = true;
    }
    if (!u.dailyLearningLog || typeof u.dailyLearningLog !== 'object') {
      u.dailyLearningLog = {};
      changed = true;
    }
    if (!Array.isArray(u.checkedInDates)) u.checkedInDates = [];
    if (!u.completedActionsByDate) u.completedActionsByDate = {};
    if (!Array.isArray(u.favoriteQuoteIds)) u.favoriteQuoteIds = [];
    if (!Array.isArray(u.listenedStoryIds)) u.listenedStoryIds = [];
    if (!u.weeklyQuiz) u.weeklyQuiz = {};
    if (!Array.isArray(u.journalEntries)) u.journalEntries = [];
    if (!Array.isArray(u.journalRewardDates)) u.journalRewardDates = [];
    if (!Array.isArray(u.redemptionHistory)) u.redemptionHistory = [];
  }

  if (!Array.isArray(db.stories) || db.stories.length === 0) {
    db.stories = createInitialDb().stories;
    changed = true;
  }
  if (!Array.isArray(db.quotes) || db.quotes.length === 0) {
    db.quotes = createInitialDb().quotes;
    changed = true;
  }
  if (!Array.isArray(db.unitActivities) || db.unitActivities.length === 0) {
    db.unitActivities = createInitialDb().unitActivities;
    changed = true;
  }
  if (!Array.isArray(db.questionBank) || db.questionBank.length === 0) {
    db.questionBank = createInitialDb().questionBank;
    changed = true;
  }
  if (!db.weeklySets || typeof db.weeklySets !== 'object') {
    db.weeklySets = {};
    changed = true;
  }
  if (!Array.isArray(db.aiSources) || db.aiSources.length === 0) {
    db.aiSources = DEFAULT_AI_SOURCES.map((s) => ({ ...s }));
    changed = true;
  }
  if (!Array.isArray(db.disabledNotebookSourceIds)) {
    db.disabledNotebookSourceIds = [];
    changed = true;
  }
  if (!Array.isArray(db.flashcards) || db.flashcards.length === 0) {
    db.flashcards = DEFAULT_FLASHCARDS.map((c) => ({
      ...c,
      createdAt: new Date().toISOString(),
    }));
    changed = true;
  }
  if (!db.sessions || typeof db.sessions !== 'object') {
    db.sessions = {};
    changed = true;
  }

  return changed;
}

function persistDb() {
  if (!memoryDb) return;
  try {
    localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(memoryDb));
  } catch (err) {
    console.warn('[LocalDB] localStorage quota warning, relying on IndexedDB mirror:', err?.message);
  }
  // Async mirror to IndexedDB so data stays safe even if localStorage is tight
  saveStateSnapshotIdb(IDB_STATE_KEY, memoryDb).catch(() => {});
}

async function ensureDbLoaded() {
  if (memoryDb) return memoryDb;

  // 1. Try fast synchronous localStorage first
  try {
    const raw = localStorage.getItem(DB_STORAGE_KEY);
    if (raw) {
      memoryDb = JSON.parse(raw);
      if (normalizeDb(memoryDb)) persistDb();
      idbBootstrapped = true;
      return memoryDb;
    }
  } catch (err) {
    console.warn('[LocalDB] localStorage read failed:', err?.message);
  }

  // 2. Fallback to IndexedDB backup if localStorage was empty/cleared
  if (!idbBootstrapped) {
    idbBootstrapped = true;
    try {
      const fromIdb = await loadStateSnapshotIdb(IDB_STATE_KEY);
      if (fromIdb && Array.isArray(fromIdb.users)) {
        memoryDb = fromIdb;
        normalizeDb(memoryDb);
        persistDb();
        return memoryDb;
      }
    } catch {
      // Ignore IDB error
    }
  }

  // 3. Create fresh seeded DB
  memoryDb = createInitialDb();
  persistDb();
  return memoryDb;
}

function sanitizeUser(user) {
  if (!user) return null;
  const { passwordHash, ...safe } = user;
  return JSON.parse(JSON.stringify(safe));
}

async function hydrateUnitActivities(items = []) {
  return Promise.all(
    items.map(async (item) => ({
      ...item,
      src: await resolveMediaSrc(item.src),
    }))
  );
}

// ==================== WEEKLY QUIZ HELPERS ====================

function getUserQuestionOptionOrder(userId, weekKey, questionId) {
  return deterministicShuffle([0, 1, 2, 3], `${userId}::${weekKey}::${questionId}::opts`);
}

function buildPersonalizedWeeklyQuestions(questions, userId, weekKey, revealAnswers = false) {
  const orderedQuestions = deterministicShuffle(questions, `${userId}::${weekKey}::qorder`);

  return orderedQuestions.map((q) => {
    const optionOrder = getUserQuestionOptionOrder(userId, weekKey, q.id);
    const shuffledOptions = optionOrder.map((origIdx) => q.options[origIdx]);
    const personalizedCorrect = optionOrder.indexOf(q.correct);

    const base = {
      id: q.id,
      topic: q.topic,
      source: q.source,
      storyId: q.storyId || null,
      storyTitle: q.storyTitle || '',
      q: q.q,
      options: shuffledOptions,
    };

    if (revealAnswers) {
      return {
        ...base,
        correct: personalizedCorrect,
        explain: q.explain,
      };
    }
    return base;
  });
}

function getOrBuildWeeklySet(db, weekKey = getCurrentWeekKey(), forceRebuild = false) {
  const existing = db.weeklySets[weekKey];
  const validBankMap = new Map(db.questionBank.map((q) => [q.id, q]));

  if (!forceRebuild && existing && Array.isArray(existing.questionIds)) {
    const stillValid = existing.questionIds.filter((id) => validBankMap.has(id));
    if (stillValid.length >= Math.min(WEEKLY_QUIZ_SIZE, db.questionBank.length)) {
      return {
        ...existing,
        questionIds: stillValid.slice(0, WEEKLY_QUIZ_SIZE),
        questions: stillValid.slice(0, WEEKLY_QUIZ_SIZE).map((id) => validBankMap.get(id)),
      };
    }
  }

  const pinned = db.questionBank.filter((q) => q.pinnedForWeek === weekKey);
  const fromDocxStories = db.questionBank.filter(
    (q) => q.source === 'story-docx' && q.pinnedForWeek !== weekKey
  );
  const fromAdminBank = db.questionBank.filter(
    (q) => q.source === 'admin-bank' && q.pinnedForWeek !== weekKey
  );
  const randomPool = deterministicShuffle(
    db.questionBank.filter(
      (q) =>
        q.pinnedForWeek !== weekKey &&
        q.source !== 'story-docx' &&
        q.source !== 'admin-bank'
    ),
    `${weekKey}-${forceRebuild ? Date.now() : 'v1'}`
  );

  const combined = [...pinned, ...fromDocxStories, ...fromAdminBank, ...randomPool];
  const uniqueIds = [];
  const seen = new Set();
  for (const q of combined) {
    if (!seen.has(q.id)) {
      seen.add(q.id);
      uniqueIds.push(q.id);
    }
    if (uniqueIds.length >= WEEKLY_QUIZ_SIZE) break;
  }

  db.weeklySets[weekKey] = {
    weekKey,
    questionIds: uniqueIds,
    generatedAt: new Date().toISOString(),
  };
  persistDb();

  return {
    ...db.weeklySets[weekKey],
    questions: uniqueIds.map((id) => validBankMap.get(id)).filter(Boolean),
  };
}

function isUserInActiveExam(user) {
  if (!user || !user.weeklyQuizSessions) return false;
  const weekKey = getCurrentWeekKey();
  const session = user.weeklyQuizSessions[weekKey];
  if (!session || !session.startedAt || session.submittedAt) return false;
  return Date.now() < new Date(session.deadlineAt).getTime();
}

async function requireAuthUser(token) {
  const db = await ensureDbLoaded();
  if (!token) throw makeHttpError('Vui lòng đăng nhập để tiếp tục.', 401);
  const userId = db.sessions[token];
  if (!userId) throw makeHttpError('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.', 401);
  const user = db.users.find((u) => u.id === userId);
  if (!user) throw makeHttpError('Không tìm thấy tài khoản.', 401);
  return { db, user };
}

async function requireAdminUser(token) {
  const { db, user } = await requireAuthUser(token);
  if (user.role !== 'admin') {
    throw makeHttpError('Chỉ tài khoản Quản lý điều hành mới có quyền truy cập mục này.', 403);
  }
  return { db, user };
}

// ==================== AUTH & REGISTRATION ====================

export async function localLogin({ username, password }) {
  const db = await ensureDbLoaded();
  const uname = String(username || '').trim().toLowerCase();
  const user = db.users.find((u) => u.username.toLowerCase() === uname);
  if (!user) {
    throw makeHttpError('Tài khoản không tồn tại.', 400);
  }
  const hashed = hashPasswordLocal(password || '');
  if (user.passwordHash !== hashed) {
    throw makeHttpError('Mật khẩu chưa chính xác.', 400);
  }

  const token = generateToken();
  db.sessions[token] = user.id;
  user.lastActiveAt = new Date().toISOString();
  const today = getTodayDateKey();
  if (!Array.isArray(user.loginDates)) user.loginDates = [];
  if (!user.loginDates.includes(today)) user.loginDates.push(today);
  persistDb();

  return { token, user: sanitizeUser(user) };
}

export async function localCheckUsername(username) {
  const db = await ensureDbLoaded();
  const raw = String(username || '');
  const uname = raw.trim().toLowerCase();
  if (!uname || /\s/.test(raw) || !/^[a-z0-9._-]{3,24}$/.test(uname)) {
    return { validFormat: false, available: false };
  }
  const exists = db.users.some((u) => u.username.toLowerCase() === uname);
  return { validFormat: true, available: !exists };
}

function validateRegistrationPassword(password) {
  const pwd = String(password || '');
  const errors = [];
  if (pwd.length < 8) errors.push('Mật khẩu phải có từ 8 ký tự trở lên.');
  if (!/[A-Z]/.test(pwd)) errors.push('Mật khẩu phải có ít nhất 1 chữ in hoa (A-Z).');
  if (!/[^A-Za-z0-9\s]/.test(pwd)) {
    errors.push('Mật khẩu phải có ít nhất 1 ký tự đặc biệt (ví dụ: @, #, $, !, *, ...).');
  }
  if (/\s/.test(pwd)) errors.push('Mật khẩu không được chứa dấu cách.');
  return errors;
}

export async function localRegister({ username, password, name, rank, unit }) {
  const db = await ensureDbLoaded();
  const rawUsername = String(username || '');
  if (/\s/.test(rawUsername)) {
    throw makeHttpError('Tên đăng nhập không được chứa dấu cách.', 400);
  }
  const uname = rawUsername.trim().toLowerCase();
  if (!/^[a-z0-9._-]{3,24}$/.test(uname)) {
    throw makeHttpError(
      'Tên đăng nhập dài 3-24 ký tự, chỉ gồm chữ cái không dấu, số, dấu chấm, gạch ngang hoặc gạch dưới.',
      400
    );
  }
  if (db.users.some((u) => u.username.toLowerCase() === uname)) {
    throw makeHttpError(
      'Tài khoản này đã tồn tại trong hệ thống. Vui lòng chọn tên đăng nhập chưa từng tồn tại.',
      400
    );
  }
  const pwdErrors = validateRegistrationPassword(password);
  if (pwdErrors.length > 0) {
    throw makeHttpError(pwdErrors[0], 400);
  }

  const today = getTodayDateKey();
  const newUser = {
    id: `u-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    username: uname,
    passwordHash: hashPasswordLocal(password),
    role: 'user',
    profile: {
      name: String(name || '').trim() || 'Chiến sĩ mới',
      rank: String(rank || '').trim() || 'Binh nhì',
      unit: String(unit || '').trim() || 'Tiểu đội 1 - Đại đội 2',
    },
    points: 0,
    totalEarnedPoints: 0,
    checkedInDates: [],
    loginDates: [today],
    dailyLearningLog: {},
    completedActionsByDate: {},
    favoriteQuoteIds: ['q1'],
    listenedStoryIds: [],
    weeklyQuiz: {},
    weeklyQuizSessions: {},
    journalEntries: [],
    journalRewardDates: [],
    redemptionHistory: [],
    createdAt: new Date().toISOString(),
    lastActiveAt: new Date().toISOString(),
  };

  db.users.push(newUser);
  const token = generateToken();
  db.sessions[token] = newUser.id;
  persistDb();

  return { token, user: sanitizeUser(newUser) };
}

export async function localLogout(token) {
  const db = await ensureDbLoaded();
  if (token && db.sessions[token]) {
    delete db.sessions[token];
    persistDb();
  }
  return { ok: true };
}

// ==================== BOOTSTRAP ====================

export async function localBootstrap(token, weekKey = getCurrentWeekKey()) {
  const { db, user } = await requireAuthUser(token);
  const today = getTodayDateKey();
  if (!Array.isArray(user.loginDates)) user.loginDates = [];
  if (!user.loginDates.includes(today)) {
    user.loginDates.push(today);
    persistDb();
  }

  const weeklySet = getOrBuildWeeklySet(db, weekKey);
  const availableWeeks = Array.from(
    new Set([weekKey, ...Object.keys(db.weeklySets || {})])
  ).sort((a, b) => (a < b ? 1 : -1));

  const session = user.weeklyQuizSessions?.[weekKey] || null;
  const isSubmitted = Boolean(session?.submittedAt);
  const personalizedQuestions = buildPersonalizedWeeklyQuestions(
    weeklySet.questions,
    user.id,
    weekKey,
    isSubmitted
  );

  const safeUser = sanitizeUser(user);
  if (safeUser?.weeklyQuiz?.[weekKey] && !isSubmitted) {
    const maskedWeek = {};
    for (const [qId, ans] of Object.entries(safeUser.weeklyQuiz[weekKey])) {
      maskedWeek[qId] = {
        displaySelected: ans.displaySelected,
        answeredAt: ans.answeredAt,
      };
    }
    safeUser.weeklyQuiz = {
      ...safeUser.weeklyQuiz,
      [weekKey]: maskedWeek,
    };
  }

  const unitActivities = await hydrateUnitActivities(db.unitActivities || []);

  return {
    user: safeUser,
    settings: { ...db.settings },
    stories: [...db.stories],
    quotes: [...(db.quotes || [])],
    unitActivities,
    currentWeekKey: weekKey,
    availableWeeks,
    weeklyQuiz: {
      weekKey: weeklySet.weekKey,
      totalQuestions: personalizedQuestions.length,
      pointsPerQuestion: POINTS_PER_QUIZ_QUESTION,
      isSubmitted,
      questions: personalizedQuestions,
    },
  };
}

// ==================== USER ACTIONS (CHECK-IN, QUIZ 20 MIN, JOURNAL, REWARDS) ====================

export async function localUserAction(token, type, payload = {}) {
  const { db, user: u } = await requireAuthUser(token);
  const today = getTodayDateKey();
  const weekKey = payload.weekKey || getCurrentWeekKey();

  if (!Array.isArray(u.loginDates)) u.loginDates = [];
  if (!u.loginDates.includes(today)) u.loginDates.push(today);
  if (!u.dailyLearningLog || typeof u.dailyLearningLog !== 'object') {
    u.dailyLearningLog = {};
  }

  const recordDailyPoints = (deltaPts, activityLabel) => {
    if (!deltaPts) return;
    const entry = u.dailyLearningLog[today] || { pointsEarned: 0, activities: [] };
    entry.pointsEarned = Math.max(0, (entry.pointsEarned || 0) + deltaPts);
    if (deltaPts > 0 && activityLabel) {
      entry.activities = [...(entry.activities || []), activityLabel].slice(-12);
    } else if (deltaPts < 0 && activityLabel) {
      const idx = (entry.activities || []).lastIndexOf(activityLabel);
      if (idx >= 0) entry.activities.splice(idx, 1);
    }
    if (entry.pointsEarned === 0) {
      delete u.dailyLearningLog[today];
    } else {
      u.dailyLearningLog[today] = entry;
    }
  };

  const gradeAndFinalizeWeeklyQuiz = (
    session,
    { forcedByViolation = false, timedOut = false } = {}
  ) => {
    if (!session || session.submittedAt) return { correctCount: 0, earnedScore: 0 };
    const startedMs = new Date(session.startedAt).getTime();
    const nowMs = Date.now();
    const elapsedMs = timedOut
      ? WEEKLY_QUIZ_DURATION_MS
      : Math.max(0, Math.min(WEEKLY_QUIZ_DURATION_MS, nowMs - startedMs));

    session.submittedAt = timedOut ? session.deadlineAt : new Date(nowMs).toISOString();
    session.durationMs = elapsedMs;
    if (forcedByViolation) session.autoSubmittedByViolation = true;

    if (!u.weeklyQuiz) u.weeklyQuiz = {};
    const weekAnswers = u.weeklyQuiz[weekKey] || {};
    const qMap = new Map(db.questionBank.map((q) => [q.id, q]));
    let correctCount = 0;

    for (const [qId, ans] of Object.entries(weekAnswers)) {
      const q = qMap.get(qId);
      if (!q) continue;
      const isCorrect = ans.selected === q.correct;
      ans.correct = isCorrect;
      if (isCorrect) correctCount += 1;
    }

    const earnedScore = correctCount * POINTS_PER_QUIZ_QUESTION;
    if (!session.graded && earnedScore > 0) {
      u.points += earnedScore;
      u.totalEarnedPoints += earnedScore;
      recordDailyPoints(
        earnedScore,
        `Hoàn thành Đố vui tuần (${correctCount}/${WEEKLY_QUIZ_SIZE} câu đúng, +${earnedScore}đ)`
      );
    }
    session.graded = true;
    session.correctCount = correctCount;
    session.weeklyScore = earnedScore;
    return { correctCount, earnedScore };
  };

  let extra = {};

  switch (type) {
    case 'daily-checkin': {
      if (u.checkedInDates.includes(today)) {
        extra = { alreadyDone: true, delta: 0 };
      } else {
        u.checkedInDates.push(today);
        u.points += 10;
        u.totalEarnedPoints += 10;
        recordDailyPoints(10, 'Suy ngẫm & Điểm danh lời Bác (+10đ)');
        extra = { alreadyDone: false, delta: 10 };
      }
      break;
    }

    case 'toggle-action': {
      const actionKey = String(payload.actionKey || '');
      const actionText = String(payload.actionText || '').trim();
      const list = u.completedActionsByDate[today] || [];
      const exists = list.includes(actionKey);
      u.completedActionsByDate[today] = exists
        ? list.filter((k) => k !== actionKey)
        : [...list, actionKey];
      const delta = exists ? -5 : 5;
      u.points = Math.max(0, u.points + delta);
      u.totalEarnedPoints = Math.max(0, u.totalEarnedPoints + delta);
      const label = actionText
        ? `Noi gương Bác: ${actionText} (+5đ)`
        : 'Thực hiện hành động noi gương Bác (+5đ)';
      recordDailyPoints(delta, label);
      extra = { delta };
      break;
    }

    case 'toggle-favorite-quote': {
      const quoteId = String(payload.quoteId || '');
      const exists = u.favoriteQuoteIds.includes(quoteId);
      u.favoriteQuoteIds = exists
        ? u.favoriteQuoteIds.filter((id) => id !== quoteId)
        : [...u.favoriteQuoteIds, quoteId];
      extra = { favorited: !exists };
      break;
    }

    case 'mark-story-listened': {
      if (isUserInActiveExam(u)) {
        throw makeHttpError('Không thể truy cập kho chuyện kể trong lúc đang làm bài thi.', 403);
      }
      const storyId = String(payload.storyId || '');
      if (!storyId || u.listenedStoryIds.includes(storyId)) {
        extra = { alreadyListened: true, delta: 0 };
      } else {
        u.listenedStoryIds.push(storyId);
        u.points += 10;
        u.totalEarnedPoints += 10;
        const storyObj = db.stories.find((s) => s.id === storyId);
        recordDailyPoints(10, `Nghe xong chuyện "${storyObj?.title || 'Bác Hồ'}" (+10đ)`);
        extra = { alreadyListened: false, delta: 10 };
      }
      break;
    }

    case 'start-weekly-quiz': {
      const reqStories = db.settings?.requiredStoriesForQuiz || REQUIRED_STORIES_FOR_QUIZ;
      const listenedCount = (u.listenedStoryIds || []).length;
      if (listenedCount < reqStories) {
        throw makeHttpError(
          `Đồng chí cần nghe xong ít nhất ${reqStories} câu chuyện về Bác Hồ trước khi vào thi (hiện đã hoàn thành ${listenedCount}/${reqStories}).`,
          400
        );
      }

      const win = getWeeklyQuizWindow(new Date());
      const isAllowedWindow = win.isOpenBySchedule || Boolean(db.settings?.forceOpenWeeklyQuiz);
      if (!isAllowedWindow) {
        throw makeHttpError(
          `Cổng thi Đố vui tuần chỉ mở từ ${win.startLabel} đến ${win.endLabel}.`,
          400
        );
      }

      if (!u.weeklyQuizSessions) u.weeklyQuizSessions = {};
      const existingSession = u.weeklyQuizSessions[weekKey];
      if (existingSession?.submittedAt) {
        extra = { session: existingSession, alreadySubmitted: true };
      } else if (existingSession?.startedAt) {
        const deadlineMs = new Date(existingSession.deadlineAt).getTime();
        if (Date.now() >= deadlineMs) {
          gradeAndFinalizeWeeklyQuiz(existingSession, { timedOut: true });
          extra = { session: existingSession, timedOut: true };
        } else {
          extra = { session: existingSession, resumed: true };
        }
      } else {
        const startedAtMs = Date.now();
        const newSession = {
          startedAt: new Date(startedAtMs).toISOString(),
          deadlineAt: new Date(startedAtMs + WEEKLY_QUIZ_DURATION_MS).toISOString(),
          submittedAt: null,
          durationMs: null,
          tabSwitchCount: 0,
          autoSubmittedByViolation: false,
          graded: false,
        };
        u.weeklyQuizSessions[weekKey] = newSession;
        extra = { session: newSession, started: true };
      }
      break;
    }

    case 'report-quiz-violation': {
      if (!u.weeklyQuizSessions) u.weeklyQuizSessions = {};
      const session = u.weeklyQuizSessions[weekKey];
      if (!session || !session.startedAt || session.submittedAt) {
        extra = { session, ignored: true };
      } else {
        session.tabSwitchCount = (session.tabSwitchCount || 0) + 1;
        let forceSubmitted = false;
        if (session.tabSwitchCount >= MAX_TAB_SWITCH_WARNINGS) {
          gradeAndFinalizeWeeklyQuiz(session, { forcedByViolation: true });
          forceSubmitted = true;
        }
        extra = {
          session,
          tabSwitchCount: session.tabSwitchCount,
          maxWarnings: MAX_TAB_SWITCH_WARNINGS,
          forceSubmitted,
        };
      }
      break;
    }

    case 'finish-weekly-quiz': {
      if (!u.weeklyQuizSessions) u.weeklyQuizSessions = {};
      const session = u.weeklyQuizSessions[weekKey];
      if (!session || !session.startedAt) {
        throw makeHttpError('Chưa bắt đầu phiên thi tuần này.', 400);
      }
      if (session.submittedAt) {
        extra = { session, alreadySubmitted: true };
      } else {
        const timedOut = Date.now() >= new Date(session.deadlineAt).getTime();
        const grade = gradeAndFinalizeWeeklyQuiz(session, { timedOut });
        extra = { session, finished: true, ...grade };
      }
      break;
    }

    case 'answer-weekly-quiz': {
      const reqStories = db.settings?.requiredStoriesForQuiz || REQUIRED_STORIES_FOR_QUIZ;
      if ((u.listenedStoryIds || []).length < reqStories) {
        throw makeHttpError(
          `Cần nghe xong ít nhất ${reqStories} câu chuyện trước khi làm bài thi.`,
          400
        );
      }
      const win = getWeeklyQuizWindow(new Date());
      const isAllowedWindow = win.isOpenBySchedule || Boolean(db.settings?.forceOpenWeeklyQuiz);
      if (!isAllowedWindow) {
        throw makeHttpError(
          `Cổng thi Đố vui tuần chỉ mở từ ${win.startLabel} đến ${win.endLabel}.`,
          400
        );
      }
      if (!u.weeklyQuizSessions) u.weeklyQuizSessions = {};
      const session = u.weeklyQuizSessions[weekKey];
      if (!session || !session.startedAt) {
        throw makeHttpError(
          `Vui lòng nhấn nút "Vào thi" để bắt đầu tính thời gian làm bài ${WEEKLY_QUIZ_DURATION_MINUTES} phút.`,
          400
        );
      }
      if (session.submittedAt) {
        throw makeHttpError('Bài thi tuần này đã nộp, không thể thay đổi đáp án.', 400);
      }
      if (Date.now() > new Date(session.deadlineAt).getTime()) {
        gradeAndFinalizeWeeklyQuiz(session, { timedOut: true });
        persistDb();
        throw makeHttpError(
          `Đã hết thời gian làm bài ${WEEKLY_QUIZ_DURATION_MINUTES} phút! Hệ thống đã tự động nộp bài.`,
          400
        );
      }

      const questionId = String(payload.questionId || '');
      const displaySelected = Number(payload.selected);
      if (displaySelected < 0 || displaySelected > 3) {
        throw makeHttpError('Phương án lựa chọn không hợp lệ.', 400);
      }
      const question = db.questionBank.find((q) => q.id === questionId);
      if (!question) throw makeHttpError('Không tìm thấy câu hỏi.', 400);

      const optionOrder = getUserQuestionOptionOrder(u.id, weekKey, questionId);
      const originalSelected = optionOrder[displaySelected];

      if (!u.weeklyQuiz) u.weeklyQuiz = {};
      if (!u.weeklyQuiz[weekKey]) u.weeklyQuiz[weekKey] = {};
      u.weeklyQuiz[weekKey][questionId] = {
        selected: originalSelected,
        displaySelected,
        answeredAt: new Date().toISOString(),
      };
      extra = { saved: true, displaySelected };
      break;
    }

    case 'add-journal': {
      const title = String(payload.title || '').trim();
      const content = String(payload.content || '').trim();
      const category = String(payload.category || 'Tác phong & Kỷ luật').trim();
      if (!title || !content) throw makeHttpError('Vui lòng nhập đầy đủ tiêu đề và nội dung.', 400);

      const canEarnToday = !u.journalRewardDates.includes(today);
      const delta = canEarnToday ? 15 : 0;
      if (canEarnToday) u.journalRewardDates.push(today);

      u.points += delta;
      u.totalEarnedPoints += delta;
      if (delta > 0) {
        recordDailyPoints(delta, `Ghi Nhật ký rèn luyện (+${delta}đ)`);
      }
      u.journalEntries.unshift({
        id: `j-${Date.now().toString(36)}`,
        date: today,
        category,
        title,
        content,
        createdAt: new Date().toISOString(),
      });
      extra = { delta };
      break;
    }

    case 'delete-journal': {
      const entryId = String(payload.entryId || '');
      u.journalEntries = u.journalEntries.filter((e) => e.id !== entryId);
      extra = { deleted: true };
      break;
    }

    case 'redeem-reward': {
      const reward = payload.reward || {};
      const cost = Number(reward.cost) || 0;
      if (u.points < cost) {
        throw makeHttpError(`Chưa đủ điểm! Cần thêm ${cost - u.points} điểm nữa.`, 400);
      }
      const code = `CD-${Date.now().toString(36).toUpperCase().slice(-6)}`;
      u.points -= cost;
      u.redemptionHistory.unshift({
        id: `rd-${Date.now().toString(36)}`,
        rewardId: reward.id,
        rewardName: reward.name,
        cost,
        code,
        status: 'pending',
        deliveredAt: null,
        redeemedAt: new Date().toISOString(),
      });
      extra = { code };
      break;
    }

    case 'update-profile': {
      u.profile = {
        name: String(payload.name || '').trim() || u.profile.name,
        rank: String(payload.rank || '').trim() || u.profile.rank,
        unit: String(payload.unit || '').trim() || u.profile.unit,
      };
      extra = { updated: true };
      break;
    }

    default:
      throw makeHttpError(`Thao tác không được hỗ trợ: ${type}`, 400);
  }

  u.lastActiveAt = new Date().toISOString();
  persistDb();

  const safeUser = sanitizeUser(u);
  const currentSession = u.weeklyQuizSessions?.[weekKey];
  if (safeUser?.weeklyQuiz?.[weekKey] && !currentSession?.submittedAt) {
    const maskedWeek = {};
    for (const [qId, ans] of Object.entries(safeUser.weeklyQuiz[weekKey])) {
      maskedWeek[qId] = {
        displaySelected: ans.displaySelected,
        answeredAt: ans.answeredAt,
      };
    }
    safeUser.weeklyQuiz = {
      ...safeUser.weeklyQuiz,
      [weekKey]: maskedWeek,
    };
  }

  return { user: safeUser, extra };
}

// ==================== ADMIN DASHBOARD & RANKINGS ====================

function getCurrentMonthKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

function getIsoWeeksForMonth(monthKey) {
  const [yStr, mStr] = String(monthKey || getCurrentMonthKey()).split('-');
  const year = Number(yStr) || new Date().getFullYear();
  const monthIdx = (Number(mStr) || new Date().getMonth() + 1) - 1;
  const firstOfMonth = new Date(year, monthIdx, 1);
  const lastOfMonth = new Date(year, monthIdx + 1, 0);

  const startOffset = (firstOfMonth.getDay() + 6) % 7;
  const cursor = new Date(year, monthIdx, 1 - startOffset);
  const currentWk = getCurrentWeekKey();

  const fmtShort = (d) =>
    `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;

  const weeks = [];
  const seen = new Set();
  while (cursor <= lastOfMonth) {
    const mon = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate());
    const sun = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + 6);
    const thu = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + 3);
    const wk = getCurrentWeekKey(thu);
    if (!seen.has(wk)) {
      seen.add(wk);
      weeks.push({
        weekKey: wk,
        indexInMonth: weeks.length + 1,
        dateRange: `${fmtShort(mon)} – ${fmtShort(sun)}`,
        isCurrentWeek: wk === currentWk,
      });
    }
    cursor.setDate(cursor.getDate() + 7);
  }
  return weeks;
}

function buildWeekRankingList(db, weekKey) {
  const accounts = db.users
    .filter((u) => u.role !== 'admin')
    .map((u) => {
      const weekAnswersMap = u.weeklyQuiz?.[weekKey] || {};
      const validEntries = Object.entries(weekAnswersMap).slice(0, WEEKLY_QUIZ_SIZE);
      const answeredCount = validEntries.length;
      const correctCount = validEntries.filter(([, ans]) => ans.correct).length;
      const weeklyScore = correctCount * POINTS_PER_QUIZ_QUESTION;

      let tier = 'average';
      let tierLabel = 'Đạt yêu cầu (10-15 câu)';
      if (answeredCount < 10 || correctCount < 10) {
        tier = 'under10';
        tierLabel = answeredCount < 10 ? 'Dưới 10 câu (Chưa đủ)' : 'Dưới 10 câu đúng';
      } else if (correctCount >= 16) {
        tier = 'good';
        tierLabel = 'Trả lời tốt (≥16 câu)';
      }

      return {
        id: u.id,
        username: u.username,
        role: u.role,
        profile: u.profile,
        points: u.points,
        totalEarnedPoints: u.totalEarnedPoints,
        checkedInDays: u.checkedInDates?.length || 0,
        listenedStoriesCount: u.listenedStoryIds?.length || 0,
        journalCount: u.journalEntries?.length || 0,
        redemptionCount: u.redemptionHistory?.length || 0,
        redemptions: (u.redemptionHistory || []).map((r) => ({
          ...r,
          status: r.status || 'pending',
        })),
        answeredCount,
        correctCount,
        weeklyScore,
        durationMs: u.weeklyQuizSessions?.[weekKey]?.durationMs ?? null,
        tabSwitchCount: u.weeklyQuizSessions?.[weekKey]?.tabSwitchCount || 0,
        autoSubmittedByViolation: Boolean(
          u.weeklyQuizSessions?.[weekKey]?.autoSubmittedByViolation
        ),
        tier,
        tierLabel,
        createdAt: u.createdAt,
        lastActiveAt: u.lastActiveAt,
      };
    });

  return [...accounts].sort((a, b) => {
    if (b.weeklyScore !== a.weeklyScore) return b.weeklyScore - a.weeklyScore;
    if (b.correctCount !== a.correctCount) return b.correctCount - a.correctCount;
    if (a.durationMs != null && b.durationMs != null && a.durationMs !== b.durationMs) {
      return a.durationMs - b.durationMs;
    }
    return b.answeredCount - a.answeredCount;
  });
}

export async function localGetAdminDashboard(
  token,
  weekKey = getCurrentWeekKey(),
  monthKey = getCurrentMonthKey()
) {
  const { db } = await requireAdminUser(token);
  const weeklySet = getOrBuildWeeklySet(db, weekKey);
  const weeklyRanking = buildWeekRankingList(db, weekKey);

  const monthWeeksMeta = getIsoWeeksForMonth(monthKey);
  const weeksInMonth = monthWeeksMeta.map((meta) => {
    const ranking = buildWeekRankingList(db, meta.weekKey);
    const participantsCount = ranking.filter((r) => r.answeredCount > 0).length;
    return {
      ...meta,
      stats: {
        totalAccounts: ranking.length,
        participantsCount,
        goodCount: ranking.filter((r) => r.tier === 'good').length,
        averageCount: ranking.filter((r) => r.tier === 'average').length,
        under10Count: ranking.filter((r) => r.tier === 'under10').length,
        topScore: ranking.length > 0 ? ranking[0].weeklyScore : 0,
      },
      ranking,
    };
  });

  const monthPrefix = `${monthKey}-`;
  const monthlyRanking = db.users
    .filter((u) => u.role !== 'admin')
    .map((u) => {
      let monthQuizScore = 0;
      let monthQuizCorrect = 0;
      let monthQuizAnswered = 0;
      let weeksParticipated = 0;

      for (const wMeta of monthWeeksMeta) {
        const wMap = u.weeklyQuiz?.[wMeta.weekKey] || {};
        const entries = Object.entries(wMap).slice(0, WEEKLY_QUIZ_SIZE);
        if (entries.length > 0) weeksParticipated += 1;
        const correct = entries.filter(([, a]) => a.correct).length;
        monthQuizAnswered += entries.length;
        monthQuizCorrect += correct;
        monthQuizScore += correct * POINTS_PER_QUIZ_QUESTION;
      }

      const log = u.dailyLearningLog || {};
      const loginSet = new Set(u.loginDates || []);
      let monthDailyPoints = 0;
      let monthStudiedDays = 0;
      for (const [dKey, dVal] of Object.entries(log)) {
        if (dKey.startsWith(monthPrefix)) {
          const pts = dVal?.pointsEarned || 0;
          monthDailyPoints += pts;
          if (loginSet.has(dKey) && pts > 0) monthStudiedDays += 1;
        }
      }

      const monthTotalScore = Math.max(monthDailyPoints, monthQuizScore);
      const avgCorrect = weeksParticipated > 0 ? monthQuizCorrect / weeksParticipated : 0;

      let tier = 'average';
      let tierLabel = 'Khá / Đạt yêu cầu';
      if (weeksParticipated === 0 || avgCorrect < 10) {
        tier = 'under10';
        tierLabel = weeksParticipated === 0 ? 'Chưa thi trong tháng' : 'TB dưới 10 câu/tuần';
      } else if (avgCorrect >= 16) {
        tier = 'good';
        tierLabel = 'Xuất sắc tháng (TB ≥16 câu)';
      }

      return {
        id: u.id,
        username: u.username,
        profile: u.profile,
        monthTotalScore,
        monthQuizScore,
        monthQuizCorrect,
        monthQuizAnswered,
        weeksParticipated,
        totalWeeksInMonth: monthWeeksMeta.length,
        monthStudiedDays,
        totalEarnedPoints: u.totalEarnedPoints,
        redemptions: (u.redemptionHistory || []).map((r) => ({
          ...r,
          status: r.status || 'pending',
        })),
        tier,
        tierLabel,
        lastActiveAt: u.lastActiveAt,
      };
    })
    .sort((a, b) => {
      if (b.monthTotalScore !== a.monthTotalScore) return b.monthTotalScore - a.monthTotalScore;
      if (b.monthQuizScore !== a.monthQuizScore) return b.monthQuizScore - a.monthQuizScore;
      return b.monthStudiedDays - a.monthStudiedDays;
    });

  const allRedemptions = [];
  const pendingByRewardMap = new Map();

  for (const u of db.users || []) {
    for (const r of u.redemptionHistory || []) {
      const status = r.status || 'pending';
      allRedemptions.push({
        id: r.id,
        userId: u.id,
        username: u.username,
        userRole: u.role,
        profile: u.profile,
        rewardId: r.rewardId,
        rewardName: r.rewardName,
        cost: r.cost,
        code: r.code,
        redeemedAt: r.redeemedAt,
        status,
        deliveredAt: r.deliveredAt || null,
      });
      if (status !== 'delivered') {
        pendingByRewardMap.set(r.rewardName, (pendingByRewardMap.get(r.rewardName) || 0) + 1);
      }
    }
  }

  allRedemptions.sort((a, b) => {
    if (a.status !== b.status) return a.status === 'pending' ? -1 : 1;
    return new Date(b.redeemedAt).getTime() - new Date(a.redeemedAt).getTime();
  });

  const pendingGiftSummary = Array.from(pendingByRewardMap.entries())
    .map(([rewardName, count]) => ({ rewardName, count }))
    .sort((a, b) => b.count - a.count);

  const unitActivities = await hydrateUnitActivities(db.unitActivities || []);

  const summary = {
    totalAccounts: weeklyRanking.length,
    soldierAccounts: weeklyRanking.filter((a) => a.role !== 'admin').length,
    goodCount: weeklyRanking.filter((a) => a.tier === 'good').length,
    averageCount: weeklyRanking.filter((a) => a.tier === 'average').length,
    under10Count: weeklyRanking.filter((a) => a.tier === 'under10').length,
    pendingRedemptionsCount: allRedemptions.filter((r) => r.status !== 'delivered').length,
    deliveredRedemptionsCount: allRedemptions.filter((r) => r.status === 'delivered').length,
    totalStories: db.stories.length,
    totalQuotes: (db.quotes || []).length,
    scheduledQuotesCount: (db.quotes || []).filter(
      (q) => q.scheduleType === 'date' || q.scheduleType === 'week'
    ).length,
    totalUnitActivities: unitActivities.length,
    docxStoriesCount: db.stories.filter(
      (s) => s.sourceType === 'google-docs' || s.sourceType === 'docx-file'
    ).length,
    totalQuestionsInBank: db.questionBank.length,
    weeklySetBreakdown: {
      total: weeklySet.questions.length,
      fromDocxStories: weeklySet.questions.filter((q) => q.source === 'story-docx').length,
      fromAdminBank: weeklySet.questions.filter((q) => q.source === 'admin-bank').length,
      fromRandomBank: weeklySet.questions.filter(
        (q) => q.source !== 'story-docx' && q.source !== 'admin-bank'
      ).length,
    },
  };

  return {
    weekKey,
    monthKey,
    settings: { ...db.settings },
    summary,
    weeklyRanking,
    weeksInMonth,
    monthlyRanking,
    stories: [...db.stories],
    quotes: [...(db.quotes || [])],
    unitActivities,
    questionBank: [...db.questionBank],
    weeklyQuestionIds: weeklySet.questionIds,
    allRedemptions,
    pendingGiftSummary,
    aiSources: [...(db.aiSources || [])],
    flashcards: [...(db.flashcards || [])],
  };
}

export async function localUpdateAdminSettings(token, partialSettings) {
  const { db } = await requireAdminUser(token);
  db.settings = { ...db.settings, ...partialSettings };
  persistDb();
  return { settings: { ...db.settings } };
}

export async function localUpdateRedemptionStatus(token, userId, redemptionId, status) {
  const { db } = await requireAdminUser(token);
  const user = db.users.find((u) => u.id === userId);
  if (!user) throw makeHttpError('Không tìm thấy tài khoản người đổi quà.', 404);
  const item = (user.redemptionHistory || []).find((r) => r.id === redemptionId);
  if (!item) throw makeHttpError('Không tìm thấy yêu cầu đổi quà.', 404);
  const nextStatus = status === 'delivered' ? 'delivered' : 'pending';
  item.status = nextStatus;
  item.deliveredAt = nextStatus === 'delivered' ? new Date().toISOString() : null;
  persistDb();
  return { redemption: item };
}

// ==================== CLIENT-SIDE DOCX & STORY IMPORT ====================

function base64ToUint8Array(base64) {
  const clean = String(base64 || '').includes(',') ? String(base64).split(',')[1] : String(base64 || '');
  const bin = atob(clean);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

// Pure browser ZIP reader for word/document.xml inside .docx (zero Node polyfills!)
async function extractTextFromDocxBase64Browser(base64) {
  const bytes = base64ToUint8Array(base64);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let offset = 0;

  while (offset + 30 <= bytes.length) {
    const sig = view.getUint32(offset, true);
    if (sig !== 0x04034b50) break; // Local file header signature
    const method = view.getUint16(offset + 8, true);
    const compSize = view.getUint32(offset + 18, true);
    const nameLen = view.getUint16(offset + 26, true);
    const extraLen = view.getUint16(offset + 28, true);
    const nameBytes = bytes.slice(offset + 30, offset + 30 + nameLen);
    const entryName = new TextDecoder('utf-8').decode(nameBytes);
    const dataStart = offset + 30 + nameLen + extraLen;
    const compData = bytes.slice(dataStart, dataStart + compSize);

    if (entryName === 'word/document.xml') {
      let xmlBytes = compData;
      if (method === 8 && typeof DecompressionStream !== 'undefined') {
        const ds = new DecompressionStream('deflate-raw');
        const writer = ds.writable.getWriter();
        writer.write(compData);
        writer.close();
        const buf = await new Response(ds.readable).arrayBuffer();
        xmlBytes = new Uint8Array(buf);
      }
      const xml = new TextDecoder('utf-8').decode(xmlBytes);
      const doc = new DOMParser().parseFromString(xml, 'application/xml');
      const paras = Array.from(doc.getElementsByTagName('w:p'));
      const lines = paras
        .map((p) =>
          Array.from(p.getElementsByTagName('w:t'))
            .map((t) => t.textContent || '')
            .join('')
            .trim()
        )
        .filter(Boolean);
      return lines.join('\n\n');
    }

    offset = dataStart + compSize;
  }

  throw makeHttpError(
    'Không đọc được nội dung tệp .docx này trên trình duyệt. Vui lòng thử lưu dưới dạng .txt hoặc dán trực tiếp nội dung.',
    400
  );
}

function parseRawTextToStory(rawText, fallbackTitle = 'Câu chuyện mới về Bác Hồ', meta = {}) {
  const lines = String(rawText || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const title = lines[0] && lines[0].length <= 120 ? lines[0] : fallbackTitle;
  const bodyLines = lines[0] === title ? lines.slice(1) : lines;
  const content = bodyLines.join('\n\n') || rawText.trim();
  const wordCount = content.split(/\s+/).filter(Boolean).length;
  const mins = Math.max(1, Math.round(wordCount / 140));
  const summary = content.slice(0, 180).trim() + (content.length > 180 ? '...' : '');
  const lesson =
    bodyLines[bodyLines.length - 1]?.slice(0, 220) ||
    'Noi gương Bác Hồ về tinh thần kỷ luật, giản dị, thương yêu đồng đội và tận tụy vì nhân dân.';

  return {
    title,
    category: meta.category || 'Chuyện từ tài liệu đơn vị',
    duration: `${mins} phút nghe`,
    summary,
    lesson,
    content,
    sourceType: meta.sourceType || 'docx-file',
    sourceUrl: meta.sourceUrl || '',
    sourceFileName: meta.sourceFileName || '',
  };
}

function generateDraftQuestionsFromStoryLocal(story) {
  return [
    {
      q: `Bài học cốt lõi rút ra từ câu chuyện "${story.title}" là gì?`,
      options: [
        story.lesson.slice(0, 120),
        'Chỉ cần làm tốt việc cá nhân, không cần phối hợp với đồng đội.',
        'Đề cao hình thức, phô trương thành tích trong công tác.',
        'Chờ cấp trên nhắc nhở mới thực hiện nhiệm vụ được giao.',
      ],
      correct: 0,
      explain: `Theo câu chuyện "${story.title}": ${story.lesson}`,
    },
    {
      q: `Nội dung câu chuyện "${story.title}" thuộc chuyên đề học tập nào của đơn vị?`,
      options: [
        story.category || 'Học tập và làm theo tư tưởng, đạo đức, phong cách Hồ Chí Minh',
        'Quy định thể thao giải trí ngoài giờ',
        'Hướng dẫn kỹ thuật trồng cây công nghiệp',
        'Lịch sử các môn võ thuật cổ truyền',
      ],
      correct: 0,
      explain: `Câu chuyện "${story.title}" thuộc chuyên đề "${story.category}".`,
    },
  ];
}

export async function localImportGoogleDoc(token, url) {
  await requireAdminUser(token);
  const match = String(url || '').match(/\/document\/d\/([a-zA-Z0-9-_]+)/);
  if (!match) {
    throw makeHttpError('Liên kết Google Docs không hợp lệ (cần chứa /document/d/...).', 400);
  }
  const exportUrl = `https://docs.google.com/document/d/${match[1]}/export?format=txt`;
  try {
    const res = await fetch(exportUrl);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();
    const story = parseRawTextToStory(text, 'Câu chuyện từ Google Docs', {
      sourceType: 'google-docs',
      sourceUrl: url,
      category: 'Chuyện từ Google Docs',
    });
    return { story, draftQuestions: generateDraftQuestionsFromStoryLocal(story) };
  } catch {
    throw makeHttpError(
      'Google Docs chặn tải trực tiếp từ trình duyệt (CORS) hoặc đang ngoại tuyến. Anh vui lòng tải tệp .docx từ Google Docs (Tệp → Tải xuống → .docx) rồi chọn "Cách 2: Tải lên tệp .docx" hoặc dán trực tiếp nội dung bên dưới!',
      400
    );
  }
}

export async function localImportDocxFile(token, base64, fileName = 'cau-chuyen.docx') {
  await requireAdminUser(token);
  const fallbackTitle = String(fileName).replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim();
  const text = await extractTextFromDocxBase64Browser(base64);
  const story = parseRawTextToStory(text, fallbackTitle || 'Câu chuyện từ file .docx', {
    sourceType: 'docx-file',
    sourceFileName: fileName,
    category: 'Chuyện từ tệp DOCX',
  });
  return { story, draftQuestions: generateDraftQuestionsFromStoryLocal(story) };
}

export async function localSaveStoryWithQuestions(token, storyData, questions = []) {
  const { db, user } = await requireAdminUser(token);
  const title = String(storyData?.title || '').trim();
  const content = String(storyData?.content || '').trim();
  if (!title || !content) {
    throw makeHttpError('Câu chuyện cần có tiêu đề và nội dung đầy đủ.', 400);
  }

  const savedStory = {
    id: `story-${Date.now().toString(36)}`,
    title,
    category: String(storyData.category || 'Chuyện từ tài liệu đơn vị').trim(),
    duration: String(storyData.duration || '2 phút nghe').trim(),
    summary: String(storyData.summary || content.slice(0, 160)).trim(),
    lesson: String(storyData.lesson || '').trim(),
    content,
    sourceType: storyData.sourceType || 'manual',
    sourceUrl: storyData.sourceUrl || '',
    sourceFileName: storyData.sourceFileName || '',
    addedBy: user?.profile?.name || 'Quản lý điều hành',
    createdAt: new Date().toISOString(),
  };

  db.stories.unshift(savedStory);

  const addedQuestions = [];
  const weekKey = getCurrentWeekKey();
  for (const q of Array.isArray(questions) ? questions : []) {
    if (q && q.q && Array.isArray(q.options) && q.options.length === 4) {
      const savedQ = addQuestionInternal(
        db,
        {
          ...q,
          source: 'story-docx',
          topic: 'story-docx',
          storyId: savedStory.id,
          storyTitle: savedStory.title,
          pinToCurrentWeek: true,
        },
        weekKey
      );
      addedQuestions.push(savedQ);
    }
  }

  persistDb();
  return { story: savedStory, addedQuestions };
}

export async function localDeleteStory(token, storyId) {
  const { db } = await requireAdminUser(token);
  const before = db.stories.length;
  db.stories = db.stories.filter((s) => s.id !== storyId);
  if (db.stories.length === before) throw makeHttpError('Không tìm thấy câu chuyện cần xóa.', 404);
  persistDb();
  return { ok: true };
}

// ==================== QUESTIONS & WEEKLY REBUILD ====================

function addQuestionInternal(db, qData, weekKey = getCurrentWeekKey()) {
  const options = Array.isArray(qData.options)
    ? qData.options.map((o) => String(o || '').trim())
    : [];
  if (!qData.q || options.length !== 4 || options.some((o) => !o)) {
    throw makeHttpError('Câu hỏi cần có nội dung và đủ 4 phương án A, B, C, D.', 400);
  }

  const newQuestion = {
    id: `q-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    topic: qData.topic || (qData.source === 'story-docx' ? 'story-docx' : 'admin-bank'),
    source: qData.source || 'admin-bank',
    storyId: qData.storyId || null,
    storyTitle: qData.storyTitle || '',
    q: String(qData.q).trim(),
    options,
    correct: Math.max(0, Math.min(3, Number(qData.correct) || 0)),
    explain: String(qData.explain || 'Xem lại nội dung bài học trong Sổ Tay Chiến Sĩ.').trim(),
    pinnedForWeek: qData.pinToCurrentWeek ? weekKey : null,
    createdAt: new Date().toISOString(),
  };

  db.questionBank.unshift(newQuestion);
  if (qData.pinToCurrentWeek || newQuestion.source === 'story-docx') {
    getOrBuildWeeklySet(db, weekKey, true);
  } else {
    persistDb();
  }
  return newQuestion;
}

export async function localAddQuestion(token, qData) {
  const { db } = await requireAdminUser(token);
  const saved = addQuestionInternal(db, qData, getCurrentWeekKey());
  return { question: saved };
}

export async function localDeleteQuestion(token, questionId) {
  const { db } = await requireAdminUser(token);
  const weekKey = getCurrentWeekKey();
  db.questionBank = db.questionBank.filter((q) => q.id !== questionId);
  if (db.weeklySets[weekKey]?.questionIds?.includes(questionId)) {
    getOrBuildWeeklySet(db, weekKey, true);
  } else {
    persistDb();
  }
  return { ok: true };
}

export async function localRebuildWeeklyQuiz(token, weekKey = getCurrentWeekKey()) {
  const { db } = await requireAdminUser(token);
  const rebuilt = getOrBuildWeeklySet(db, weekKey, true);
  return { weeklySet: rebuilt };
}

// ==================== QUOTES MANAGEMENT ====================

function normalizeQuotePayload(raw = {}, adminUser = null, existing = null) {
  const text = String(raw.text ?? existing?.text ?? '').trim();
  const source = String(
    raw.source ?? existing?.source ?? 'Lời căn dặn của Chủ tịch Hồ Chí Minh'
  ).trim();
  const theme = String(raw.theme ?? existing?.theme ?? 'Lời Bác Dạy').trim() || 'Lời Bác Dạy';
  if (!text) throw makeHttpError('Vui lòng nhập nội dung Lời Bác dạy.', 400);

  let scheduleType = raw.scheduleType ?? existing?.scheduleType ?? 'general';
  if (!['general', 'date', 'week'].includes(scheduleType)) scheduleType = 'general';

  let targetDate = null;
  let targetWeek = null;
  if (scheduleType === 'date') {
    const d = String(raw.targetDate ?? existing?.targetDate ?? '').trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) {
      throw makeHttpError('Vui lòng chọn ngày hợp lệ (YYYY-MM-DD) cho lời dạy theo ngày.', 400);
    }
    targetDate = d;
  } else if (scheduleType === 'week') {
    const w = String(raw.targetWeek ?? existing?.targetWeek ?? '').trim();
    if (!/^\d{4}-W\d{2}$/.test(w)) {
      throw makeHttpError('Vui lòng chọn tuần hợp lệ (VD: 2026-W49) cho lời dạy theo tuần.', 400);
    }
    targetWeek = w;
  }

  const nowIso = new Date().toISOString();
  return {
    id:
      existing?.id ||
      `quote-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    theme,
    text,
    source: source || 'Lời căn dặn của Chủ tịch Hồ Chí Minh',
    scheduleType,
    targetDate,
    targetWeek,
    isCustom: existing ? existing.isCustom !== false : true,
    addedBy: existing?.addedBy || adminUser?.profile?.name || 'Quản lý điều hành',
    createdAt: existing?.createdAt || nowIso,
    updatedAt: nowIso,
  };
}

export async function localAddQuote(token, quoteData) {
  const { db, user } = await requireAdminUser(token);
  const nextQuote = normalizeQuotePayload(quoteData, user, null);
  db.quotes.unshift(nextQuote);
  persistDb();
  return { quote: nextQuote };
}

export async function localBatchSaveQuotes(token, items = []) {
  const { db, user } = await requireAdminUser(token);
  if (!Array.isArray(items) || items.length === 0) {
    throw makeHttpError('Không có nội dung lời dạy nào để lưu.', 400);
  }
  const saved = [];
  for (const item of items) {
    if (!item || !String(item.text || '').trim()) continue;
    const targetDate = item.scheduleType === 'date' ? String(item.targetDate || '').trim() : null;
    const existingForDate = item.id
      ? db.quotes.find((q) => q.id === item.id)
      : targetDate && item.replaceExisting !== false
      ? db.quotes.find((q) => q.scheduleType === 'date' && q.targetDate === targetDate)
      : null;

    if (existingForDate) {
      Object.assign(existingForDate, normalizeQuotePayload(item, user, existingForDate));
      saved.push(existingForDate);
    } else {
      const created = normalizeQuotePayload(item, user, null);
      db.quotes.unshift(created);
      saved.push(created);
    }
  }
  if (saved.length === 0) {
    throw makeHttpError('Vui lòng nhập ít nhất 1 lời dạy trước khi lưu lịch.', 400);
  }
  persistDb();
  return { quotes: saved };
}

export async function localUpdateQuote(token, quoteId, updates) {
  const { db, user } = await requireAdminUser(token);
  const target = db.quotes.find((q) => q.id === quoteId);
  if (!target) throw makeHttpError('Không tìm thấy lời dạy cần chỉnh sửa.', 404);
  Object.assign(target, normalizeQuotePayload(updates, user, target));
  persistDb();
  return { quote: target };
}

export async function localDeleteQuote(token, quoteId) {
  const { db } = await requireAdminUser(token);
  if (db.quotes.length <= 1) {
    throw makeHttpError('Cần giữ lại ít nhất 1 lời Bác dạy trong hệ thống.', 400);
  }
  const before = db.quotes.length;
  db.quotes = db.quotes.filter((q) => q.id !== quoteId);
  if (db.quotes.length === before) throw makeHttpError('Không tìm thấy lời dạy cần xóa.', 404);
  persistDb();
  return { ok: true };
}

// ==================== UNIT ACTIVITIES GALLERY (IndexedDB MEDIA) ====================

export async function localAddUnitActivity(token, data = {}) {
  const { db, user } = await requireAdminUser(token);
  const caption = String(data.caption || '').trim();
  if (!caption) {
    throw makeHttpError('Vui lòng nhập nội dung tuyên truyền / chú thích phía dưới ảnh.', 400);
  }

  let src = '';
  if (data.imageBase64) {
    const mediaId = `act-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    src = await saveMediaDataUrl(mediaId, String(data.imageBase64));
  } else if (data.imageUrl) {
    const cleanUrl = String(data.imageUrl).trim();
    if (!/^https?:\/\//i.test(cleanUrl) && !cleanUrl.startsWith('/')) {
      throw makeHttpError('Đường dẫn ảnh không hợp lệ.', 400);
    }
    src = cleanUrl;
  } else {
    throw makeHttpError('Vui lòng tải ảnh lên từ máy tính hoặc nhập liên kết ảnh.', 400);
  }

  const nowIso = new Date().toISOString();
  const newItem = {
    id: `act-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    src,
    caption,
    isCustom: true,
    addedBy: user?.profile?.name || 'Quản lý điều hành',
    createdAt: nowIso,
    updatedAt: nowIso,
  };
  db.unitActivities.unshift(newItem);
  persistDb();

  return {
    activity: {
      ...newItem,
      src: await resolveMediaSrc(newItem.src),
    },
  };
}

export async function localUpdateUnitActivity(token, activityId, updates = {}) {
  const { db, user } = await requireAdminUser(token);
  const idx = db.unitActivities.findIndex((item) => item.id === activityId);
  if (idx < 0) throw makeHttpError('Không tìm thấy hình ảnh hoạt động cần chỉnh sửa.', 404);
  const target = db.unitActivities[idx];

  if (updates.direction === 'up' && idx > 0) {
    [db.unitActivities[idx - 1], db.unitActivities[idx]] = [
      db.unitActivities[idx],
      db.unitActivities[idx - 1],
    ];
    persistDb();
    return { activity: target };
  }
  if (updates.direction === 'down' && idx < db.unitActivities.length - 1) {
    [db.unitActivities[idx + 1], db.unitActivities[idx]] = [
      db.unitActivities[idx],
      db.unitActivities[idx + 1],
    ];
    persistDb();
    return { activity: target };
  }

  if (updates.caption !== undefined) {
    const nextCaption = String(updates.caption || '').trim();
    if (!nextCaption) throw makeHttpError('Nội dung phía dưới ảnh không được để trống.', 400);
    target.caption = nextCaption;
  }

  if (updates.imageBase64) {
    const oldSrc = target.src;
    const mediaId = `act-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    target.src = await saveMediaDataUrl(mediaId, String(updates.imageBase64));
    target.isCustom = true;
    await deleteMediaDataUrl(oldSrc);
  } else if (updates.imageUrl) {
    const cleanUrl = String(updates.imageUrl).trim();
    if (!/^https?:\/\//i.test(cleanUrl) && !cleanUrl.startsWith('/')) {
      throw makeHttpError('Đường dẫn ảnh không hợp lệ.', 400);
    }
    const oldSrc = target.src;
    target.src = cleanUrl;
    if (oldSrc !== cleanUrl) await deleteMediaDataUrl(oldSrc);
  }

  target.updatedBy = user?.profile?.name || 'Quản lý điều hành';
  target.updatedAt = new Date().toISOString();
  persistDb();

  return {
    activity: {
      ...target,
      src: await resolveMediaSrc(target.src),
    },
  };
}

export async function localDeleteUnitActivity(token, activityId) {
  const { db } = await requireAdminUser(token);
  if (db.unitActivities.length <= 1) {
    throw makeHttpError('Cần giữ lại ít nhất 1 hình ảnh hoạt động trên băng truyền.', 400);
  }
  const target = db.unitActivities.find((item) => item.id === activityId);
  if (!target) throw makeHttpError('Không tìm thấy hình ảnh cần xóa.', 404);
  db.unitActivities = db.unitActivities.filter((item) => item.id !== activityId);
  await deleteMediaDataUrl(target.src);
  persistDb();
  return { ok: true };
}

// ==================== NOTEBOOKLM OFFLINE + ONLINE AI ENGINE ====================

const GENERIC_TOKENS = new Set([
  'bac', 'ho', 'chi', 'minh', 'chu', 'tich', 'viet', 'nam',
  'quan', 'doi', 'nguoi', 'cau', 'chuyen', 'bai', 'hoc', 'don', 'vi',
]);

const STOPWORDS = new Set([
  'la', 'cua', 'va', 'co', 'duoc', 'trong', 'cho', 've', 'cac', 'nhung', 'mot',
  'de', 'khi', 'tu', 'voi', 'nhu', 'nao', 'gi', 'hay', 'biet', 'toi', 'anh', 'em',
  'ban', 'dong', 'chi', 'nay', 'do', 'thi', 'ma', 'hoac', 'o', 'tai', 'vao', 'ra',
  'len', 'xuong', 'di', 'lai', 'den', 'da', 'dang', 'se', 'khong', 'chua', 'rat',
  'nhieu', 'it', 'hon', 'nhat', 'cung', 'van', 'nen', 'phai', 'can', 'muon', 'xin',
  'hoi', 'giup', 'tra', 'loi', 'noi', 'rang', 'theo', 'vi', 'boi', 'bao', 'nhieu',
  'sao', 'the', 'vay', 'nhe', 'oi', 'nha',
]);

function stripTones(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenizeNoAccent(text) {
  return stripTones(text)
    .split(' ')
    .filter((w) => w.length >= 2 && !STOPWORDS.has(w));
}

function getBigrams(tokens) {
  const out = [];
  for (let i = 0; i < tokens.length - 1; i++) out.push(`${tokens[i]} ${tokens[i + 1]}`);
  return out;
}

function expandSynonyms(question) {
  const norm = stripTones(question);
  const extras = [];
  if (norm.includes('sinh nam') || norm.includes('ngay sinh') || norm.includes('nam sinh')) {
    extras.push('19 05 1890', '1890', 'ngay sinh', 'lang sen', 'kim lien', 'nghe an');
  }
  if (norm.includes('mat nam') || norm.includes('qua doi') || norm.includes('tu tran')) {
    extras.push('02 09 1969', '1969', 'di chuc');
  }
  if (norm.includes('que huong') || norm.includes('que quan')) {
    extras.push('lang sen', 'kim lien', 'nam dan', 'nghe an', 'hoang tru');
  }
  if (norm.includes('ra di') || norm.includes('cuu nuoc') || norm.includes('nha rong')) {
    extras.push('05 06 1911', '1911', 'nha rong', 'latouche treville', 'van ba');
  }
  if (norm.includes('tuyen ngon') || norm.includes('doc lap') || norm.includes('ba dinh')) {
    extras.push('02 09 1945', '1945', 'ba dinh');
  }
  if (norm.includes('thanh lap quan doi') || norm.includes('22 12')) {
    extras.push('22 12 1944', '1944', 'vo nguyen giap');
  }
  if (norm.includes('thanh lap dang') || norm.includes('dang cong san')) {
    extras.push('03 02 1930', '1930', 'huong cang');
  }
  if (norm.includes('can kiem') || norm.includes('liem chinh')) {
    extras.push('can kiem liem chinh', 'chi cong vo tu');
  }
  return extras.join(' ');
}

function generateFlashcardsFromText({ sourceId, sourceTitle, category, content, maxCards = 4 }) {
  const paragraphs = String(content || '')
    .split(/\n+/)
    .map((p) => p.trim())
    .filter((p) => p.length > 35);

  const cards = [];
  for (const p of paragraphs) {
    if (cards.length >= maxCards) break;
    const colonIdx = p.indexOf(':');
    if (colonIdx > 5 && colonIdx < 80) {
      const heading = p.slice(0, colonIdx).trim();
      const body = p.slice(colonIdx + 1).trim();
      if (body.length > 20) {
        cards.push({
          front: `Nội dung trọng tâm về "${heading}" là gì?`,
          back: body.slice(0, 320),
          sourceId,
          sourceTitle,
          category,
        });
        continue;
      }
    }
    const firstSentence = p.split(/[.!?]/)[0]?.trim();
    if (firstSentence && firstSentence.length > 25) {
      cards.push({
        front: `Điểm chính cần ghi nhớ trong "${sourceTitle}" (${cards.length + 1})?`,
        back: p.slice(0, 320),
        sourceId,
        sourceTitle,
        category,
      });
    }
  }
  return cards;
}

function buildLocalNotebookOverview(db, isAdmin) {
  const flashcards = (db.flashcards || []).map((c) =>
    isAdmin
      ? c
      : {
          id: c.id,
          front: c.front,
          back: c.back,
          category: c.category,
          sourceTitle: 'Nội dung học tập Sổ Tay',
        }
  );

  if (!isAdmin) {
    return { sources: [], customSources: [], flashcards };
  }

  const disabledSet = new Set(db.disabledNotebookSourceIds || []);
  const customSources = (db.aiSources || []).map((s) => ({
    id: s.id,
    title: s.title,
    category: s.category || 'Tài liệu nguồn',
    sourceType: s.sourceType || 'manual',
    enabled: s.enabled !== false && !disabledSet.has(s.id),
    wordCount: String(s.content || '').split(/\s+/).filter(Boolean).length,
    preview: String(s.content || '').slice(0, 180),
    content: s.content,
    sourceUrl: s.sourceUrl || '',
    sourceFileName: s.sourceFileName || '',
    originalQuestion: s.originalQuestion || '',
    askedBy: s.askedBy || null,
    addedBy: s.addedBy || 'Quản lý điều hành',
    createdAt: s.createdAt,
    editable: true,
    deletable: s.sourceType !== 'builtin',
  }));

  const storySources = (db.stories || []).map((st) => {
    const sid = `story:${st.id}`;
    return {
      id: sid,
      title: `Chuyện: ${st.title}`,
      category: st.category,
      sourceType:
        st.sourceType === 'google-docs' || st.sourceType === 'docx-file'
          ? 'story-docx'
          : 'story',
      enabled: !disabledSet.has(sid),
      wordCount: String(st.content || '').split(/\s+/).filter(Boolean).length,
      preview: st.summary,
      editable: false,
      deletable: false,
    };
  });

  const systemSources = [
    {
      id: 'builtin:quotes',
      title: `Kho Lời Bác Dạy (${(db.quotes || []).length} lời dạy)`,
      category: 'Lời dạy hằng ngày',
      sourceType: 'system',
      enabled: !disabledSet.has('builtin:quotes'),
      wordCount: (db.quotes || []).length * 40,
      preview: 'Toàn bộ lời dạy của Chủ tịch Hồ Chí Minh đang áp dụng tại đơn vị.',
      editable: false,
      deletable: false,
    },
    {
      id: 'builtin:quiz-bank',
      title: `Ngân Hàng Kiến Thức & Câu Hỏi (${(db.questionBank || []).length} câu)`,
      category: 'Hỏi - Đáp chuẩn',
      sourceType: 'system',
      enabled: !disabledSet.has('builtin:quiz-bank'),
      wordCount: (db.questionBank || []).length * 35,
      preview: 'Toàn bộ dữ kiện lịch sử, giải thích đáp án và kiến thức quân đội.',
      editable: false,
      deletable: false,
    },
  ];

  return {
    sources: [...customSources, ...storySources, ...systemSources],
    customSources,
    flashcards,
  };
}

export async function localGetNotebookOverview(token) {
  const { db, user } = await requireAuthUser(token);
  if (isUserInActiveExam(user)) {
    throw makeHttpError('Đang trong thời gian làm bài thi — tạm khóa Trợ Lý AI!', 403);
  }
  return buildLocalNotebookOverview(db, user.role === 'admin');
}

async function searchVietnameseWikipediaBrowser(question) {
  const query = String(question || '')
    .replace(/[?!.,;:"'()]/g, ' ')
    .replace(/\b(là gì|ở đâu|khi nào|năm nào|là ai|như thế nào|hãy cho biết|cho tôi biết|kể về|nói về|giải thích)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!query) return null;

  const searchUrl = `https://vi.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
    query
  )}&srlimit=5&utf8=1&format=json&origin=*`;
  const sRes = await fetch(searchUrl);
  if (!sRes.ok) return null;
  const sData = await sRes.json();
  const hits = sData?.query?.search || [];
  if (hits.length === 0) return null;

  const normQ = stripTones(query);
  const bestHit =
    [...hits].sort((a, b) => {
      const aNorm = stripTones(a.title);
      const bNorm = stripTones(b.title);
      const aInc = normQ.includes(aNorm) ? aNorm.length + 100 : 0;
      const bInc = normQ.includes(bNorm) ? bNorm.length + 100 : 0;
      return bInc - aInc;
    })[0] || hits[0];

  const extractUrl = `https://vi.wikipedia.org/w/api.php?action=query&prop=extracts|info&inprop=url&exintro=1&explaintext=1&titles=${encodeURIComponent(
    bestHit.title
  )}&format=json&origin=*`;
  const eRes = await fetch(extractUrl);
  if (!eRes.ok) return null;
  const eData = await eRes.json();
  const pages = Object.values(eData?.query?.pages || {});
  const page = pages[0];
  const extract = String(page?.extract || '').trim();
  if (!extract) return null;

  return {
    title: page.title || bestHit.title,
    content: extract.slice(0, 1800),
    sourceUrl: page.fullurl || `https://vi.wikipedia.org/wiki/${encodeURIComponent(bestHit.title)}`,
    engine: 'wikipedia-vi',
  };
}

async function callGeminiDirectBrowser(apiKey, systemPrompt, userPrompt) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(
    apiKey
  )}`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
      generationConfig: { temperature: 0.35, maxOutputTokens: 900 },
    }),
  });
  if (!res.ok) return null;
  const data = await res.json();
  return data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || null;
}

export async function localAskNotebookAi(
  token,
  { question, enabledSourceIds, apiKey, clientOffline = false }
) {
  const { db, user } = await requireAuthUser(token);
  if (isUserInActiveExam(user)) {
    throw makeHttpError('Không thể sử dụng Trợ Lý AI trong khi đang làm bài thi Đố Vui Tuần!', 403);
  }

  const cleanQ = String(question || '').trim();
  if (!cleanQ) throw makeHttpError('Vui lòng nhập câu hỏi.', 400);

  const isAdmin = user.role === 'admin';
  const overview = buildLocalNotebookOverview(db, true);
  const adminEnabledIds = overview.sources.filter((s) => s.enabled).map((s) => s.id);
  const effectiveIds = new Set(
    isAdmin && Array.isArray(enabledSourceIds) && enabledSourceIds.length > 0
      ? enabledSourceIds
      : adminEnabledIds
  );

  // Build local chunks
  const chunks = [];
  for (const src of db.aiSources || []) {
    if (!effectiveIds.has(src.id)) continue;
    for (const para of String(src.content || '').split(/\n+/).map((x) => x.trim()).filter(Boolean)) {
      chunks.push({ sourceId: src.id, sourceTitle: src.title, text: para });
    }
  }
  for (const st of db.stories || []) {
    const sid = `story:${st.id}`;
    if (!effectiveIds.has(sid)) continue;
    chunks.push({
      sourceId: sid,
      sourceTitle: `Chuyện: ${st.title}`,
      text: `${st.title}. ${st.summary} ${st.content} Bài học: ${st.lesson}`,
    });
  }
  if (effectiveIds.has('builtin:quotes')) {
    for (const q of db.quotes || []) {
      chunks.push({
        sourceId: 'builtin:quotes',
        sourceTitle: 'Kho Lời Bác Dạy',
        text: `Chủ đề ${q.theme}: "${q.text}" — ${q.source}`,
      });
    }
  }
  if (effectiveIds.has('builtin:quiz-bank')) {
    for (const q of db.questionBank || []) {
      chunks.push({
        sourceId: 'builtin:quiz-bank',
        sourceTitle: 'Ngân Hàng Kiến Thức',
        text: `${q.q} Đáp án đúng: ${q.options?.[q.correct] || ''}. ${q.explain || ''}`,
      });
    }
  }

  const expanded = `${cleanQ} ${expandSynonyms(cleanQ)}`;
  const qTokens = tokenizeNoAccent(expanded);
  const specificTokens = qTokens.filter((t) => !GENERIC_TOKENS.has(t));
  const qBigrams = getBigrams(qTokens);

  const scored = chunks
    .map((chunk) => {
      const hay = stripTones(`${chunk.sourceTitle} ${chunk.text}`);
      let score = 0;
      let specificHits = 0;
      for (const tok of qTokens) {
        if (hay.includes(tok)) {
          const isSpec = !GENERIC_TOKENS.has(tok);
          score += isSpec ? 3.2 : 0.8;
          if (isSpec) specificHits += 1;
        }
      }
      for (const bg of qBigrams) {
        if (hay.includes(bg)) score += 4.5;
      }
      return { ...chunk, score, specificHits };
    })
    .filter((c) => c.score >= 4.5 && (specificTokens.length === 0 || c.specificHits >= 1))
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);

  const isOffline =
    Boolean(clientOffline) || (typeof navigator !== 'undefined' && navigator.onLine === false);

  if (scored.length > 0) {
    const contextText = scored.map((c, idx) => `[Nguồn ${idx + 1}] (${c.sourceTitle}): ${c.text}`).join('\n\n');
    let answerText = '';
    let sourceTag = 'notebook-local';

    if (apiKey && !isOffline) {
      try {
        const gem = await callGeminiDirectBrowser(
          apiKey,
          'Bạn là Trợ Lý AI Sổ Tay Chiến Sĩ Học Tập Bác Hồ. Trả lời chuẩn mực, ngắn gọn, trang trọng bằng tiếng Việt dựa trên tài liệu nguồn được cung cấp.',
          `Tài liệu nguồn:\n${contextText}\n\nCâu hỏi của chiến sĩ: ${cleanQ}`
        );
        if (gem) {
          answerText = gem;
          sourceTag = 'notebook-gemini';
        }
      } catch {
        // Fallback to local grounded synthesis
      }
    }

    if (!answerText) {
      answerText = scored
        .slice(0, 2)
        .map((c, i) => `${c.text}${isAdmin ? ` [Nguồn ${i + 1}]` : ''}`)
        .join('\n\n');
    }

    return {
      source: sourceTag,
      title: isAdmin
        ? `Trả lời từ Kho nguồn (${scored.length} đoạn trích)`
        : 'Trợ Lý AI — Sổ Tay Chiến Sĩ Học Tập Bác Hồ',
      text: isAdmin ? answerText : answerText.replace(/\s*\[Nguồn\s+\d+\]/g, ''),
      citations: isAdmin
        ? scored.map((c, idx) => ({
            index: idx + 1,
            sourceId: c.sourceId,
            sourceTitle: c.sourceTitle,
            excerpt: c.text.slice(0, 180),
          }))
        : [],
    };
  }

  // Not found in local sources -> requires Internet!
  if (isOffline) {
    return {
      source: 'offline-required',
      requiresInternet: true,
      title: 'Vui lòng kết nối Internet',
      text: 'Vui lòng kết nối Internet',
      citations: [],
    };
  }

  // Online lookup: Gemini (if key set) or Vietnamese Wikipedia CORS API
  let webResult = null;
  if (apiKey) {
    try {
      const gem = await callGeminiDirectBrowser(
        apiKey,
        'Bạn là Trợ Lý AI Sổ Tay Chiến Sĩ Học Tập Bác Hồ. Trả lời chính xác, trang trọng, ngắn gọn bằng tiếng Việt.',
        cleanQ
      );
      if (gem) {
        webResult = {
          title: cleanQ.slice(0, 80),
          content: gem,
          sourceUrl: 'Gemini AI',
          engine: 'gemini-online',
        };
      }
    } catch {
      // Fallback to Wikipedia
    }
  }

  if (!webResult) {
    try {
      webResult = await searchVietnameseWikipediaBrowser(cleanQ);
    } catch {
      webResult = null;
    }
  }

  if (!webResult) {
    return {
      source: 'offline-required',
      requiresInternet: true,
      title: 'Vui lòng kết nối Internet',
      text: 'Không tìm thấy nội dung phù hợp trong kho nguồn cục bộ và không thể tra cứu trực tuyến lúc này. Vui lòng kiểm tra kết nối Internet hoặc đặt câu hỏi rõ hơn.',
      citations: [],
    };
  }

  // Auto-save to local AI sources so future offline queries find it immediately!
  const nowIso = new Date().toISOString();
  const askedBySummary = `${user.profile?.rank || ''} ${user.profile?.name || ''} (@${user.username})`.trim();
  const newSource = {
    id: `src-web-${Date.now().toString(36)}`,
    title: `[Internet] ${webResult.title}`,
    category: 'Tự động từ Internet',
    content: `Câu hỏi liên quan: ${cleanQ}\n\n${webResult.content}`,
    sourceType: 'internet-auto',
    sourceUrl: webResult.sourceUrl || '',
    sourceFileName: '',
    originalQuestion: cleanQ,
    askedBy: {
      username: user.username,
      name: user.profile?.name || user.username,
      rank: user.profile?.rank || '',
      unit: user.profile?.unit || '',
    },
    enabled: true,
    addedBy: `Tự động lưu từ câu hỏi của ${askedBySummary}`,
    createdAt: nowIso,
  };
  db.aiSources.unshift(newSource);
  persistDb();

  return {
    source: 'internet-auto',
    savedToLocalSource: true,
    title: isAdmin
      ? `Đã tra cứu Internet & lưu vào Kho nguồn: ${webResult.title}`
      : 'Trợ Lý AI — Sổ Tay Chiến Sĩ Học Tập Bác Hồ',
    text: webResult.content,
    citations: isAdmin
      ? [
          {
            index: 1,
            sourceId: newSource.id,
            sourceTitle: newSource.title,
            excerpt: webResult.content.slice(0, 180),
          },
        ]
      : [],
  };
}

// ==================== ADMIN NOTEBOOK SOURCES & FLASHCARDS CRUD ====================

export async function localImportNotebookGoogleDoc(token, url) {
  const { story } = await localImportGoogleDoc(token, url);
  return {
    source: {
      title: story.title,
      category: 'Tài liệu Google Docs',
      content: story.content,
      sourceType: 'google-docs',
      sourceUrl: story.sourceUrl,
    },
  };
}

export async function localImportNotebookFile(token, base64, fileName = 'tai-lieu.txt') {
  await requireAdminUser(token);
  const lower = String(fileName).toLowerCase();
  if (lower.endsWith('.docx')) {
    const text = await extractTextFromDocxBase64Browser(base64);
    const title = fileName.replace(/\.docx$/i, '').replace(/[-_]+/g, ' ').trim();
    return {
      source: {
        title: title || 'Tài liệu .docx',
        category: 'Tài liệu .docx',
        content: text,
        sourceType: 'docx-file',
        sourceFileName: fileName,
      },
    };
  }
  const bytes = base64ToUint8Array(base64);
  const text = new TextDecoder('utf-8').decode(bytes).trim();
  const title = fileName.replace(/\.(txt|md)$/i, '').replace(/[-_]+/g, ' ').trim();
  return {
    source: {
      title: title || 'Tài liệu văn bản',
      category: 'Tài liệu văn bản',
      content: text,
      sourceType: 'text-file',
      sourceFileName: fileName,
    },
  };
}

export async function localSaveNotebookSource(token, sourceData, autoGenerateFlashcards = true) {
  const { db, user } = await requireAdminUser(token);
  const title = String(sourceData?.title || '').trim();
  const content = String(sourceData?.content || '').trim();
  if (!title || !content) {
    throw makeHttpError('Tài liệu nguồn cần có tiêu đề và nội dung văn bản.', 400);
  }
  const newSource = {
    id: `src-${Date.now().toString(36)}`,
    title,
    category: String(sourceData.category || 'Tài liệu đơn vị').trim(),
    content,
    sourceType: sourceData.sourceType || 'manual',
    sourceUrl: sourceData.sourceUrl || '',
    sourceFileName: sourceData.sourceFileName || '',
    enabled: true,
    addedBy: user?.profile?.name || 'Quản lý điều hành',
    createdAt: new Date().toISOString(),
  };
  db.aiSources.unshift(newSource);

  const createdCards = [];
  if (autoGenerateFlashcards) {
    const generated = generateFlashcardsFromText({
      sourceId: newSource.id,
      sourceTitle: newSource.title,
      category: newSource.category,
      content: newSource.content,
      maxCards: 4,
    });
    for (const c of generated) {
      const savedCard = {
        id: `fc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
        ...c,
        createdAt: new Date().toISOString(),
      };
      db.flashcards.unshift(savedCard);
      createdCards.push(savedCard);
    }
  }
  persistDb();
  return { source: newSource, createdCards };
}

export async function localUpdateNotebookSource(token, sourceId, updates = {}) {
  const { db } = await requireAdminUser(token);
  const target = db.aiSources.find((s) => s.id === sourceId);
  if (!target) throw makeHttpError('Không tìm thấy tài liệu nguồn cần sửa.', 404);
  const nextTitle = updates.title !== undefined ? String(updates.title).trim() : target.title;
  const nextContent = updates.content !== undefined ? String(updates.content).trim() : target.content;
  const nextCategory =
    updates.category !== undefined ? String(updates.category).trim() : target.category;
  if (!nextTitle || !nextContent) {
    throw makeHttpError('Tiêu đề và nội dung tài liệu nguồn không được để trống.', 400);
  }
  target.title = nextTitle;
  target.category = nextCategory || 'Tài liệu đơn vị';
  target.content = nextContent;
  if (typeof updates.enabled === 'boolean') target.enabled = updates.enabled;
  target.updatedAt = new Date().toISOString();

  for (const card of db.flashcards) {
    if (card.sourceId === sourceId) card.sourceTitle = target.title;
  }
  persistDb();
  return { source: target };
}

export async function localToggleNotebookSource(token, sourceId, enabled) {
  const { db } = await requireAdminUser(token);
  const isEnabled = Boolean(enabled);
  const set = new Set(db.disabledNotebookSourceIds || []);
  if (isEnabled) set.delete(sourceId);
  else set.add(sourceId);
  db.disabledNotebookSourceIds = Array.from(set);
  const custom = db.aiSources.find((s) => s.id === sourceId);
  if (custom) custom.enabled = isEnabled;
  persistDb();
  return { source: { id: sourceId, enabled: isEnabled } };
}

export async function localDeleteNotebookSource(token, sourceId) {
  const { db } = await requireAdminUser(token);
  const before = db.aiSources.length;
  db.aiSources = db.aiSources.filter((s) => s.id !== sourceId);
  if (db.aiSources.length === before) throw makeHttpError('Không tìm thấy tài liệu nguồn để xóa.', 404);
  db.disabledNotebookSourceIds = (db.disabledNotebookSourceIds || []).filter((id) => id !== sourceId);
  persistDb();
  return { ok: true };
}

export async function localAddFlashcard(token, cardData) {
  const { db } = await requireAdminUser(token);
  const front = String(cardData?.front || '').trim();
  const back = String(cardData?.back || '').trim();
  if (!front || !back) {
    throw makeHttpError('Flashcard cần có đầy đủ Mặt trước (Câu hỏi) và Mặt sau (Đáp án).', 400);
  }
  const card = {
    id: `fc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    front,
    back,
    sourceId: cardData.sourceId || 'manual',
    sourceTitle: String(cardData.sourceTitle || 'Quản lý điều hành biên soạn').trim(),
    category: String(cardData.category || 'Thẻ ghi nhớ').trim(),
    createdAt: new Date().toISOString(),
  };
  db.flashcards.unshift(card);
  persistDb();
  return { card };
}

export async function localGenerateFlashcardsForSource(token, sourceId, maxCards = 4) {
  const { db } = await requireAdminUser(token);
  let sourceTitle = '';
  let category = 'Thẻ ghi nhớ';
  let content = '';
  if (sourceId && sourceId.startsWith('story:')) {
    const story = db.stories.find((s) => s.id === sourceId.slice(6));
    if (!story) throw makeHttpError('Không tìm thấy câu chuyện.', 404);
    sourceTitle = `Chuyện: ${story.title}`;
    category = story.category || 'Câu chuyện về Bác';
    content = `${story.summary}\n${story.content}\nBài học rút ra: ${story.lesson}`;
  } else {
    const src = db.aiSources.find((s) => s.id === sourceId);
    if (!src) throw makeHttpError('Không tìm thấy tài liệu nguồn.', 404);
    sourceTitle = src.title;
    category = src.category || 'Tài liệu nguồn';
    content = src.content;
  }

  const generated = generateFlashcardsFromText({
    sourceId,
    sourceTitle,
    category,
    content,
    maxCards,
  });
  const existingFronts = new Set(db.flashcards.map((c) => c.front.toLowerCase()));
  const saved = [];
  for (const card of generated) {
    if (existingFronts.has(card.front.toLowerCase())) continue;
    const item = {
      id: `fc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      ...card,
      createdAt: new Date().toISOString(),
    };
    db.flashcards.unshift(item);
    saved.push(item);
  }
  persistDb();
  return { cards: saved };
}

export async function localDeleteFlashcard(token, cardId) {
  const { db } = await requireAdminUser(token);
  db.flashcards = db.flashcards.filter((c) => c.id !== cardId);
  persistDb();
  return { ok: true };
}
