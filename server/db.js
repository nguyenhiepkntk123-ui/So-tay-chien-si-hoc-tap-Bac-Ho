import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { stories as defaultStories } from '../src/data/stories.js';
import {
  defaultQuizQuestions,
  getCurrentWeekKey,
  WEEKLY_QUIZ_SIZE,
  POINTS_PER_QUIZ_QUESTION,
  REQUIRED_STORIES_FOR_QUIZ,
  WEEKLY_QUIZ_DURATION_MINUTES,
} from '../src/data/quiz.js';
import { dailyQuotes as defaultDailyQuotes, getTodayDateKey } from '../src/data/quotes.js';
import { DEFAULT_UNIT_ACTIVITY_PHOTOS } from '../src/data/unitActivities.js';
import {
  answerWithNotebookLM,
  generateFlashcardsFromSource,
} from './notebookEngine.js';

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

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, 'data');
const INTERNET_SOURCES_DIR = path.join(DATA_DIR, 'internet-sources');
const UNIT_ACTIVITIES_DIR = path.join(DATA_DIR, 'unit-activities');
const DB_FILE = path.join(DATA_DIR, 'db.json');

function hashPassword(password, salt = 'sotaychiensi-v2') {
  return crypto.scryptSync(String(password), salt, 32).toString('hex');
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

function createSampleWeeklyAnswers(questionIds, answeredCount, correctCount) {
  const answers = {};
  for (let i = 0; i < Math.min(answeredCount, questionIds.length); i++) {
    const qId = questionIds[i];
    const isCorrect = i < correctCount;
    answers[qId] = {
      selected: isCorrect ? 1 : 0,
      correct: isCorrect,
      answeredAt: new Date().toISOString(),
    };
  }
  return answers;
}

function createInitialDb() {
  const currentWeek = getCurrentWeekKey();
  const today = getTodayDateKey();
  const seedQuestionIds = defaultQuizQuestions.slice(0, WEEKLY_QUIZ_SIZE).map((q) => q.id);

  const mkUser = ({
    id,
    username,
    password,
    role = 'user',
    name,
    rank,
    unit,
    answeredCount = 0,
    correctCount = 0,
    bonusPoints = 20,
    checkedInDates = [],
    listenedStoryIds = [],
  }) => {
    const weeklyQuiz = {};
    if (answeredCount > 0) {
      weeklyQuiz[currentWeek] = createSampleWeeklyAnswers(
        seedQuestionIds,
        answeredCount,
        correctCount
      );
    }
    const quizPts = correctCount * POINTS_PER_QUIZ_QUESTION;
    const totalEarnedPoints = bonusPoints + quizPts;
    return {
      id,
      username,
      passwordHash: hashPassword(password),
      role,
      profile: { name, rank, unit },
      points: totalEarnedPoints,
      totalEarnedPoints,
      loginDates: checkedInDates.length > 0 ? [...checkedInDates] : [],
      dailyLearningLog:
        checkedInDates.length > 0
          ? Object.fromEntries(
              checkedInDates.map((d) => [
                d,
                {
                  pointsEarned: 10,
                  activities: ['Suy ngẫm & Điểm danh lời Bác (+10đ)'],
                },
              ])
            )
          : {},
      checkedInDates,
      completedActionsByDate: {},
      favoriteQuoteIds: ['q1'],
      listenedStoryIds,
      weeklyQuiz, // { '2026-W49': { 'quiz-1': { selected, correct, answeredAt } } }
      weeklyQuizSessions: {}, // { '2026-W49': { startedAt, deadlineAt, submittedAt, durationMs } }
      journalEntries: [
        {
          id: `j-init-${id}`,
          date: today,
          category: 'Tác phong & Kỷ luật',
          title: 'Khởi đầu tuần rèn luyện theo lời Bác',
          content: 'Duy trì nền nếp chính quy, tích cực học tập lời Bác dạy và hoàn thành đủ 20 câu hỏi thi đua tuần.',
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
    settings: {
      // Theo yêu cầu: người dùng thường không xem được bảng xếp hạng (chỉ Quản lý điều hành xem)
      showLeaderboardToUsers: false,
      // Mặc định chỉ mở thi từ 00:00 Thứ Bảy đến 00:00 Chủ Nhật; Admin có thể bật mở kiểm thử khi cần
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
    sessions: {}, // token -> userId
  };
}

let memoryDb = null;

function ensureLoaded() {
  if (memoryDb) return memoryDb;
  try {
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, 'utf-8');
      memoryDb = JSON.parse(raw);
      // Migrate legacy demo admin account to VanHiep123 if present
      const legacyAdmin = memoryDb.users?.find(
        (u) => u.id === 'u-admin' && u.username !== 'VanHiep123'
      );
      if (legacyAdmin) {
        legacyAdmin.username = 'VanHiep123';
        legacyAdmin.passwordHash = hashPassword('22121999');
        legacyAdmin.profile = {
          name: 'Văn Hiệp',
          rank: 'Quản lý điều hành',
          unit: 'Ban Chính trị Đơn vị',
        };
        memoryDb.sessions = {};
        persistDb();
      }
      // Ensure NotebookLM aiSources & flashcards exist for upgraded DBs
      let migrated = false;
      if (!Array.isArray(memoryDb.aiSources) || memoryDb.aiSources.length === 0) {
        memoryDb.aiSources = DEFAULT_AI_SOURCES.map((s) => ({ ...s }));
        migrated = true;
      }
      if (!Array.isArray(memoryDb.disabledNotebookSourceIds)) {
        memoryDb.disabledNotebookSourceIds = [];
        migrated = true;
      }
      if (!memoryDb.settings) memoryDb.settings = {};
      if (typeof memoryDb.settings.forceOpenWeeklyQuiz !== 'boolean') {
        memoryDb.settings.forceOpenWeeklyQuiz = false;
        migrated = true;
      }
      if (!memoryDb.settings.requiredStoriesForQuiz) {
        memoryDb.settings.requiredStoriesForQuiz = REQUIRED_STORIES_FOR_QUIZ;
        migrated = true;
      }
      if (memoryDb.settings.quizDurationMinutes !== WEEKLY_QUIZ_DURATION_MINUTES) {
        memoryDb.settings.quizDurationMinutes = WEEKLY_QUIZ_DURATION_MINUTES;
        migrated = true;
      }
      // Ensure loginDates, dailyLearningLog & weeklyQuizSessions exist on all existing user records
      for (const u of memoryDb.users || []) {
        if (!u.weeklyQuizSessions || typeof u.weeklyQuizSessions !== 'object') {
          u.weeklyQuizSessions = {};
          migrated = true;
        }
        if (!Array.isArray(u.loginDates)) {
          u.loginDates = Array.isArray(u.checkedInDates) ? [...u.checkedInDates] : [];
          migrated = true;
        }
        if (!u.dailyLearningLog || typeof u.dailyLearningLog !== 'object') {
          u.dailyLearningLog = {};
          for (const d of u.checkedInDates || []) {
            u.dailyLearningLog[d] = {
              pointsEarned: 10,
              activities: ['Suy ngẫm & Điểm danh lời Bác (+10đ)'],
            };
          }
          migrated = true;
        }
      }
      if (!Array.isArray(memoryDb.flashcards) || memoryDb.flashcards.length === 0) {
        memoryDb.flashcards = DEFAULT_FLASHCARDS.map((c) => ({
          ...c,
          createdAt: new Date().toISOString(),
        }));
        migrated = true;
      }
      if (!Array.isArray(memoryDb.quotes) || memoryDb.quotes.length === 0) {
        memoryDb.quotes = defaultDailyQuotes.map((q) => ({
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
        }));
        migrated = true;
      }
      if (!Array.isArray(memoryDb.unitActivities) || memoryDb.unitActivities.length === 0) {
        memoryDb.unitActivities = DEFAULT_UNIT_ACTIVITY_PHOTOS.map((p) => ({
          ...p,
          addedBy: 'Hệ thống Sổ Tay',
          createdAt: new Date(Date.now() - 86400000 * 5).toISOString(),
        }));
        migrated = true;
      }
      if (migrated) persistDb();
      return memoryDb;
    }
  } catch (err) {
    console.warn('[DB] Could not load db.json, creating fresh:', err.message);
  }
  memoryDb = createInitialDb();
  persistDb();
  return memoryDb;
}

function persistDb() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DB_FILE, JSON.stringify(memoryDb, null, 2), 'utf-8');
  } catch (err) {
    // On read-only serverless (e.g., Vercel), gracefully continue in-memory
    console.warn('[DB] Persist warning:', err.message);
  }
}

export function sanitizeUser(user) {
  if (!user) return null;
  const { passwordHash, ...safe } = user;
  return safe;
}

export function getOrBuildWeeklySet(db, weekKey = getCurrentWeekKey(), forceRebuild = false) {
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

  // Priority order for composing the 20 weekly questions:
  // 1) Questions pinned explicitly for this week
  // 2) Questions created from Google Docs / .docx stories
  // 3) Questions added by Admin to the Question Bank
  // 4) Random shuffled questions from the general bank to reach exactly 20 questions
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

export function getUserByToken(token) {
  if (!token) return null;
  const db = ensureLoaded();
  const userId = db.sessions[token];
  if (!userId) return null;
  const user = db.users.find((u) => u.id === userId);
  if (user) {
    user.lastActiveAt = new Date().toISOString();
  }
  return user || null;
}

export function loginAccount({ username, password }) {
  const db = ensureLoaded();
  const uname = String(username || '').trim().toLowerCase();
  const user = db.users.find((u) => u.username.toLowerCase() === uname);
  if (!user) {
    throw new Error('Tài khoản không tồn tại.');
  }
  const hashed = hashPassword(password || '');
  if (user.passwordHash !== hashed) {
    throw new Error('Mật khẩu chưa chính xác.');
  }

  const token = crypto.randomBytes(24).toString('hex');
  db.sessions[token] = user.id;
  user.lastActiveAt = new Date().toISOString();
  const today = getTodayDateKey();
  if (!Array.isArray(user.loginDates)) user.loginDates = [];
  if (!user.loginDates.includes(today)) user.loginDates.push(today);
  persistDb();

  return { token, user: sanitizeUser(user) };
}

export function isUsernameAvailable(username) {
  const db = ensureLoaded();
  const uname = String(username || '').trim().toLowerCase();
  if (!uname || /\s/.test(String(username || '')) || !/^[a-z0-9._-]{3,24}$/.test(uname)) {
    return { validFormat: false, available: false };
  }
  const exists = db.users.some((u) => u.username.toLowerCase() === uname);
  return { validFormat: true, available: !exists };
}

export function validateRegistrationPassword(password) {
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

export function registerAccount({ username, password, name, rank, unit }) {
  const db = ensureLoaded();
  const rawUsername = String(username || '');
  if (/\s/.test(rawUsername)) {
    throw new Error('Tên đăng nhập không được chứa dấu cách.');
  }
  const uname = rawUsername.trim().toLowerCase();
  if (!/^[a-z0-9._-]{3,24}$/.test(uname)) {
    throw new Error(
      'Tên đăng nhập dài 3-24 ký tự, chỉ gồm chữ cái không dấu, số, dấu chấm, gạch ngang hoặc gạch dưới.'
    );
  }
  if (db.users.some((u) => u.username.toLowerCase() === uname)) {
    throw new Error('Tài khoản này đã tồn tại trong hệ thống. Vui lòng chọn tên đăng nhập chưa từng tồn tại.');
  }
  const pwdErrors = validateRegistrationPassword(password);
  if (pwdErrors.length > 0) {
    throw new Error(pwdErrors[0]);
  }

  const today = getTodayDateKey();
  const newUser = {
    id: `u-${Date.now().toString(36)}`,
    username: uname,
    passwordHash: hashPassword(password),
    role: 'user',
    profile: {
      name: String(name || '').trim() || uname,
      rank: String(rank || '').trim() || 'Chiến sĩ',
      unit: String(unit || '').trim() || 'Tiểu đội 1',
    },
    points: 20,
    totalEarnedPoints: 20,
    loginDates: [today],
    dailyLearningLog: {},
    checkedInDates: [],
    completedActionsByDate: {},
    favoriteQuoteIds: ['q1'],
    listenedStoryIds: [],
    weeklyQuiz: {},
    weeklyQuizSessions: {},
    journalEntries: [
      {
        id: `j-welcome-${Date.now()}`,
        date: today,
        category: 'Tác phong & Kỷ luật',
        title: 'Bắt đầu hành trình học tập theo lời Bác',
        content: 'Đăng ký tài khoản Sổ Tay Chiến Sĩ để rèn luyện hằng ngày và tham gia đố vui 20 câu mỗi tuần.',
        createdAt: new Date().toISOString(),
      },
    ],
    journalRewardDates: [],
    redemptionHistory: [],
    createdAt: new Date().toISOString(),
    lastActiveAt: new Date().toISOString(),
  };

  db.users.push(newUser);
  const token = crypto.randomBytes(24).toString('hex');
  db.sessions[token] = newUser.id;
  persistDb();

  return { token, user: sanitizeUser(newUser) };
}

export function logoutToken(token) {
  const db = ensureLoaded();
  if (token && db.sessions[token]) {
    delete db.sessions[token];
    persistDb();
  }
}

export function getUserQuestionOptionOrder(userId, weekKey, questionId) {
  return deterministicShuffle([0, 1, 2, 3], `${userId}::${weekKey}::${questionId}::opts`);
}

export function buildPersonalizedWeeklyQuestions(questions, userId, weekKey, revealAnswers = false) {
  const orderedQuestions = deterministicShuffle(
    questions,
    `${userId}::${weekKey}::qorder`
  );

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

    // Do NOT send correct answer or explanation while exam is not submitted!
    return base;
  });
}

export function getBootstrapData(user, weekKey = getCurrentWeekKey()) {
  const db = ensureLoaded();
  const today = getTodayDateKey();
  const dbUser = db.users.find((u) => u.id === user.id);
  if (dbUser) {
    if (!Array.isArray(dbUser.loginDates)) dbUser.loginDates = [];
    if (!dbUser.loginDates.includes(today)) {
      dbUser.loginDates.push(today);
      persistDb();
    }
  }
  const activeUser = dbUser || user;
  const weeklySet = getOrBuildWeeklySet(db, weekKey);
  const availableWeeks = Array.from(
    new Set([weekKey, ...Object.keys(db.weeklySets || {})])
  ).sort((a, b) => (a < b ? 1 : -1));

  const session = activeUser.weeklyQuizSessions?.[weekKey] || null;
  const isSubmitted = Boolean(session?.submittedAt);
  const personalizedQuestions = buildPersonalizedWeeklyQuestions(
    weeklySet.questions,
    activeUser.id,
    weekKey,
    isSubmitted
  );

  // Sanitize current week's answers if not submitted yet (hide `correct` flag until submitted)
  const safeUser = sanitizeUser(activeUser);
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

  return {
    user: safeUser,
    settings: db.settings,
    stories: db.stories,
    quotes: db.quotes || [],
    unitActivities: db.unitActivities || [],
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

export function updateUserState(userId, updater) {
  const db = ensureLoaded();
  const user = db.users.find((u) => u.id === userId);
  if (!user) throw new Error('Không tìm thấy tài khoản.');
  const result = updater(user, db);
  user.lastActiveAt = new Date().toISOString();
  persistDb();
  return { user: sanitizeUser(user), extra: result };
}

export function addStoryToDb(storyData, adminUser) {
  const db = ensureLoaded();
  const newStory = {
    id: `story-${Date.now().toString(36)}`,
    title: String(storyData.title || '').trim(),
    category: String(storyData.category || 'Chuyện từ Google Docs').trim(),
    duration: String(storyData.duration || '2 phút nghe').trim(),
    summary: String(storyData.summary || '').trim(),
    lesson: String(storyData.lesson || '').trim(),
    content: String(storyData.content || '').trim(),
    sourceType: storyData.sourceType || 'manual',
    sourceUrl: storyData.sourceUrl || '',
    sourceFileName: storyData.sourceFileName || '',
    addedBy: adminUser?.profile?.name || 'Quản lý điều hành',
    createdAt: new Date().toISOString(),
  };

  if (!newStory.title || !newStory.content) {
    throw new Error('Câu chuyện cần có tiêu đề và nội dung đầy đủ.');
  }

  db.stories.unshift(newStory);
  persistDb();
  return newStory;
}

export function deleteStoryFromDb(storyId) {
  const db = ensureLoaded();
  const before = db.stories.length;
  db.stories = db.stories.filter((s) => s.id !== storyId);
  if (db.stories.length === before) {
    throw new Error('Không tìm thấy câu chuyện cần xóa.');
  }
  persistDb();
  return true;
}

// ==================== DAILY & WEEKLY QUOTES MANAGEMENT ====================

function normalizeQuotePayload(raw = {}, adminUser = null, existing = null) {
  const text = String(raw.text ?? existing?.text ?? '').trim();
  const source = String(
    raw.source ?? existing?.source ?? 'Lời căn dặn của Chủ tịch Hồ Chí Minh'
  ).trim();
  const theme = String(raw.theme ?? existing?.theme ?? 'Lời Bác Dạy').trim() || 'Lời Bác Dạy';

  if (!text) {
    throw new Error('Vui lòng nhập nội dung Lời Bác dạy.');
  }

  let scheduleType = raw.scheduleType ?? existing?.scheduleType ?? 'general';
  if (!['general', 'date', 'week'].includes(scheduleType)) {
    scheduleType = 'general';
  }

  let targetDate = null;
  let targetWeek = null;

  if (scheduleType === 'date') {
    const d = String(raw.targetDate ?? existing?.targetDate ?? '').trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) {
      throw new Error('Vui lòng chọn ngày hợp lệ (YYYY-MM-DD) cho lời dạy theo ngày.');
    }
    targetDate = d;
  } else if (scheduleType === 'week') {
    const w = String(raw.targetWeek ?? existing?.targetWeek ?? '').trim();
    if (!/^\d{4}-W\d{2}$/.test(w)) {
      throw new Error('Vui lòng chọn tuần hợp lệ (VD: 2026-W49) cho lời dạy theo tuần.');
    }
    targetWeek = w;
  }

  const nowIso = new Date().toISOString();
  return {
    id: existing?.id || `quote-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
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

export function addQuoteToDb(quoteData, adminUser) {
  const db = ensureLoaded();
  if (!Array.isArray(db.quotes)) db.quotes = [];
  const nextQuote = normalizeQuotePayload(quoteData, adminUser, null);
  db.quotes.unshift(nextQuote);
  persistDb();
  return nextQuote;
}

export function batchUpsertQuotesInDb(items = [], adminUser) {
  const db = ensureLoaded();
  if (!Array.isArray(db.quotes)) db.quotes = [];
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error('Không có nội dung lời dạy nào để lưu.');
  }

  const saved = [];
  for (const item of items) {
    if (!item || !String(item.text || '').trim()) continue;
    // If replacing an existing scheduled quote for the exact same date when replaceExisting is true
    const targetDate = item.scheduleType === 'date' ? String(item.targetDate || '').trim() : null;
    const existingForDate =
      item.id
        ? db.quotes.find((q) => q.id === item.id)
        : targetDate && item.replaceExisting !== false
        ? db.quotes.find((q) => q.scheduleType === 'date' && q.targetDate === targetDate)
        : null;

    if (existingForDate) {
      const updated = normalizeQuotePayload(item, adminUser, existingForDate);
      Object.assign(existingForDate, updated);
      saved.push(existingForDate);
    } else {
      const created = normalizeQuotePayload(item, adminUser, null);
      db.quotes.unshift(created);
      saved.push(created);
    }
  }

  if (saved.length === 0) {
    throw new Error('Vui lòng nhập ít nhất 1 lời dạy trước khi lưu lịch.');
  }

  persistDb();
  return saved;
}

export function updateQuoteInDb(quoteId, updates, adminUser) {
  const db = ensureLoaded();
  if (!Array.isArray(db.quotes)) db.quotes = [];
  const target = db.quotes.find((q) => q.id === quoteId);
  if (!target) throw new Error('Không tìm thấy lời dạy cần chỉnh sửa.');
  const updated = normalizeQuotePayload(updates, adminUser, target);
  Object.assign(target, updated);
  persistDb();
  return target;
}

export function deleteQuoteFromDb(quoteId) {
  const db = ensureLoaded();
  if (!Array.isArray(db.quotes)) db.quotes = [];
  if (db.quotes.length <= 1) {
    throw new Error('Cần giữ lại ít nhất 1 lời Bác dạy trong hệ thống.');
  }
  const before = db.quotes.length;
  db.quotes = db.quotes.filter((q) => q.id !== quoteId);
  if (db.quotes.length === before) {
    throw new Error('Không tìm thấy lời dạy cần xóa.');
  }
  persistDb();
  return true;
}

// ==================== UNIT ACTIVITIES GALLERY MANAGEMENT ====================

const ALLOWED_IMAGE_MIME = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

function saveUnitActivityImageFromBase64(imageBase64, fileName = '') {
  const raw = String(imageBase64 || '').trim();
  const dataUrlMatch = raw.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  let mime = 'image/jpeg';
  let b64Body = raw;

  if (dataUrlMatch) {
    mime = dataUrlMatch[1].toLowerCase();
    b64Body = dataUrlMatch[2];
  } else {
    const extLower = path.extname(String(fileName || '')).toLowerCase().replace('.', '');
    if (extLower === 'png') mime = 'image/png';
    else if (extLower === 'webp') mime = 'image/webp';
    else if (extLower === 'gif') mime = 'image/gif';
  }

  const ext = ALLOWED_IMAGE_MIME[mime];
  if (!ext) {
    throw new Error('Định dạng ảnh không hợp lệ. Chỉ hỗ trợ JPG, PNG, WEBP hoặc GIF.');
  }

  const buffer = Buffer.from(b64Body, 'base64');
  if (!buffer.length) {
    throw new Error('Tệp ảnh trống hoặc bị lỗi.');
  }
  if (buffer.length > 12 * 1024 * 1024) {
    throw new Error('Dung lượng ảnh vượt quá 12MB. Vui lòng chọn ảnh nhẹ hơn.');
  }

  if (!fs.existsSync(UNIT_ACTIVITIES_DIR)) {
    fs.mkdirSync(UNIT_ACTIVITIES_DIR, { recursive: true });
  }

  const safeName = `act-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}.${ext}`;
  const fullPath = path.join(UNIT_ACTIVITIES_DIR, safeName);
  fs.writeFileSync(fullPath, buffer);
  return `/api/media/unit-activities/${safeName}`;
}

function tryRemoveUploadedActivityFile(src) {
  const prefix = '/api/media/unit-activities/';
  if (!src || !String(src).startsWith(prefix)) return;
  const fileName = String(src).slice(prefix.length).split('?')[0];
  if (!/^[a-zA-Z0-9._-]+$/.test(fileName)) return;
  const fullPath = path.join(UNIT_ACTIVITIES_DIR, fileName);
  try {
    if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
  } catch {
    // Ignore file cleanup error
  }
}

export function getUnitActivityMediaFile(fileName) {
  const safeName = String(fileName || '').split('?')[0];
  if (!/^[a-zA-Z0-9._-]+$/.test(safeName)) return null;
  const fullPath = path.join(UNIT_ACTIVITIES_DIR, safeName);
  if (!fs.existsSync(fullPath)) return null;

  const ext = path.extname(safeName).toLowerCase().replace('.', '');
  const contentTypeMap = {
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp',
    gif: 'image/gif',
  };
  return {
    buffer: fs.readFileSync(fullPath),
    contentType: contentTypeMap[ext] || 'application/octet-stream',
  };
}

export function addUnitActivityToDb(data = {}, adminUser) {
  const db = ensureLoaded();
  if (!Array.isArray(db.unitActivities)) db.unitActivities = [];

  const caption = String(data.caption || '').trim();
  if (!caption) {
    throw new Error('Vui lòng nhập nội dung tuyên truyền / chú thích phía dưới ảnh.');
  }

  let src = '';
  if (data.imageBase64) {
    src = saveUnitActivityImageFromBase64(data.imageBase64, data.fileName);
  } else if (data.imageUrl) {
    const cleanUrl = String(data.imageUrl).trim();
    if (!/^https?:\/\//i.test(cleanUrl) && !cleanUrl.startsWith('/')) {
      throw new Error('Đường dẫn ảnh không hợp lệ (cần bắt đầu bằng https:// hoặc tải tệp ảnh).');
    }
    src = cleanUrl;
  } else {
    throw new Error('Vui lòng tải ảnh lên từ máy tính hoặc nhập liên kết ảnh.');
  }

  const nowIso = new Date().toISOString();
  const newItem = {
    id: `act-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    src,
    caption,
    isCustom: true,
    addedBy: adminUser?.profile?.name || 'Quản lý điều hành',
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  db.unitActivities.unshift(newItem);
  persistDb();
  return newItem;
}

export function updateUnitActivityInDb(activityId, updates = {}, adminUser) {
  const db = ensureLoaded();
  if (!Array.isArray(db.unitActivities)) db.unitActivities = [];
  const idx = db.unitActivities.findIndex((item) => item.id === activityId);
  if (idx < 0) throw new Error('Không tìm thấy hình ảnh hoạt động cần chỉnh sửa.');

  const target = db.unitActivities[idx];

  // Optional reorder direction ('up' | 'down')
  if (updates.direction === 'up' && idx > 0) {
    [db.unitActivities[idx - 1], db.unitActivities[idx]] = [
      db.unitActivities[idx],
      db.unitActivities[idx - 1],
    ];
    persistDb();
    return target;
  }
  if (updates.direction === 'down' && idx < db.unitActivities.length - 1) {
    [db.unitActivities[idx + 1], db.unitActivities[idx]] = [
      db.unitActivities[idx],
      db.unitActivities[idx + 1],
    ];
    persistDb();
    return target;
  }

  if (updates.caption !== undefined) {
    const nextCaption = String(updates.caption || '').trim();
    if (!nextCaption) {
      throw new Error('Nội dung phía dưới ảnh không được để trống.');
    }
    target.caption = nextCaption;
  }

  if (updates.imageBase64) {
    const oldSrc = target.src;
    target.src = saveUnitActivityImageFromBase64(updates.imageBase64, updates.fileName);
    target.isCustom = true;
    tryRemoveUploadedActivityFile(oldSrc);
  } else if (updates.imageUrl) {
    const cleanUrl = String(updates.imageUrl).trim();
    if (!/^https?:\/\//i.test(cleanUrl) && !cleanUrl.startsWith('/')) {
      throw new Error('Đường dẫn ảnh không hợp lệ.');
    }
    const oldSrc = target.src;
    target.src = cleanUrl;
    if (oldSrc !== cleanUrl) tryRemoveUploadedActivityFile(oldSrc);
  }

  target.updatedBy = adminUser?.profile?.name || 'Quản lý điều hành';
  target.updatedAt = new Date().toISOString();
  persistDb();
  return target;
}

export function deleteUnitActivityFromDb(activityId) {
  const db = ensureLoaded();
  if (!Array.isArray(db.unitActivities)) db.unitActivities = [];
  if (db.unitActivities.length <= 1) {
    throw new Error('Cần giữ lại ít nhất 1 hình ảnh hoạt động trên băng truyền.');
  }
  const target = db.unitActivities.find((item) => item.id === activityId);
  if (!target) {
    throw new Error('Không tìm thấy hình ảnh cần xóa.');
  }
  db.unitActivities = db.unitActivities.filter((item) => item.id !== activityId);
  tryRemoveUploadedActivityFile(target.src);
  persistDb();
  return true;
}

export function addQuestionToDb(qData, weekKey = getCurrentWeekKey()) {
  const db = ensureLoaded();
  const options = Array.isArray(qData.options)
    ? qData.options.map((o) => String(o || '').trim())
    : [];
  if (!qData.q || options.length !== 4 || options.some((o) => !o)) {
    throw new Error('Câu hỏi cần có nội dung và đủ 4 phương án A, B, C, D.');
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

  // If pinned or from DOCX story, automatically refresh current week's 20-question set so it includes it!
  if (qData.pinToCurrentWeek || newQuestion.source === 'story-docx') {
    getOrBuildWeeklySet(db, weekKey, true);
  } else {
    persistDb();
  }

  return newQuestion;
}

export function deleteQuestionFromDb(questionId, weekKey = getCurrentWeekKey()) {
  const db = ensureLoaded();
  db.questionBank = db.questionBank.filter((q) => q.id !== questionId);
  // Rebuild current week if deleted question was in it
  if (db.weeklySets[weekKey]?.questionIds?.includes(questionId)) {
    getOrBuildWeeklySet(db, weekKey, true);
  } else {
    persistDb();
  }
  return true;
}

export function rebuildWeeklySetInDb(weekKey = getCurrentWeekKey()) {
  const db = ensureLoaded();
  return getOrBuildWeeklySet(db, weekKey, true);
}

export function updateAdminSettings(partialSettings) {
  const db = ensureLoaded();
  db.settings = {
    ...db.settings,
    ...partialSettings,
  };
  persistDb();
  return db.settings;
}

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

  // Start from the Monday of the week containing day 1 of the month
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

  // Sort strictly from highest score to lowest score
  return [...accounts].sort((a, b) => {
    if (b.weeklyScore !== a.weeklyScore) return b.weeklyScore - a.weeklyScore;
    if (b.correctCount !== a.correctCount) return b.correctCount - a.correctCount;
    if (a.durationMs != null && b.durationMs != null && a.durationMs !== b.durationMs) {
      return a.durationMs - b.durationMs;
    }
    return b.answeredCount - a.answeredCount;
  });
}

export function getAdminDashboardData(
  weekKey = getCurrentWeekKey(),
  monthKey = getCurrentMonthKey()
) {
  const db = ensureLoaded();
  const weeklySet = getOrBuildWeeklySet(db, weekKey);
  const weeklyRanking = buildWeekRankingList(db, weekKey);

  // Build grouped weeks for the selected month (each week sorted highest -> lowest score)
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

  // Build Monthly aggregated ranking (sorted highest -> lowest monthly score)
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
      const avgCorrect =
        weeksParticipated > 0 ? monthQuizCorrect / weeksParticipated : 0;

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

  // Collect all reward redemptions across all users for Admin fulfillment & unit gift prep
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
        pendingByRewardMap.set(
          r.rewardName,
          (pendingByRewardMap.get(r.rewardName) || 0) + 1
        );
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
    totalUnitActivities: (db.unitActivities || []).length,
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
    settings: db.settings,
    summary,
    weeklyRanking,
    weeksInMonth,
    monthlyRanking,
    stories: db.stories,
    quotes: db.quotes || [],
    unitActivities: db.unitActivities || [],
    questionBank: db.questionBank,
    weeklyQuestionIds: weeklySet.questionIds,
    allRedemptions,
    pendingGiftSummary,
    aiSources: db.aiSources || [],
    flashcards: db.flashcards || [],
  };
}

export function updateRedemptionStatusInDb(userId, redemptionId, status) {
  const db = ensureLoaded();
  const user = (db.users || []).find((u) => u.id === userId);
  if (!user) throw new Error('Không tìm thấy tài khoản người đổi quà.');
  const item = (user.redemptionHistory || []).find((r) => r.id === redemptionId);
  if (!item) throw new Error('Không tìm thấy yêu cầu đổi quà.');

  const nextStatus = status === 'delivered' ? 'delivered' : 'pending';
  item.status = nextStatus;
  item.deliveredAt = nextStatus === 'delivered' ? new Date().toISOString() : null;
  persistDb();
  return item;
}

// ==================== NOTEBOOKLM SOURCES & FLASHCARDS ====================

export function getNotebookOverview(isAdmin = false) {
  const db = ensureLoaded();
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

  // Strict server-side access control: regular users CANNOT view sources list
  if (!isAdmin) {
    return {
      sources: [],
      customSources: [],
      flashcards,
    };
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
      title: 'Kho Lời Bác Dạy & Hành Động Mẫu',
      category: 'Lời dạy hằng ngày',
      sourceType: 'system',
      enabled: !disabledSet.has('builtin:quotes'),
      wordCount: 450,
      preview: '8 lời dạy trọng tâm của Chủ tịch Hồ Chí Minh cùng danh mục hành động rèn luyện hằng ngày.',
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
      preview: 'Toàn bộ dữ kiện lịch sử, giải thích đáp án và kiến thức quân đội trong ngân hàng câu hỏi.',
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

export function addAiSourceToDb(sourceData, adminUser, autoGenerateFlashcards = true) {
  const db = ensureLoaded();
  const title = String(sourceData.title || '').trim();
  const content = String(sourceData.content || '').trim();
  if (!title || !content) {
    throw new Error('Tài liệu nguồn cần có tiêu đề và nội dung văn bản.');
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
    addedBy: adminUser?.profile?.name || 'Quản lý điều hành',
    createdAt: new Date().toISOString(),
  };

  if (!Array.isArray(db.aiSources)) db.aiSources = [];
  db.aiSources.unshift(newSource);

  const createdCards = [];
  if (autoGenerateFlashcards) {
    const generated = generateFlashcardsFromSource({
      sourceId: newSource.id,
      sourceTitle: newSource.title,
      category: newSource.category,
      content: newSource.content,
      maxCards: 5,
    });
    if (!Array.isArray(db.flashcards)) db.flashcards = [];
    for (const card of generated) {
      const savedCard = {
        id: `fc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
        ...card,
        createdAt: new Date().toISOString(),
      };
      db.flashcards.unshift(savedCard);
      createdCards.push(savedCard);
    }
  }

  persistDb();
  return { source: newSource, createdCards };
}

export function updateAiSourceInDb(sourceId, updates = {}) {
  const db = ensureLoaded();
  const target = (db.aiSources || []).find((s) => s.id === sourceId);
  if (!target) throw new Error('Không tìm thấy tài liệu nguồn cần sửa.');

  const nextTitle = updates.title !== undefined ? String(updates.title).trim() : target.title;
  const nextContent =
    updates.content !== undefined ? String(updates.content).trim() : target.content;
  const nextCategory =
    updates.category !== undefined ? String(updates.category).trim() : target.category;

  if (!nextTitle || !nextContent) {
    throw new Error('Tiêu đề và nội dung tài liệu nguồn không được để trống.');
  }

  target.title = nextTitle;
  target.category = nextCategory || 'Tài liệu đơn vị';
  target.content = nextContent;
  if (typeof updates.enabled === 'boolean') {
    target.enabled = updates.enabled;
  }
  target.updatedAt = new Date().toISOString();

  // Keep linked flashcards' sourceTitle in sync
  for (const card of db.flashcards || []) {
    if (card.sourceId === sourceId) {
      card.sourceTitle = target.title;
    }
  }

  persistDb();
  return target;
}

export function toggleAiSourceInDb(sourceId, enabled) {
  const db = ensureLoaded();
  const isEnabled = Boolean(enabled);

  if (!Array.isArray(db.disabledNotebookSourceIds)) {
    db.disabledNotebookSourceIds = [];
  }

  if (isEnabled) {
    db.disabledNotebookSourceIds = db.disabledNotebookSourceIds.filter((id) => id !== sourceId);
  } else if (!db.disabledNotebookSourceIds.includes(sourceId)) {
    db.disabledNotebookSourceIds.push(sourceId);
  }

  const customTarget = (db.aiSources || []).find((s) => s.id === sourceId);
  if (customTarget) {
    customTarget.enabled = isEnabled;
  }

  persistDb();
  return { id: sourceId, enabled: isEnabled };
}

export function deleteAiSourceFromDb(sourceId) {
  const db = ensureLoaded();
  const before = (db.aiSources || []).length;
  db.aiSources = (db.aiSources || []).filter((s) => s.id !== sourceId);
  if (db.aiSources.length === before) {
    throw new Error('Không tìm thấy tài liệu nguồn để xóa.');
  }
  if (Array.isArray(db.disabledNotebookSourceIds)) {
    db.disabledNotebookSourceIds = db.disabledNotebookSourceIds.filter((id) => id !== sourceId);
  }
  persistDb();
  return true;
}

export function addFlashcardToDb(cardData) {
  const db = ensureLoaded();
  const front = String(cardData.front || '').trim();
  const back = String(cardData.back || '').trim();
  if (!front || !back) {
    throw new Error('Flashcard cần có đầy đủ Mặt trước (Câu hỏi) và Mặt sau (Đáp án).');
  }
  if (!Array.isArray(db.flashcards)) db.flashcards = [];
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
  return card;
}

export function generateFlashcardsForSourceInDb(sourceId, maxCards = 4) {
  const db = ensureLoaded();
  let sourceTitle = '';
  let category = 'Thẻ ghi nhớ';
  let content = '';

  if (sourceId && sourceId.startsWith('story:')) {
    const rawId = sourceId.slice(6);
    const story = (db.stories || []).find((s) => s.id === rawId);
    if (!story) throw new Error('Không tìm thấy câu chuyện.');
    sourceTitle = `Chuyện: ${story.title}`;
    category = story.category || 'Câu chuyện về Bác';
    content = `${story.summary}\n${story.content}\nBài học rút ra: ${story.lesson}`;
  } else {
    const src = (db.aiSources || []).find((s) => s.id === sourceId);
    if (!src) throw new Error('Không tìm thấy tài liệu nguồn.');
    sourceTitle = src.title;
    category = src.category || 'Tài liệu nguồn';
    content = src.content;
  }

  const generated = generateFlashcardsFromSource({
    sourceId,
    sourceTitle,
    category,
    content,
    maxCards,
  });

  if (!Array.isArray(db.flashcards)) db.flashcards = [];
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
  return saved;
}

export function deleteFlashcardFromDb(cardId) {
  const db = ensureLoaded();
  db.flashcards = (db.flashcards || []).filter((c) => c.id !== cardId);
  persistDb();
  return true;
}

function makeSafeFileSlug(text) {
  return String(text || 'internet-source')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'internet-source';
}

export function saveInternetSourceToDb({
  title,
  content,
  sourceUrl = '',
  engine = 'internet',
  originalQuestion = '',
  askedBy = null,
}) {
  const db = ensureLoaded();
  const cleanTitle = `[Internet] ${String(title || originalQuestion || 'Tri thức Internet').trim()}`;
  const cleanContent = String(content || '').trim();
  if (!cleanContent) return null;

  const nowIso = new Date().toISOString();
  const fileName = `${makeSafeFileSlug(title || originalQuestion)}-${Date.now().toString(36)}.txt`;
  const relativeFilePath = `server/data/internet-sources/${fileName}`;

  const askedBySummary = askedBy
    ? `${askedBy.rank || ''} ${askedBy.name || ''} (@${askedBy.username || ''})${
        askedBy.unit ? ` - ${askedBy.unit}` : ''
      }`.trim()
    : 'Người dùng hệ thống';

  // Persist as a real UTF-8 text file on disk for offline durability & Admin archival
  try {
    if (!fs.existsSync(INTERNET_SOURCES_DIR)) {
      fs.mkdirSync(INTERNET_SOURCES_DIR, { recursive: true });
    }
    const fileBody = [
      `TIÊU ĐỀ: ${cleanTitle}`,
      `NGƯỜI ĐÃ HỎI: ${askedBySummary}`,
      `CÂU HỎI GỐC: ${originalQuestion}`,
      `THỜI GIAN TẢI: ${nowIso}`,
      `NGUỒN INTERNET: ${sourceUrl || engine}`,
      `--------------------------------------------------`,
      ``,
      cleanContent,
      ``,
    ].join('\n');
    fs.writeFileSync(path.join(INTERNET_SOURCES_DIR, fileName), fileBody, 'utf-8');
  } catch (err) {
    console.warn('[Internet Source File] Write warning:', err?.message);
  }

  // Include originalQuestion in indexed content so future offline searches hit it immediately!
  const indexedContent = originalQuestion
    ? `Câu hỏi liên quan: ${originalQuestion}\n\n${cleanContent}`
    : cleanContent;

  const newSource = {
    id: `src-web-${Date.now().toString(36)}`,
    title: cleanTitle,
    category: 'Tự động từ Internet',
    content: indexedContent,
    sourceType: 'internet-auto',
    sourceUrl,
    sourceFileName: relativeFilePath,
    originalQuestion,
    askedBy: askedBy
      ? {
          username: askedBy.username || '',
          name: askedBy.name || '',
          rank: askedBy.rank || '',
          unit: askedBy.unit || '',
        }
      : null,
    enabled: true,
    addedBy: `Tự động lưu từ câu hỏi của ${askedBySummary}`,
    createdAt: nowIso,
  };

  if (!Array.isArray(db.aiSources)) db.aiSources = [];
  db.aiSources.unshift(newSource);
  persistDb();
  return newSource;
}

export async function queryNotebookAi({
  question,
  history,
  enabledSourceIds,
  apiKey,
  isAdmin = false,
  currentUser = null,
  clientOffline = false,
}) {
  const db = ensureLoaded();
  const overview = getNotebookOverview(true);
  const adminEnabledIds = overview.sources.filter((s) => s.enabled).map((s) => s.id);

  // Only Admin can override active source selection; regular users always use Admin's enabled set
  const effectiveSourceIds =
    isAdmin && Array.isArray(enabledSourceIds) && enabledSourceIds.length > 0
      ? enabledSourceIds
      : adminEnabledIds;

  const askedBy = currentUser
    ? {
        username: currentUser.username,
        name: currentUser.profile?.name || currentUser.username,
        rank: currentUser.profile?.rank || '',
        unit: currentUser.profile?.unit || '',
      }
    : null;

  const reply = await answerWithNotebookLM({
    question,
    history,
    db,
    enabledSourceIds: effectiveSourceIds,
    apiKey,
    clientOffline,
    onSaveInternetSource: (webData) =>
      saveInternetSourceToDb({
        ...webData,
        askedBy,
      }),
  });

  if (reply.requiresInternet) {
    return {
      source: 'offline-required',
      requiresInternet: true,
      title: 'Vui lòng kết nối Internet',
      text: 'Vui lòng kết nối Internet',
      citations: [],
    };
  }

  // Hide internal source list & citation source titles from non-admin users
  if (!isAdmin) {
    return {
      source: reply.source,
      model: reply.model,
      savedToLocalSource: reply.savedToLocalSource,
      title: 'Trợ Lý AI — Sổ Tay Chiến Sĩ Học Tập Bác Hồ',
      text: String(reply.text || '').replace(/\s*\[Nguồn\s+\d+\]/g, ''),
      citations: [],
    };
  }

  return reply;
}
