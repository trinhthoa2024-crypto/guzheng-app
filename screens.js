/* Screens + router */
(() => {
'use strict';
const { $, $$, t, L, esc } = GZ;

GZ.addI18n({
  appName: 'Guzheng Practice',
  streak: '{n}-day streak', xp: '{n} XP', free: 'Free', pro: 'Pro',
  lessonN: 'Lesson {n}', notes: 'Notes', sequence: 'Notes to play',
  startPractice: 'Start practice', playDemo: '▶ Play demo', stopDemo: '■ Stop',
  videoSoon: 'Video coming soon',
  lockedMsg: 'Pass the previous lesson with 85+ to unlock this one.',
  proTitle: 'Unlock Pro', proB1: 'All Basic & Advanced lessons', proB2: 'Full songs with AI grading', proB3: 'Detailed progress reports',
  proTrial: 'Unlock trial (Demo)', close: 'Close',
  comingSoon: 'This lesson is still being prepared.',
  practiceTitle: 'Practice',
  practiceSoon: 'Guided practice and recording come in the next step. For now, preview the grading screen with a sample result.',
  demoPass: 'Sample result: pass', demoFail: 'Sample result: not yet',
  demoBadge: 'Sample result (demo)', passed: 'Passed', notYet: 'Not yet', feedback: 'Feedback',
  fbOk: 'Correct · string {s} ({j})',
  fbWrong: 'Wrong note: you played {got}, should be string {s} ({j})',
  fbMiss: 'Missing note #{k} (string {s})',
  extraNotes: '{n} extra note(s) played',
  unlockNext: 'Unlock next lesson', practiceAgain: 'Practice again', backHome: 'Back to roadmap',
  xpGained: '+{n} XP',
  tPass: 'Excellent! You are ready for the next lesson.',
  tFail: 'Almost there! Check the notes below, practise slowly, then try again.',
  tDone: 'You finished the Beginner course! 🎉',
  tLesson: 'Watch the demo first, then press “Start practice”!',
  records: 'Progress', statStreak: 'Day streak', statXp: 'Total XP', statDone: 'Lessons passed',
  noAttempts: 'No attempts yet. Start with Lesson 1!',
  settings: 'Settings', language: 'Language', data: 'Data',
  resetProgress: 'Reset progress', resetConfirm: 'Delete all progress (scores, XP, streak)?',
  aboutText: 'Self-study guzheng app · prototype',
  stringN: 'string {s} ({j})',
}, {
  appName: 'Tự học Guzheng',
  streak: 'Chuỗi {n} ngày', xp: '{n} XP', free: 'Miễn phí', pro: 'Pro',
  lessonN: 'Bài {n}', notes: 'Ghi chú', sequence: 'Các nốt cần đánh',
  startPractice: 'Bắt đầu luyện', playDemo: '▶ Nghe mẫu', stopDemo: '■ Dừng',
  videoSoon: 'Video sẽ có sau',
  lockedMsg: 'Hoàn thành bài trước với từ 85 điểm để mở bài này.',
  proTitle: 'Mở khoá Pro', proB1: 'Toàn bộ bài khoá Cơ bản và Nâng cao', proB2: 'Bản nhạc hoàn chỉnh có AI chấm điểm', proB3: 'Báo cáo tiến độ chi tiết',
  proTrial: 'Mở khoá dùng thử (Demo)', close: 'Đóng',
  comingSoon: 'Bài này đang được soạn.',
  practiceTitle: 'Luyện tập',
  practiceSoon: 'Màn luyện tập và thu âm sẽ làm ở bước sau. Bây giờ bạn có thể xem trước màn chấm điểm với kết quả mẫu.',
  demoPass: 'Kết quả mẫu: đạt', demoFail: 'Kết quả mẫu: chưa đạt',
  demoBadge: 'Kết quả mẫu (demo)', passed: 'Đạt', notYet: 'Chưa đạt', feedback: 'Nhận xét',
  fbOk: 'Chuẩn · dây {s} ({j})',
  fbWrong: 'Sai nốt: bạn đánh {got}, đúng là dây {s} ({j})',
  fbMiss: 'Thiếu nốt thứ {k} (dây {s})',
  extraNotes: 'Đánh thừa {n} nốt',
  unlockNext: 'Mở khoá bài tiếp theo', practiceAgain: 'Luyện tập lại', backHome: 'Về lộ trình',
  xpGained: '+{n} XP',
  tPass: 'Tuyệt lắm! Bạn đã sẵn sàng cho bài tiếp theo.',
  tFail: 'Gần được rồi! Xem các nốt bên dưới, tập chậm lại rồi thử lại nhé.',
  tDone: 'Bạn đã hoàn thành khoá Sơ cấp! 🎉',
  tLesson: 'Nghe mẫu trước, rồi bấm “Bắt đầu luyện” nhé!',
  records: 'Tiến độ', statStreak: 'Ngày liên tiếp', statXp: 'Tổng XP', statDone: 'Bài đã qua',
  noAttempts: 'Chưa có bài nào. Bắt đầu từ Bài 1 nhé!',
  settings: 'Cài đặt', language: 'Ngôn ngữ', data: 'Dữ liệu',
  resetProgress: 'Xoá tiến độ', resetConfirm: 'Xoá toàn bộ tiến độ (điểm, XP, chuỗi ngày)?',
  aboutText: 'App tự học guzheng · bản thử',
  stringN: 'dây {s} ({j})',
});

const P = () => GZ.progress;
const fingerShort = (f) => L(GZ.FINGERS[f].name).split(' · ')[0];
const lessonTitle = (l) => `${t('lessonN', { n: l.n })}: ${L(l.title)}`;
const ICON = {
  lock: '<svg class="ic" viewBox="0 0 24 24"><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/><rect x="5" y="11" width="14" height="10" rx="2" fill="currentColor"/></svg>',
  check: '<svg class="ic" viewBox="0 0 24 24"><path d="M5 12l5 5 9-10"/></svg>',
  back: '<svg class="ic" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>',
};
const backBtn = (to) => `<a class="back" href="${to}" aria-label="Back">${ICON.back}</a>`;

/* ---------- toast & modal ---------- */
let toastTimer;
function toast(msg) {
  let el = $('#toast');
  if (!el) { el = document.createElement('div'); el.id = 'toast'; document.body.appendChild(el); }
  el.textContent = msg; el.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}
function modal(html) {
  const m = $('#modal');
  m.innerHTML = `<div class="sheet">${html}</div>`;
  m.hidden = false;
  m.onclick = (e) => { if (e.target === m || e.target.closest('[data-close]')) m.hidden = true; };
}
function proModal() {
  modal(`
    <div class="pro-head">${GZ.teacher('cheer')}<h2>${t('proTitle')}</h2></div>
    <ul class="benefits">${['proB1', 'proB2', 'proB3'].map((k) => `<li>${ICON.check}${t(k)}</li>`).join('')}</ul>
    <button class="btn primary big" id="pro-trial">${t('proTrial')}</button>
    <button class="btn ghost full" data-close>${t('close')}</button>`);
  $('#pro-trial').onclick = () => { P().pro = true; GZ.saveProgress(); $('#modal').hidden = true; route(); };
}

/* ---------- HOME ---------- */
let course = GZ.store.get('course', 'beginner');
const XS = [50, 32, 64, 38, 66, 34, 60, 30, 62, 46];
function renderHome() {
  const v = $('#view-home');
  const lessons = GZ.LESSONS.filter((l) => l.course === course);
  const H = lessons.length * 86 + 50;
  const pts = lessons.map((_, i) => ({ x: XS[i % XS.length], y: H - 40 - i * 86 }));
  let pathDone = '', pathTodo = '';
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], my = (a.y + b.y) / 2;
    const seg = `M${a.x} ${a.y} C${a.x} ${my} ${b.x} ${my} ${b.x} ${b.y} `;
    if ((P().best[lessons[i].id] ?? 0) >= 85) pathDone += seg; else pathTodo += seg;
  }
  const nodes = lessons.map((l, i) => {
    const done = (P().best[l.id] ?? 0) >= 85;
    const open = GZ.isUnlocked(l);
    const st = done ? 'done' : open ? 'current' : 'locked';
    const icon = done ? `<span class="nd-ic ok">${ICON.check}</span>` : !open ? `<span class="nd-ic">${ICON.lock}</span>` : '';
    return `<button class="node ${st}" data-id="${l.id}" style="left:${pts[i].x}%;top:${pts[i].y}px">${icon}<span>${esc(lessonTitle(l))}</span></button>`;
  }).join('');

  v.innerHTML = `
    <header class="home-top">
      <div class="streak"><span class="fire">🔥</span><b>${t('streak', { n: GZ.currentStreak() })}</b></div>
      <div class="xp-pill"><span class="coin">★</span>${t('xp', { n: P().xp })}</div>
    </header>
    <main class="home-main">
      <div class="courses">
        ${GZ.COURSES.map((c) => `
          <button class="course ${c.id === course ? 'active' : ''} ${c.pro ? 'is-pro' : 'is-free'}" data-course="${c.id}">
            ${c.pro && !P().pro ? `<span class="c-lock">${ICON.lock}</span>` : ''}
            <b>${L(c.name)}</b><small>${c.pro ? t('pro') : t('free')}</small>
          </button>`).join('')}
      </div>
      <div class="roadmap" style="height:${H}px">
        <svg viewBox="0 0 100 ${H}" preserveAspectRatio="none" aria-hidden="true">
          <path d="${pathTodo}" class="p-todo"/><path d="${pathDone}" class="p-done"/>
        </svg>
        ${nodes}
      </div>
    </main>`;

  $$('.course', v).forEach((b) => b.onclick = () => {
    const c = GZ.COURSES.find((x) => x.id === b.dataset.course);
    if (c.pro && !P().pro) { proModal(); return; }
    course = c.id; GZ.store.set('course', course); renderHome();
  });
  $$('.node', v).forEach((b) => b.onclick = () => {
    const l = GZ.lessonById(b.dataset.id);
    if (!GZ.isUnlocked(l)) { l.pro ? proModal() : toast(t('lockedMsg')); return; }
    location.hash = '#/lesson/' + l.id;
  });
  // scroll so the current lesson is visible
  const cur = $('.node.current', v);
  if (cur) requestAnimationFrame(() => cur.scrollIntoView({ block: 'center' }));
}

/* ---------- LESSON ---------- */
let demo = { timers: [], playing: false, speed: 1 };
function stopDemo() {
  demo.timers.forEach(clearTimeout); demo.timers = []; demo.playing = false;
  $$('.chip.on').forEach((c) => c.classList.remove('on'));
  const b = $('#demo-btn'); if (b) b.textContent = t('playDemo');
}
function playNote(e, durSec) {
  const ac = GZ.audio(); const now = ac.currentTime;
  const n = e.note;
  if (n.gliss) n.gliss.forEach((s, k) => GZ.pluck(GZ.freqOf(GZ.byNum(s)), now + k * 0.045, 0.9, 0.25));
  const start = now + (n.gliss ? n.gliss.length * 0.045 : 0);
  if (n.rep) {
    for (let k = 0; k < n.rep; k++) GZ.pluck(GZ.midiFreq(e.midi), start + (k * durSec) / n.rep, 0.6, 0.3);
  } else {
    GZ.pluck(GZ.midiFreq(e.midi), start);
  }
}
function playDemo(lesson) {
  if (demo.playing) { stopDemo(); return; }
  GZ.audio();
  const exp = GZ.expand(lesson);
  demo.playing = true;
  $('#demo-btn').textContent = t('stopDemo');
  const chips = $$('.chip');
  exp.forEach((e) => {
    demo.timers.push(setTimeout(() => {
      chips.forEach((c) => c.classList.toggle('on', Number(c.dataset.i) === e.i));
      playNote(e, e.dur / demo.speed);
    }, (e.t / demo.speed) * 1000 + 80));
  });
  const last = exp[exp.length - 1];
  demo.timers.push(setTimeout(stopDemo, ((last.t + last.dur) / demo.speed) * 1000 + 300));
}
function chipHTML(e) {
  const n = e.note, F = GZ.FINGERS[e.f];
  const extra = n.gliss ? `<em>↘${n.gliss[0]}–${n.gliss[n.gliss.length - 1]}</em>` : n.rep ? `<em>×${n.rep}</em>` : n.press ? `<em>↑${n.press === 1 ? '½' : '1'}</em>` : '';
  const beats = (n.b || 1) > 1 ? `<span class="hold">${'—'.repeat((n.b || 1) - 1)}</span>` : '';
  return `<div class="chip" data-i="${e.i}">
    <div class="chip-note">${GZ.jianpuHTML(e.j, e.octOff)}${beats}</div>
    <div class="chip-str">${e.num}${extra}</div>
    <div class="chip-f" style="background:${F.color}">${esc(fingerShort(e.f))}</div>
  </div>`;
}
function renderLesson(id) {
  const l = GZ.lessonById(id);
  if (!l || !GZ.isUnlocked(l)) { location.hash = '#/home'; return; }
  const v = $('#view-lesson');
  const exp = GZ.expand(l);
  const usedFingers = [...new Set(l.notes.map((x) => x.f))];
  v.innerHTML = `
    <header class="bar">${backBtn('#/home')}<h1>${esc(t('lessonN', { n: l.n }))}</h1></header>
    <div class="video">
      <div class="video-art" aria-hidden="true">${Array.from({ length: 13 }, (_, i) => `<i style="left:${8 + i * 7}%"></i>`).join('')}</div>
      <div class="play-dis">${ICON.play}</div>
      <span class="video-note">${t('videoSoon')}</span>
    </div>
    <main class="lesson-main">
      <h2>${esc(lessonTitle(l))}</h2>
      ${l.notes.length ? `
        <h3>${t('notes')}</h3>
        <ul class="tips">${L(l.tips).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
        <h3>${t('sequence')}</h3>
        <div class="legend">${usedFingers.map((f) => `<span><i style="background:${GZ.FINGERS[f].color}"></i>${esc(L(GZ.FINGERS[f].name))}</span>`).join('')}</div>
        <div class="seq">${exp.map(chipHTML).join('')}</div>
        <div class="demo-row">
          <button class="btn ghost" id="demo-btn">${t('playDemo')}</button>
          <div class="segs speed">${[0.5, 0.75, 1].map((s) => `<button data-speed="${s}" class="${s === demo.speed ? 'active' : ''}">${s}x</button>`).join('')}</div>
        </div>
        ${GZ.teacherBlock('happy', t('tLesson'), 'small')}
        <a class="btn primary big" href="#/practice/${l.id}">${t('startPractice')}</a>
      ` : `<p class="muted">${t('comingSoon')}</p>`}
    </main>`;
  const db = $('#demo-btn');
  if (db) db.onclick = () => playDemo(l);
  $$('[data-speed]', v).forEach((b) => b.onclick = () => {
    demo.speed = Number(b.dataset.speed);
    $$('[data-speed]', v).forEach((x) => x.classList.toggle('active', x === b));
    if (demo.playing) { stopDemo(); playDemo(l); }
  });
}

/* ---------- PRACTICE (placeholder until step 3) ---------- */
function simulateEvents(lesson, pass) {
  const exp = GZ.expand(lesson);
  let ev = exp.map((e) => ({ t: e.t + 1.4 + (Math.random() - 0.5) * 0.1, midi: e.midi }));
  if (!pass) {
    const k = Math.min(1, exp.length - 1);
    const s = exp[k].num < 21 ? exp[k].num + 1 : exp[k].num - 1;
    ev[k] = { ...ev[k], midi: GZ.byNum(s).midi };                    // one wrong note
    if (exp.length > 3) ev = ev.filter((_, i) => i !== exp.length - 2); // one missing note
  }
  return ev;
}
function renderPractice(id) {
  const l = GZ.lessonById(id);
  if (!l || !GZ.isUnlocked(l)) { location.hash = '#/home'; return; }
  $('#view-practice').innerHTML = `
    <header class="bar">${backBtn('#/lesson/' + l.id)}<h1>${t('practiceTitle')}</h1></header>
    <main class="practice-main">
      <h2>${esc(lessonTitle(l))}</h2>
      ${GZ.teacherBlock('cheer', t('practiceSoon'), 'big')}
      <button class="btn primary big" data-demo="pass">${t('demoPass')}</button>
      <button class="btn ghost full" data-demo="fail">${t('demoFail')}</button>
    </main>`;
  $$('[data-demo]').forEach((b) => b.onclick = () => {
    const res = GZ.grade(l, simulateEvents(l, b.dataset.demo === 'pass'));
    const xp = GZ.recordAttempt(l, res.score);
    GZ.lastResult = { id: l.id, res, xp, demo: true };
    location.hash = '#/result/' + l.id;
  });
}

/* ---------- RESULT ---------- */
function describeGot(midi) {
  const s = GZ.stringOfMidi(midi);
  return s ? t('stringN', { s: s.num, j: s.jianpu }) : GZ.midiName(midi);
}
function renderResult(id) {
  const r = GZ.lastResult;
  const l = GZ.lessonById(id);
  if (!r || !l || r.id !== l.id) { location.hash = '#/lesson/' + id; return; }
  const { res } = r;
  const C = 2 * Math.PI * 52;
  const next = GZ.LESSONS.find((x) => x.course === l.course && x.n === l.n + 1);
  const lastOfCourse = !next;
  const items = res.items.map((x) => {
    const e = x.exp;
    const txt = x.status === 'ok' ? t('fbOk', { s: e.num, j: e.j })
      : x.status === 'wrong' ? t('fbWrong', { got: describeGot(x.got), s: e.num, j: e.j })
      : t('fbMiss', { k: e.i + 1, s: e.num });
    return `<li class="${x.status}"><time>${GZ.fmtTime(x.t)}</time><span>${esc(txt)}</span></li>`;
  }).join('');

  $('#view-result').innerHTML = `
    <header class="res-top">
      ${backBtn('#/lesson/' + l.id)}
      <div class="ring">
        <svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" class="r-bg"/>
          <circle cx="60" cy="60" r="52" class="r-fg ${res.passed ? '' : 'fail'}" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - res.score / 100)}"/></svg>
        <div class="ring-txt"><b>${res.score}</b><span>/100</span><em>${res.passed ? t('passed') : t('notYet')}</em></div>
      </div>
      ${r.xp ? `<div class="xp-gain">${t('xpGained', { n: r.xp })}</div>` : ''}
    </header>
    <main class="result-main">
      ${r.demo ? `<div class="demo-badge">${t('demoBadge')}</div>` : ''}
      ${GZ.teacherBlock(res.passed ? 'cheer' : 'oops', res.passed ? (lastOfCourse ? t('tDone') : t('tPass')) : t('tFail'), 'small')}
      <h3>${t('feedback')}</h3>
      <ol class="timeline">${items}</ol>
      ${res.extras ? `<p class="muted">${t('extraNotes', { n: res.extras })}</p>` : ''}
      ${res.passed
        ? (next ? `<a class="btn primary big" href="#/lesson/${next.id}">${t('unlockNext')}</a>` : '')
        : `<a class="btn primary big danger" href="#/practice/${l.id}">${t('practiceAgain')}</a>`}
      <a class="btn ghost full" href="#/home">${t('backHome')}</a>
    </main>`;
}

/* ---------- RECORDS ---------- */
function renderRecords() {
  const beg = GZ.LESSONS.filter((l) => l.course === 'beginner');
  const passed = beg.filter((l) => (P().best[l.id] ?? 0) >= 85).length;
  const tried = beg.filter((l) => P().best[l.id] != null);
  $('#view-records').innerHTML = `
    <header class="bar"><h1>${t('records')}</h1></header>
    <main>
      <div class="stats">
        <div class="stat"><span>🔥</span><b>${GZ.currentStreak()}</b><small>${t('statStreak')}</small></div>
        <div class="stat"><span>★</span><b>${P().xp}</b><small>${t('statXp')}</small></div>
        <div class="stat"><span>✓</span><b>${passed}/${beg.length}</b><small>${t('statDone')}</small></div>
      </div>
      <div class="card">
        ${tried.length ? tried.map((l) => {
          const s = P().best[l.id];
          return `<a class="rec" href="#/lesson/${l.id}"><span>${esc(lessonTitle(l))}</span>
            <div class="rec-bar"><i class="${s >= 85 ? 'ok' : ''}" style="width:${s}%"></i></div><b>${s}</b></a>`;
        }).join('') : `<p class="muted">${t('noAttempts')}</p>`}
      </div>
    </main>`;
}

/* ---------- SETTINGS ---------- */
function renderSettings() {
  $('#view-settings').innerHTML = `
    <header class="bar"><h1>${t('settings')}</h1></header>
    <main>
      <div class="card">
        <div class="field"><span>${t('language')}</span>
          <div class="segs">${[['en', 'English'], ['vi', 'Tiếng Việt']].map(([k, n]) => `<button data-lang="${k}" class="${GZ.lang === k ? 'active' : ''}">${n}</button>`).join('')}</div>
        </div>
      </div>
      <div class="card">
        <div class="field"><span>${t('data')}</span><button class="btn ghost" id="reset">${t('resetProgress')}</button></div>
      </div>
      <p class="muted center">${t('aboutText')}</p>
    </main>`;
  $$('#view-settings [data-lang]').forEach((b) => b.onclick = () => GZ.setLang(b.dataset.lang));
  $('#reset').onclick = () => {
    if (!confirm(t('resetConfirm'))) return;
    GZ.progress = { best: {}, xp: 0, streak: 0, lastDay: null, pro: false };
    GZ.saveProgress(); toast('✓');
  };
}

/* ---------- ROUTER ---------- */
const R = { home: renderHome, lesson: renderLesson, practice: renderPractice, result: renderResult, tools: () => {}, records: renderRecords, settings: renderSettings };
const MAIN = ['home', 'tools', 'records', 'settings'];
let lastRoute = null;
function route() {
  const [name, arg] = location.hash.replace(/^#\/?/, '').split('/');
  const r = R[name] ? name : 'home';
  if (r !== 'tools') GZ.tools.stopTuner();
  stopDemo();
  $$('.view').forEach((v) => v.classList.toggle('active', v.id === 'view-' + r));
  $('#tabs').hidden = !MAIN.includes(r);
  $$('#tabs button').forEach((b) => b.classList.toggle('active', b.dataset.route === r));
  R[r](arg);
  const key = location.hash;
  if (key !== lastRoute && r !== 'home') window.scrollTo(0, 0);
  lastRoute = key;
}
$$('#tabs button').forEach((b) => b.onclick = () => { location.hash = '#/' + b.dataset.route; });
window.addEventListener('hashchange', route);
GZ.onLang(route);
GZ.applyStatic();
route();
})();
