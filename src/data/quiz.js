export const quizTopics = [
  { id: 'all', label: 'Tất cả chuyên đề' },
  { id: 'story-docx', label: 'Theo chuyện Docs/DOCX' },
  { id: 'admin-bank', label: 'Ngân hàng Quản lý' },
  { id: 'journey', label: 'Hành trình cứu nước' },
  { id: 'ethics', label: 'Đạo đức & Tác phong' },
  { id: 'army', label: 'Quân đội & Kỷ luật' },
];

export const WEEKLY_QUIZ_SIZE = 20;
export const POINTS_PER_QUIZ_QUESTION = 5;
export const REQUIRED_STORIES_FOR_QUIZ = 3;
export const WEEKLY_QUIZ_DURATION_MINUTES = 20;
export const WEEKLY_QUIZ_DURATION_MS = WEEKLY_QUIZ_DURATION_MINUTES * 60 * 1000;
export const MAX_TAB_SWITCH_WARNINGS = 3;

export function getCurrentWeekKey(date = new Date()) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function formatWeekLabel(weekKey) {
  if (!weekKey || !weekKey.includes('-W')) return weekKey || '';
  const [year, week] = weekKey.split('-W');
  return `Tuần ${Number(week)} / ${year}`;
}

// Khung giờ thi mỗi tuần: từ 00:00 Thứ Bảy đến 00:00 Chủ Nhật cùng tuần
export function getWeeklyQuizWindow(now = new Date()) {
  const day = now.getDay(); // 0=CN, 1=T2 ... 6=T7
  const diffFromMonday = (day + 6) % 7; // Mon=0 ... Sat=5, Sun=6
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - diffFromMonday, 0, 0, 0, 0);
  const start = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 5, 0, 0, 0, 0); // Saturday 00:00
  const end = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + 6, 0, 0, 0, 0); // Sunday 00:00

  const isOpenBySchedule = now >= start && now < end;
  const isBeforeWindow = now < start;
  const isAfterWindow = now >= end;

  // Next opening Saturday 00:00
  const nextStart = isAfterWindow
    ? new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7, 0, 0, 0, 0)
    : start;

  const fmtDate = (d) =>
    `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;

  return {
    start,
    end,
    nextStart,
    isOpenBySchedule,
    isBeforeWindow,
    isAfterWindow,
    startLabel: `00:00 Thứ Bảy ${fmtDate(start)}`,
    endLabel: `00:00 Chủ Nhật ${fmtDate(end)}`,
    nextStartLabel: `00:00 Thứ Bảy ${fmtDate(nextStart)}`,
  };
}

export function formatDurationCentiseconds(ms) {
  const safeMs = Math.max(0, Math.min(WEEKLY_QUIZ_DURATION_MS, Math.round(Number(ms) || 0)));
  const totalSeconds = Math.floor(safeMs / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const centis = Math.floor((safeMs % 1000) / 10);
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')},${String(centis).padStart(2, '0')}`;
}

export function formatCountdownMMSS(ms) {
  const safeSec = Math.max(0, Math.ceil((Number(ms) || 0) / 1000));
  const m = Math.floor(safeSec / 60);
  const s = safeSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const defaultQuizQuestions = [
  {
    id: 'quiz-1',
    topic: 'journey',
    source: 'random-bank',
    q: 'Người thanh niên Nguyễn Tất Thành rời bến cảng Nhà Rồng ra đi tìm đường cứu nước vào ngày tháng năm nào?',
    options: ['19/05/1890', '05/06/1911', '03/02/1930', '02/09/1945'],
    correct: 1,
    explain: 'Ngày 05/06/1911, Nguyễn Tất Thành với tên gọi Văn Ba lên tàu Đô đốc Latouche-Tréville rời bến cảng Nhà Rồng ra đi tìm đường cứu nước.',
  },
  {
    id: 'quiz-2',
    topic: 'journey',
    source: 'random-bank',
    q: 'Bác Hồ trở về Tổ quốc trực tiếp lãnh đạo cách mạng Việt Nam tại Pác Bó (Cao Bằng) vào ngày tháng năm nào?',
    options: ['28/01/1941', '19/05/1941', '22/12/1944', '19/08/1945'],
    correct: 0,
    explain: 'Sau 30 năm bôn ba tìm đường cứu nước, ngày 28/01/1941, Bác Hồ vượt mốc 108 biên giới Việt - Trung trở về Tổ quốc tại Pác Bó, Cao Bằng.',
  },
  {
    id: 'quiz-3',
    topic: 'journey',
    source: 'random-bank',
    q: 'Bác Hồ đọc bản Tuyên ngôn Độc lập khai sinh nước Việt Nam Dân chủ Cộng hòa tại đâu?',
    options: ['Bến cảng Nhà Rồng', 'Quảng trường Ba Đình (Hà Nội)', 'Đình Tân Trào (Tuyên Quang)', 'Cố đô Huế'],
    correct: 1,
    explain: 'Ngày 02/09/1945, tại Quảng trường Ba Đình lịch sử, Chủ tịch Hồ Chí Minh đã đọc bản Tuyên ngôn Độc lập.',
  },
  {
    id: 'quiz-4',
    topic: 'journey',
    source: 'random-bank',
    q: 'Tác phẩm nào do Nguyễn Ái Quốc biên soạn năm 1927, được coi là cẩm nang lý luận đầu tiên của cách mạng Việt Nam?',
    options: ['Nhật ký trong tù', 'Đường Kách mệnh', 'Sửa đổi lối làm việc', 'Bản án chế độ thực dân Pháp'],
    correct: 1,
    explain: '"Đường Kách mệnh" tập hợp các bài giảng của Nguyễn Ái Quốc tại Quảng Châu (Trung Quốc), xuất bản năm 1927.',
  },
  {
    id: 'quiz-5',
    topic: 'ethics',
    source: 'random-bank',
    q: 'Trong tác phẩm "Sửa đổi lối làm việc", Bác Hồ coi những căn bệnh nguy hiểm nào là "giặc nội xâm"?',
    options: ['Bệnh nóng vội', 'Tham ô, lãng phí, quan liêu', 'Bệnh ngại đọc sách', 'Bệnh sợ gian khổ'],
    correct: 1,
    explain: 'Bác chỉ rõ tham ô, lãng phí và bệnh quan liêu là thứ "giặc ở trong lòng", nguy hiểm không kém giặc ngoại xâm.',
  },
  {
    id: 'quiz-6',
    topic: 'ethics',
    source: 'random-bank',
    q: 'Bốn đức tính căn bản của người cách mạng mà Bác Hồ thường xuyên căn dặn là gì?',
    options: [
      'Nhân, Lễ, Nghĩa, Trí',
      'Cần, Kiệm, Liêm, Chính',
      'Trung, Hiếu, Tiết, Nghĩa',
      'Trí, Dũng, Nhân, Tín',
    ],
    correct: 1,
    explain: 'Bác Hồ nhấn mạnh 4 đức tính cốt lõi: Cần, Kiệm, Liêm, Chính, cùng với Chí công vô tư.',
  },
  {
    id: 'quiz-7',
    topic: 'ethics',
    source: 'random-bank',
    q: 'Lời căn dặn nổi tiếng của Bác: "Đoàn kết, đoàn kết, đại đoàn kết..." có vế tiếp theo là gì?',
    options: [
      'Thắng lợi, thắng lợi, đại thắng lợi',
      'Thành công, thành công, đại thành công',
      'Quyết tâm, quyết tâm, đại quyết tâm',
      'Tiến lên, tiến lên, toàn thắng lợi',
    ],
    correct: 1,
    explain: 'Nguyên văn lời Bác dạy: "Đoàn kết, đoàn kết, đại đoàn kết. Thành công, thành công, đại thành công".',
  },
  {
    id: 'quiz-8',
    topic: 'ethics',
    source: 'random-bank',
    q: 'Trong câu chuyện "Nước nóng và nước nguội", Bác Hồ dùng hình ảnh cốc nước sôi để nhắc nhở điều gì?',
    options: [
      'Phải luôn uống nước đun sôi để giữ vệ sinh',
      'Cán bộ không được nóng giận, quát mắng chiến sĩ mà phải điềm đạm, hòa nhã',
      'Phải chuẩn bị hậu cần chu đáo trước khi hành quân',
      'Không nên vội vàng trong chiến đấu',
    ],
    correct: 1,
    explain: 'Bác ví cơn nóng giận như cốc nước sôi không ai uống được; lời góp ý hòa nhã, điềm đạm mới giúp chiến sĩ dễ tiếp thu.',
  },
  {
    id: 'quiz-9',
    topic: 'army',
    source: 'random-bank',
    q: 'Đội Việt Nam Tuyên truyền Giải phóng quân - tiền thân của Quân đội nhân dân Việt Nam - được thành lập ngày nào?',
    options: ['03/02/1930', '19/08/1945', '22/12/1944', '07/05/1954'],
    correct: 2,
    explain: 'Theo chỉ thị của lãnh tụ Hồ Chí Minh, Đội Việt Nam Tuyên truyền Giải phóng quân được thành lập ngày 22/12/1944 tại Cao Bằng.',
  },
  {
    id: 'quiz-10',
    topic: 'army',
    source: 'random-bank',
    q: 'Lời khen tặng bất hủ của Bác Hồ dành cho Quân đội nhân dân Việt Nam nhân dịp kỷ niệm 20 năm thành lập (22/12/1964) bắt đầu bằng câu nào?',
    options: [
      'Quân đội ta từ nhân dân mà ra, vì nhân dân mà chiến đấu',
      'Quân đội ta trung với Đảng, hiếu với dân',
      'Quân đội ta bách chiến bách thắng',
      'Quân đội ta kỷ luật nghiêm minh, sẵn sàng chiến đấu',
    ],
    correct: 1,
    explain: 'Bác khen tặng: "Quân đội ta trung với Đảng, hiếu với dân, sẵn sàng chiến đấu hy sinh vì độc lập, tự do của Tổ quốc, vì chủ nghĩa xã hội..."',
  },
  {
    id: 'quiz-11',
    topic: 'army',
    source: 'random-bank',
    q: 'Theo tư tưởng Hồ Chí Minh, bản chất kỷ luật của Quân đội nhân dân Việt Nam là gì?',
    options: [
      'Kỷ luật hình thức, ép buộc',
      'Kỷ luật sắt nhưng là kỷ luật tự giác, nghiêm minh',
      'Kỷ luật linh hoạt tùy theo từng địa phương',
      'Kỷ luật chỉ áp dụng trong thời chiến',
    ],
    correct: 1,
    explain: 'Bác Hồ luôn nhấn mạnh kỷ luật quân đội phải nghiêm minh như sắt thép, nhưng đặt trên nền tảng tự giác từ lý tưởng và trách nhiệm.',
  },
  {
    id: 'quiz-12',
    topic: 'army',
    source: 'random-bank',
    q: 'Theo lời dạy của Bác Hồ, mối quan hệ giữa cán bộ với chiến sĩ trong Quân đội phải như thế nào?',
    options: [
      'Chỉ huy nghiêm khắc, ít giao tiếp',
      'Như anh em ruột thịt, thương yêu, chia sẻ ngọt bùi và đồng cam cộng khổ',
      'Mỗi người tự hoàn thành phần việc riêng của mình',
      'Chỉ gặp nhau trong giờ huấn luyện',
    ],
    correct: 1,
    explain: 'Bác căn dặn cán bộ phải thương yêu săn sóc chiến sĩ như anh em ruột thịt, cùng ăn, cùng ở, cùng làm, đồng cam cộng khổ.',
  },
  {
    id: 'quiz-13',
    topic: 'journey',
    source: 'random-bank',
    q: 'Chủ tịch Hồ Chí Minh sinh ngày 19/05/1890 tại quê hương nào?',
    options: ['Làng Sen, Kim Liên, Nam Đàn, Nghệ An', 'Tân Trào, Sơn Dương, Tuyên Quang', 'Pác Bó, Hà Quảng, Cao Bằng', 'Hương Trà, Thừa Thiên Huế'],
    correct: 0,
    explain: 'Chủ tịch Hồ Chí Minh sinh ra tại làng Hoàng Trù (quê ngoại) và lớn lên tại làng Sen, xã Kim Liên, huyện Nam Đàn, tỉnh Nghệ An.',
  },
  {
    id: 'quiz-14',
    topic: 'journey',
    source: 'random-bank',
    q: 'Nguyễn Ái Quốc đã chủ trì Hội nghị hợp nhất thành lập Đảng Cộng sản Việt Nam vào thời gian nào?',
    options: ['05/06/1911', '03/02/1930', '19/05/1941', '02/09/1945'],
    correct: 1,
    explain: 'Đầu năm 1930 (lấy ngày 03/02/1930 làm ngày kỷ niệm), Nguyễn Ái Quốc chủ trì Hội nghị hợp nhất thành lập Đảng Cộng sản Việt Nam tại Hương Cảng.',
  },
  {
    id: 'quiz-15',
    topic: 'ethics',
    source: 'random-bank',
    q: 'Trong câu chuyện "Thời gian quý báu lắm", Bác nhắc một cán bộ đi họp muộn 10 phút trước 500 người đã làm mất bao nhiêu phút của tập thể?',
    options: ['500 phút', '1.000 phút', '5.000 phút', '10.000 phút'],
    correct: 2,
    explain: 'Bác ân cần tính: 10 phút × 500 người = 5.000 phút của tập thể, qua đó giáo dục sâu sắc tác phong đúng giờ.',
  },
  {
    id: 'quiz-16',
    topic: 'ethics',
    source: 'random-bank',
    q: 'Bốn câu thơ "Không có việc gì khó / Chỉ sợ lòng không bền / Đào núi và lấp biển / Quyết chí ắt làm nên" được Bác tặng lực lượng nào năm 1951?',
    options: ['Bộ đội Pháo binh', 'Thanh niên xung phong (Liên phân đội 312)', 'Học sinh trường Thiếu sinh quân', 'Dân quân tự vệ Thủ đô'],
    correct: 1,
    explain: 'Ngày 28/03/1951 tại Bắc Kạn, Bác Hồ đã tặng bốn câu thơ bất hủ này cho Liên phân đội Thanh niên xung phong 312.',
  },
  {
    id: 'quiz-17',
    topic: 'ethics',
    source: 'random-bank',
    q: 'Đôi dép cao su gắn bó với Chủ tịch Hồ Chí Minh hơn 20 năm được làm từ vật liệu gì?',
    options: ['Lốp ô tô quân sự thu được của địch năm 1947', 'Cao su nhập khẩu từ Liên Xô', 'Vỏ cây rừng chiến khu Việt Bắc', 'Da thuộc do chiến sĩ tặng'],
    correct: 0,
    explain: 'Đôi dép cao su của Bác được làm từ chiếc lốp ô tô quân sự thu được của thực dân Pháp trong chiến dịch Việt Bắc năm 1947.',
  },
  {
    id: 'quiz-18',
    topic: 'army',
    source: 'random-bank',
    q: 'Trong bức thư gửi học viên Trường Lục quân Trần Quốc Tuấn (1946), Bác Hồ viết câu nào trên lá cờ thêu tặng nhà trường?',
    options: ['Trung với nước, hiếu với dân', 'Quyết chiến, quyết thắng', 'Vì nhân dân quên mình', 'Thần tốc, táo bạo'],
    correct: 0,
    explain: 'Ngày 26/05/1946, Bác Hồ đến dự lễ khai giảng Trường Võ bị Trần Quốc Tuấn và trao lá cờ thêu 6 chữ vàng "Trung với nước, hiếu với dân".',
  },
  {
    id: 'quiz-19',
    topic: 'army',
    source: 'random-bank',
    q: 'Bác Hồ ví mối quan hệ gắn bó máu thịt giữa Quân đội và Nhân dân bằng hình ảnh nào?',
    options: ['Rừng với núi', 'Dân như nước, quân như cá', 'Cây với lá', 'Đất với trời'],
    correct: 1,
    explain: 'Bác căn dặn: "Dân như nước, quân như cá. Phải làm cho dân tin, dân phục, dân yêu".',
  },
  {
    id: 'quiz-20',
    topic: 'ethics',
    source: 'random-bank',
    q: 'Trong "Di chúc" (1969), Bác Hồ căn dặn Đảng phải giữ gìn sự đoàn kết nhất trí như giữ gìn điều gì?',
    options: ['Ngọn đuốc soi đường', 'Con ngươi của mắt mình', 'Thành đồng vách sắt', 'Kho báu của dân tộc'],
    correct: 1,
    explain: 'Trong Di chúc, Bác căn dặn: "Các đồng chí từ Trung ương đến các chi bộ cần phải giữ gìn sự đoàn kết nhất trí của Đảng như giữ gìn con ngươi của mắt mình".',
  },
  {
    id: 'quiz-21',
    topic: 'ethics',
    source: 'random-bank',
    q: 'Theo Bác Hồ, đức tính "Kiệm" có nghĩa là gì?',
    options: ['Bủn xỉn, không dám chi tiêu bất cứ việc gì', 'Tiết kiệm, không xa xỉ, không hoang phí, không bừa bãi', 'Chỉ tiết kiệm tiền bạc, không cần tiết kiệm thời gian', 'Chỉ áp dụng khi đất nước còn chiến tranh'],
    correct: 1,
    explain: 'Bác giải thích rõ: Kiệm là tiết kiệm sức lao động, thì giờ, tiền của của dân và của nước; không phải bủn xỉn, việc đáng tiêu thì phải tiêu.',
  },
  {
    id: 'quiz-22',
    topic: 'army',
    source: 'random-bank',
    q: 'Ai là người được Chủ tịch Hồ Chí Minh trực tiếp giao trọng trách thành lập và chỉ huy Đội Việt Nam Tuyên truyền Giải phóng quân?',
    options: ['Đại tướng Võ Nguyên Giáp', 'Đại tướng Nguyễn Chí Thanh', 'Đại tướng Văn Tiến Dũng', 'Thượng tướng Trần Văn Trà'],
    correct: 0,
    explain: 'Tháng 12/1944, lãnh tụ Hồ Chí Minh giao nhiệm vụ cho đồng chí Võ Nguyên Giáp trực tiếp tổ chức thành lập Đội Việt Nam Tuyên truyền Giải phóng quân.',
  },
  {
    id: 'quiz-23',
    topic: 'journey',
    source: 'random-bank',
    q: 'Lời kêu gọi Toàn quốc kháng chiến của Chủ tịch Hồ Chí Minh được ban hành vào thời gian nào?',
    options: ['02/09/1945', '19/12/1946', '07/05/1954', '30/04/1975'],
    correct: 1,
    explain: 'Đêm 19/12/1946, Chủ tịch Hồ Chí Minh ra Lời kêu gọi Toàn quốc kháng chiến: "Chúng ta thà hy sinh tất cả, chứ nhất định không chịu mất nước, nhất định không chịu làm nô lệ".',
  },
  {
    id: 'quiz-24',
    topic: 'ethics',
    source: 'random-bank',
    q: 'Bác Hồ căn dặn về tinh thần tự học của người cán bộ, chiến sĩ như thế nào?',
    options: [
      'Chỉ cần học xong chương trình cơ bản là đủ',
      'Học hỏi là một việc phải tiếp tục suốt đời, gắn lý luận với thực tế',
      'Chỉ cần học lý thuyết trong sách vở',
      'Tự học chỉ dành cho cán bộ chỉ huy',
    ],
    correct: 1,
    explain: 'Bác dạy: "Học hỏi là một việc phải tiếp tục suốt đời. Suốt đời phải gắn liền lý luận với công tác thực tế".',
  },
];

// Keep backward-compatible alias
export const quizQuestions = defaultQuizQuestions;
