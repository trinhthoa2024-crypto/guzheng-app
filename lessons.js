/* Lesson data.
   note: { s: string number (1 = highest … 21 = lowest), f: finger/technique,
           b: beats (default 1), press: semitones raised by the left hand,
           j: jianpu override, gliss: strings swept before the target, rep: repeats (tremolo) } */
(() => {
'use strict';
const T = 'tuo', M = 'mo', G = 'gou';
const n = (s, f, extra) => ({ s, f, ...extra });

const BEGINNER = [
  {
    title: { en: 'Meet the marker strings', vi: 'Làm quen 4 dây mốc' },
    bpm: 40,
    tips: {
      en: ['Find the 4 green strings: 3, 8, 13, 18. They are all 5 (A).', 'Pluck outward with the thumb (Tuo), from high to low.', 'Let each string ring fully before the next.'],
      vi: ['Tìm 4 dây xanh: 3, 8, 13, 18. Cả 4 dây đều là nốt 5 (La).', 'Gảy ra ngoài bằng ngón cái (Thác), từ cao xuống trầm.', 'Để dây ngân hết rồi mới gảy dây tiếp theo.'],
    },
    notes: [n(3, T), n(8, T), n(13, T), n(18, T)],
  },
  {
    title: { en: 'Reading jianpu · Thumb', vi: 'Đọc nhạc số · Ngón cái' },
    bpm: 60,
    tips: {
      en: ['Jianpu numbers: 1 2 3 5 6 = D E F# A B.', 'Play the middle-octave scale up, then back down.', 'Keep the thumb relaxed and pluck with the nail tip.'],
      vi: ['Nhạc số: 1 2 3 5 6 = Rê Mi Fa# La Si.', 'Đánh thang âm quãng giữa đi lên rồi đi xuống.', 'Giữ ngón cái thả lỏng, gảy bằng đầu móng.'],
    },
    notes: [11, 10, 9, 8, 7, 8, 9, 10, 11].map((s) => n(s, T)),
  },
  {
    title: { en: 'Index finger (Mo)', vi: 'Ngón trỏ (Mạt)' },
    bpm: 60,
    tips: {
      en: ['Mo plucks inward, toward your palm.', 'Play from string 6 down to string 11.', 'Keep every note at the same volume and tempo.'],
      vi: ['Mạt gảy hướng vào trong lòng bàn tay.', 'Đánh từ dây 6 xuống dây 11.', 'Giữ các nốt đều nhau về độ to và nhịp.'],
    },
    notes: [6, 7, 8, 9, 10, 11].map((s) => n(s, M)),
  },
  {
    title: { en: 'Thumb–index alternation', vi: 'Luân phiên Thác – Mạt' },
    bpm: 72,
    tips: {
      en: ['Play each string twice: thumb out, then index in.', 'Aim for two equal notes.', 'Start slowly, then speed up.'],
      vi: ['Mỗi dây đánh 2 lần: ngón cái gảy ra, ngón trỏ gảy vào.', 'Cố gắng để hai nốt đều nhau.', 'Tập chậm trước rồi mới tăng tốc.'],
    },
    notes: [8, 9, 10, 11].flatMap((s) => [n(s, T), n(s, M)]),
  },
  {
    title: { en: 'Middle finger (Gou) & octaves', vi: 'Ngón giữa (Câu) & quãng 8' },
    bpm: 60,
    tips: {
      en: ['Gou: the middle finger plucks the low note inward.', 'Then the thumb plays the same note one octave higher.', 'This prepares you for Da Cuo (both notes together).'],
      vi: ['Câu: ngón giữa gảy nốt trầm hướng vào trong.', 'Sau đó ngón cái gảy cùng nốt đó, cao hơn một quãng 8.', 'Bài này chuẩn bị cho Đại toát (gảy 2 nốt cùng lúc).'],
    },
    notes: [[11, 6], [10, 5], [9, 4], [8, 3]].flatMap(([lo, hi]) => [n(lo, G), n(hi, T)]),
  },
  {
    title: { en: 'Piece 1: Twinkle, Twinkle', vi: 'Tiểu phẩm 1: Sao nhỏ lấp lánh' },
    bpm: 80,
    tips: {
      en: ['Simplified: the pentatonic guzheng has no 4 (G), so “4 4” is skipped.', 'Alternate thumb and index.', 'Hold the long notes for 2 beats.'],
      vi: ['Bản rút gọn: đàn ngũ cung không có nốt 4 (Sol) nên bỏ “4 4”.', 'Luân phiên ngón cái và ngón trỏ.', 'Giữ các nốt dài đủ 2 phách.'],
    },
    notes: [
      n(11, T), n(11, M), n(8, T), n(8, M), n(7, T), n(7, M), n(8, T, { b: 2 }),
      n(9, T), n(9, M), n(10, T), n(10, M), n(11, T, { b: 2 }),
    ],
  },
  {
    title: { en: 'Glissando (Hua zhi)', vi: 'Vuốt dây (Hoa chỉ)' },
    bpm: 50,
    tips: {
      en: ['Sweep the thumb quickly across several strings.', 'Land clearly on the target note. Only that note is graded.', 'Sweep 4→7 landing on 8, then 6→10 landing on 11.'],
      vi: ['Vuốt nhanh ngón cái qua nhiều dây.', 'Dừng rõ ở nốt đích. Chỉ nốt đích được chấm điểm.', 'Vuốt 4→7 dừng ở dây 8, rồi vuốt 6→10 dừng ở dây 11.'],
    },
    notes: [
      n(8, 'hua', { b: 2, gliss: [4, 5, 6, 7] }), n(11, 'hua', { b: 2, gliss: [6, 7, 8, 9, 10] }),
      n(8, 'hua', { b: 2, gliss: [4, 5, 6, 7] }), n(11, 'hua', { b: 2, gliss: [6, 7, 8, 9, 10] }),
    ],
  },
  {
    title: { en: 'Left-hand press: 4 and 7', vi: 'Tay trái nhấn tạo nốt 4 và 7' },
    bpm: 50,
    tips: {
      en: ['Pluck string 9 (3), then press it left of the bridge to raise it a semitone → 4 (G4).', 'Pluck string 7 (6), then press it a whole tone → 7 (C#5).', 'Listen and adjust the pressure until the pitch matches.'],
      vi: ['Gảy dây 9 (3), rồi nhấn phía trái nhạn đàn để nâng nửa cung → 4 (Sol, G4).', 'Gảy dây 7 (6), rồi nhấn nâng một cung → 7 (Đô#, C#5).', 'Vừa nghe vừa chỉnh lực nhấn cho đúng cao độ.'],
    },
    notes: [
      n(9, T, { b: 2 }), n(9, T, { b: 2, press: 1, j: '4' }),
      n(7, T, { b: 2 }), n(7, T, { b: 2, press: 2, j: '7' }),
    ],
  },
  {
    title: { en: 'Slow tremolo (Yao zhi)', vi: 'Ve nốt chậm (Diêu chỉ)' },
    bpm: 60,
    tips: {
      en: ['Rock the wrist so the thumb plucks out and in evenly.', '8 even notes on string 8, then 8 on string 11.', 'Graded on the right pitch ringing, not on counting notes.'],
      vi: ['Lắc cổ tay để ngón cái gảy ra, gảy vào đều nhau.', '8 nốt đều trên dây 8, rồi 8 nốt trên dây 11.', 'Chấm theo cao độ đúng, không đếm từng nốt.'],
    },
    notes: [n(8, 'yao', { b: 4, rep: 8 }), n(11, 'yao', { b: 4, rep: 8 })],
  },
  {
    title: { en: 'Beginner graduation piece', vi: 'Bài tốt nghiệp sơ cấp' },
    bpm: 66,
    tips: {
      en: ['Combines everything: glissando opening, thumb & index, tremolo ending.', 'An original pentatonic melody.', 'Score 85+ to complete the Beginner course.'],
      vi: ['Tổng hợp: mở đầu bằng vuốt dây, ngón cái và trỏ, kết bằng ve nốt.', 'Giai điệu ngũ cung soạn riêng cho bài này.', 'Đạt từ 85 điểm để hoàn thành khoá Sơ cấp.'],
    },
    notes: [
      n(8, 'hua', { gliss: [4, 5, 6, 7] }), n(7, M), n(6, T), n(7, M), n(8, T, { b: 2 }),
      n(9, T), n(8, M), n(10, T), n(11, 'yao', { b: 4, rep: 8 }),
    ],
  },
];

const BASIC = [
  { en: 'Two hands together', vi: 'Phối hợp hai tay' },
  { en: 'Left-hand patterns', vi: 'Các mẫu đệm tay trái' },
  { en: 'Da Cuo octaves', vi: 'Đại toát (quãng 8 cùng lúc)' },
  { en: 'Full piece 1', vi: 'Bản nhạc hoàn chỉnh 1' },
  { en: 'Full piece 2', vi: 'Bản nhạc hoàn chỉnh 2' },
];
const ADVANCED = [
  { en: 'Vibrato (Rou xian)', vi: 'Rung dây (Nhu huyền)' },
  { en: 'Fast tremolo', vi: 'Ve nốt nhanh' },
  { en: 'Arpeggios', vi: 'Rải hợp âm' },
  { en: 'Expressive bends', vi: 'Nhấn luyến biểu cảm' },
  { en: 'Concert piece', vi: 'Tác phẩm biểu diễn' },
];

const lessons = [
  ...BEGINNER.map((l, i) => ({ ...l, id: i + 1, n: i + 1, course: 'beginner' })),
  ...BASIC.map((title, i) => ({ id: 101 + i, n: i + 1, course: 'basic', title, pro: true, notes: [], bpm: 60, tips: { en: [], vi: [] } })),
  ...ADVANCED.map((title, i) => ({ id: 201 + i, n: i + 1, course: 'advanced', title, pro: true, notes: [], bpm: 60, tips: { en: [], vi: [] } })),
];
GZ.LESSONS = lessons;
GZ.lessonById = (id) => lessons.find((l) => l.id === Number(id));
GZ.COURSES = [
  { id: 'beginner', name: { en: 'Beginner', vi: 'Sơ cấp' }, pro: false },
  { id: 'basic', name: { en: 'Basic', vi: 'Cơ bản' }, pro: true },
  { id: 'advanced', name: { en: 'Advanced', vi: 'Nâng cao' }, pro: true },
];
})();
