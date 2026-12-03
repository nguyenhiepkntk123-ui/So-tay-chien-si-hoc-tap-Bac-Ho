export const VIETNAMESE_VOICES = [
  {
    id: 'nam-trang-trong',
    name: 'Nam Minh — Trang trọng',
    shortLabel: 'Nam trầm ấm',
    gender: 'Nam',
    style: 'Giọng Nam trầm ấm, đĩnh đạc — Hợp đọc Lời Bác & chuyện lịch sử',
    engine: 'edge',
    edgeVoice: 'vi-VN-NamMinhNeural',
    pitch: '+0Hz',
    rate: '-4%',
    // Acoustic vocal-tract profile used seamlessly if Edge Neural is rate-limited
    fallbackAudio: {
      preservesPitch: false,
      pitchRate: 0.81,
      bassDb: 7,
      presenceDb: -1,
      trebleDb: -4,
    },
    sampleText:
      'Chào đồng chí! Tôi là giọng Nam Minh trầm ấm, đồng hành cùng đồng chí học tập theo lời Bác.',
  },
  {
    id: 'nu-ke-chuyen',
    name: 'Hoài My — Kể chuyện',
    shortLabel: 'Nữ dịu dàng',
    gender: 'Nữ',
    style: 'Giọng Nữ dịu dàng, truyền cảm — Hợp nghe Chuyện kể về Bác',
    engine: 'edge',
    edgeVoice: 'vi-VN-HoaiMyNeural',
    pitch: '+0Hz',
    rate: '-5%',
    fallbackAudio: {
      preservesPitch: false,
      pitchRate: 0.94,
      bassDb: 2.5,
      presenceDb: 1,
      trebleDb: -1.5,
    },
    sampleText:
      'Chào đồng chí! Tôi là giọng Hoài My dịu dàng, truyền cảm, sẵn sàng kể chuyện về Bác Hồ.',
  },
  {
    id: 'nam-hao-hung',
    name: 'Nam Minh — Hào hùng',
    shortLabel: 'Nam khí thế',
    gender: 'Nam',
    style: 'Giọng Nam khỏe khoắn, dứt khoát — Giàu khí thế người chiến sĩ',
    engine: 'edge',
    edgeVoice: 'vi-VN-NamMinhNeural',
    pitch: '+0Hz',
    rate: '+8%',
    fallbackAudio: {
      preservesPitch: false,
      pitchRate: 0.87,
      bassDb: 5.5,
      presenceDb: 3.5,
      trebleDb: -1,
    },
    sampleText:
      'Chào đồng chí! Nhiệm vụ nào cũng hoàn thành, khó khăn nào cũng vượt qua, kẻ thù nào cũng đánh thắng!',
  },
  {
    id: 'nu-tuoi-sang',
    name: 'Hoài My — Tươi sáng',
    shortLabel: 'Nữ trong trẻo',
    gender: 'Nữ',
    style: 'Giọng Nữ trong trẻo, trẻ trung — Hợp ôn tập & nghe Trợ Lý AI',
    engine: 'edge',
    edgeVoice: 'vi-VN-HoaiMyNeural',
    pitch: '+12Hz',
    rate: '+5%',
    fallbackAudio: {
      preservesPitch: false,
      pitchRate: 1.09,
      bassDb: -2,
      presenceDb: 2.5,
      trebleDb: 4,
    },
    sampleText:
      'Chào đồng chí! Giọng đọc Hoài My tươi sáng sẵn sàng hỗ trợ đồng chí học tập mỗi ngày.',
  },
  {
    id: 'google-vi',
    name: 'Phát thanh viên Tiếng Việt',
    shortLabel: 'Chuẩn phát thanh',
    gender: 'Nữ',
    style: 'Rõ chữ, ổn định cao — Giọng đọc phát thanh chuẩn tiếng Việt',
    engine: 'google',
    fallbackAudio: {
      preservesPitch: true,
      pitchRate: 1.0,
      bassDb: 0,
      presenceDb: 1.5,
      trebleDb: 1,
    },
    sampleText:
      'Chào đồng chí! Đây là giọng đọc phát thanh tiếng Việt của Sổ Tay Chiến Sĩ Học Tập Bác Hồ.',
  },
];

export const DEFAULT_VOICE_ID = 'nam-trang-trong';

export function getVoiceById(id) {
  return VIETNAMESE_VOICES.find((v) => v.id === id) || VIETNAMESE_VOICES[0];
}
