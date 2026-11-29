/* Screen 3: guided practice with the virtual teacher
   Screen 4: recording & submission
   Input: real microphone, or on-screen strings ("virtual mode") for testing without a guzheng. */
(() => {
'use strict';
const { $, $$, t, esc } = GZ;
const ui = () => GZ.ui;

GZ.addI18n({
  practiceTitle: 'Practice with teacher', recordTitle: 'Record & submit',
  micOn: '🎤 Turn on mic', micOff: '🎤 Mic on — tap to turn off',
  pressMode: 'Left hand pressing',
  hearNote: '🔊 Hear this note', restart: '↺ Start over',
  goRecord: '🎤 Record & submit (real guzheng needed)', goNote: 'Touching the screen is only for practice. Submissions are recorded with the mic on a real guzheng.',
  sPluck: 'String {s} · {f}!',
  sHua: 'Sweep strings {a}→{b}, land on string {s}!',
  sYao: 'Tremolo on string {s} · Yao zhi!',
  sPress: 'Pluck string {s} and press up to {j}!',
  sGood: 'Correct! 👍',
  sWrong: 'That was {got}. Pluck string {s}!',
  sDone: 'Well done! Now get your real guzheng and record to submit.',
  sStartMic: 'Turn on the mic, or pluck on screen to start.',
  micErr: "Can't use the microphone. You can still practise by touching the strings.", recNeed: '<b>Submissions need a real guzheng.</b> Put the phone near the instrument, allow the mic, tap the red button and play the whole piece.', recMicErr: 'Submitting needs a real guzheng and the mic. Tap “Allow” when the phone asks for the microphone!', recMicStatus: "Can't use the microphone yet", retryMic: 'Try the mic again',
  recHint: 'Tap the button and play the whole piece',
  recRunning: 'Recording… tap to stop',
  recDone: 'Done! Submit, or record again.',
  submit: 'Submit for grading', rerecord: 'Record again',
  heard: 'Heard', nothingHeard: 'No notes were heard. Please record again.',
  noteCount: 'Notes heard',
  noGuzheng: 'No guzheng? Touch the strings', micTip: 'Have a real guzheng? Tap here so the mic hears you play', recTip: 'Got your guzheng? Tap here, then play the whole piece',
}, {
  practiceTitle: 'Luyện cùng cô giáo', recordTitle: 'Thu âm nộp bài',
  micOn: '🎤 Bật micro', micOff: '🎤 Đang bật micro, chạm để tắt',
  pressMode: 'Tay trái đang nhấn dây',
  hearNote: '🔊 Nghe nốt này', restart: '↺ Tập lại từ đầu',
  goRecord: '🎤 Thu âm nộp bài (cần đàn thật)', goNote: 'Chạm màn hình chỉ để luyện. Nộp bài phải thu bằng micro với đàn thật.',
  sPluck: 'Dây {s} · {f}!',
  sHua: 'Vuốt dây {a}→{b}, dừng ở dây {s}!',
  sYao: 'Ve nốt dây {s} · Diêu chỉ!',
  sPress: 'Gảy dây {s} rồi nhấn lên nốt {j}!',
  sGood: 'Đúng rồi! 👍',
  sWrong: 'Đó là {got}. Hãy gảy dây {s} nhé!',
  sDone: 'Giỏi lắm! Giờ lấy đàn thật ra thu âm nộp bài nhé.',
  sStartMic: 'Bật micro, hoặc gảy thử trên màn hình để bắt đầu.',
  micErr: 'Không dùng được micro. Bạn vẫn có thể luyện bằng cách chạm vào dây.', recNeed: '<b>Bài nộp cần đàn thật.</b> Đặt điện thoại gần đàn, cho phép micro, bấm nút đỏ rồi đánh cả bài.', recMicErr: 'Bài nộp cần đàn thật và micro. Hãy bấm “Cho phép” khi máy hỏi quyền micro nhé!', recMicStatus: 'Chưa dùng được micro', retryMic: 'Thử lại micro',
  recHint: 'Bấm nút rồi đánh cả bài',
  recRunning: 'Đang ghi âm… chạm để dừng',
  recDone: 'Xong! Nộp bài, hoặc ghi lại.',
  submit: 'Nộp bài chấm điểm', rerecord: 'Ghi lại',
  heard: 'Nghe được', nothingHeard: 'Chưa nghe được nốt nào. Hãy ghi lại nhé.',
  noteCount: 'Số nốt',
  noGuzheng: 'Không có đàn: chạm thẳng vào dây', micTip: 'Có đàn thật? Bấm nút này để micro nghe bạn gảy', recTip: 'Có đàn rồi? Bấm nút này rồi đánh cả bài',
});


/* ---------- shared pieces ---------- */
// Strings lie horizontally like a real guzheng seen from the player: string 21 (low) on top, string 1 (high) at the bottom.
// The right-hand column shows string numbers + jianpu; notes travel left → right to the pluck line beside it.
const ROWS = Array.from({ length: 21 }, (_, i) => 21 - i);
const rowTop = (s) => ((21 - s + 0.5) / 21) * 100; // % from top
function boardHTML(exp) {
  const rows = ROWS.map((s) => {
    const st = GZ.byNum(s);
    return `<div class="srow ${st.jianpu === '5' ? 'mk' : ''}" data-s="${s}" style="--bw:${(1.2 + s * 0.06).toFixed(2)}px;--bx:${(8 + ((21 - s) / 20) * 30).toFixed(1)}%"><b class="bridge"></b><i></i></div>`;
  }).join('');
  const notes = exp ? exp.map((e) => {
    const mark = e.note.gliss ? '↕' : e.note.rep ? '≈' : e.note.press ? '↑' : '';
    return `<div class="fnote" data-i="${e.i}" style="top:${rowTop(e.num)}%;background:${GZ.FINGERS[e.f].color}">${GZ.jianpuHTML(e.j, e.octOff)}${mark ? `<em>${mark}</em>` : ''}</div>`;
  }).join('') : '';
  const cells = ROWS.map((s) => {
    const st = GZ.byNum(s);
    return `<div class="cell ${st.jianpu === '5' ? 'mk' : ''}" data-s="${s}"><b>${s}</b>${GZ.jianpuHTML(st.jianpu, st.octOff)}</div>`;
  }).join('');
  return `<div class="board"><div class="gstrings">${rows}${exp ? '<div class="hitline"></div>' : ''}<div class="fnotes">${notes}</div></div><div class="strip">${cells}</div></div>`;
}
// touch a string to pluck it; drag across strings to sweep (glissando)
function attachStrings(board, onPluck) {
  const area = $('.gstrings', board);
  let last = null, y0 = 0, active = false, swiping = false;
  const sAt = (ev) => {
    const r = area.getBoundingClientRect();
    const k = Math.floor(((ev.clientY - r.top) / r.height) * 21);
    return k < 0 || k > 20 ? null : 21 - k;
  };
  area.onpointerdown = (ev) => {
    ev.preventDefault(); active = true; swiping = false; y0 = ev.clientY;
    try { area.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ }
    last = sAt(ev); if (last) onPluck(last);
  };
  area.onpointermove = (ev) => {
    if (!active || last == null) return;
    if (!swiping && Math.abs(ev.clientY - y0) < 10) return; // small wobble of a tap is not a sweep
    swiping = true;
    const s = sAt(ev); if (!s || s === last) return;
    const step = s > last ? 1 : -1;
    for (let x = last + step; x !== s + step; x += step) onPluck(x);
    last = s;
  };
  area.onpointerup = area.onpointercancel = () => { active = false; last = null; };
}
function flashPad(root, s, ok) {
  for (const sel of [`.srow[data-s="${s}"]`, `.cell[data-s="${s}"]`]) {
    const el = $(sel, root); if (!el) continue;
    el.classList.remove('twang', 'twang-bad'); void el.offsetWidth;
    el.classList.add(ok ? 'twang' : 'twang-bad');
    clearTimeout(el._tw); el._tw = setTimeout(() => el.classList.remove('twang', 'twang-bad'), 650);
  }
}
const MIC_SVG = '<svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';

// mic loop driver: feeds the note listener ~30 times per second
function startMicLoop(onNote, onFrame) {
  const listener = GZ.createListener(onNote);
  let raf = 0, last = 0, alive = true;
  const tick = (ts) => {
    if (!alive || !GZ.mic.analyser) return;
    raf = requestAnimationFrame(tick);
    if (ts - last < 30) return; last = ts;
    const info = listener.feed(GZ.mic.read(), GZ.audio().sampleRate, performance.now());
    onFrame && onFrame(info);
  };
  raf = requestAnimationFrame(tick);
  return () => { alive = false; cancelAnimationFrame(raf); };
}

// waveform bars (design style), from mic or from the synthesized output
function startWave(canvas) {
  const c = canvas.getContext('2d'); let raf = 0, alive = true;
  const data = new Float32Array(2048);
  const draw = () => {
    if (!alive) return; raf = requestAnimationFrame(draw);
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (canvas.width !== w * dpr) { canvas.width = w * dpr; canvas.height = h * dpr; }
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
    const an = GZ.mic.analyser || (GZ._out && GZ.outAnalyser);
    const bars = Math.floor(w / 6);
    let src = null;
    if (an) { src = data.subarray(0, an.fftSize > 2048 ? 2048 : an.fftSize); an.getFloatTimeDomainData(src); }
    c.fillStyle = 'rgba(255,255,255,.85)';
    for (let i = 0; i < bars; i++) {
      let a = 0;
      if (src) { const step = Math.floor(src.length / bars); for (let k = 0; k < step; k++) a = Math.max(a, Math.abs(src[i * step + k])); }
      const bh = Math.max(2, Math.min(h, a * h * 2.2));
      c.fillRect(i * 6 + 1, (h - bh) / 2, 3, bh);
    }
  };
  raf = requestAnimationFrame(draw);
  return () => { alive = false; cancelAnimationFrame(raf); };
}

function expectedText(e) {
  const n = e.note;
  if (n.gliss) return t('sHua', { a: n.gliss[0], b: n.gliss[n.gliss.length - 1], s: e.num });
  if (n.rep) return t('sYao', { s: e.num });
  if (n.press) return t('sPress', { s: e.num, j: e.j });
  return t('sPluck', { s: e.num, f: ui().fingerShort(e.f) });
}

/* =================== SCREEN 3: PRACTICE =================== */
let P = null; // practice session
function stopPractice() {
  if (!P) return;
  P.stopMic && P.stopMic(); P.stopWave && P.stopWave();
  clearTimeout(P.timer);
  GZ.mic.stop();
  P = null;
}
GZ.leaveHooks.push(stopPractice);

function renderPractice(id) {
  const l = GZ.lessonById(id);
  if (!l || !GZ.isUnlocked(l) || !l.notes.length) { location.hash = '#/home'; return; }
  stopPractice();
  const exp = GZ.expand(l);
  const hasPress = l.notes.some((n) => n.press);
  const v = $('#view-practice');
  P = { l, exp, idx: 0, press: false, ignoreMidi: null, ignoreUntil: 0, tapUntil: 0, timer: 0, sayT: 0 };
  const showTip = GZ.store.get('micTip', '0') !== '1';

  v.innerHTML = `
    <header class="bar p-bar">${ui().backBtn('#/lesson/' + l.id)}<div class="p-hint" id="p-hint"></div><span class="bar-count" id="p-count"></span><button class="mic-btn mini p-mic" aria-label="mic">${MIC_SVG}</button></header>
    <div class="stage">${boardHTML(exp)}<div class="t-layer" id="p-teacher"></div></div>
    <div class="mic-bar">
      <button class="mic-btn p-mic" aria-label="mic">${MIC_SVG}</button>
      <div class="mic-txt">${t('noGuzheng')}</div>
      <canvas id="p-wave"></canvas>
      ${showTip ? `<div class="tip" id="p-tip">${t('micTip')}</div>` : ''}
    </div>
    <main class="p-controls">
      ${hasPress ? `<label class="field"><span>${t('pressMode')}</span><input type="checkbox" class="toggle" id="p-press"></label>` : ''}
      <div class="row">
        <button class="btn ghost" id="p-hear">${t('hearNote')}</button>
        <button class="btn ghost" id="p-restart">${t('restart')}</button>
      </div>
      <div id="p-go" hidden><a class="btn primary big" href="#/record/${l.id}">${t('goRecord')}</a><div class="go-note">${t('goNote')}</div></div>
    </main>`;

  P.stopWave = startWave($('#p-wave'));
  if (hasPress) $('#p-press').onchange = (e) => { P.press = e.target.checked; };
  $('#p-hear').onclick = () => {
    const e = P.exp[Math.min(P.idx, P.exp.length - 1)];
    ui().playNote(e, e.dur);
    P.ignoreUntil = performance.now() + 1500; // don't let the mic hear the demo
  };
  $('#p-restart').onclick = () => { P.idx = 0; update(); say('idle', expectedText(P.exp[0]), 2500); };
  $$('.p-mic', v).forEach((b) => b.onclick = toggleMic);
  attachStrings($('.board', v), (s) => {
    const cur = P.exp[P.idx];
    const raise = P.press && cur && cur.num === s && cur.note.press ? cur.note.press : 0;
    const midi = GZ.byNum(s).midi + raise;
    GZ.pluck(GZ.midiFreq(midi));
    P.tapUntil = performance.now() + 600; // the mic would hear the on-screen sound
    handle({ midi, s }, true);
  });
  update();
  say('idle', `${expectedText(exp[0])} ${GZ.mic.stream ? '' : t('sStartMic')}`, 3500);
}

async function toggleMic() {
  const btns = $$('.p-mic');
  GZ.store.set('micTip', '1'); const tip = $('#p-tip'); if (tip) tip.remove();
  if (GZ.mic.stream) { P.stopMic && P.stopMic(); GZ.mic.stop(); btns.forEach((b) => b.classList.remove('on')); return; }
  try {
    await GZ.mic.start();
    btns.forEach((b) => b.classList.add('on'));
    P.stopMic = startMicLoop((n) => handle(n, false));
  } catch (e) { ui().toast(t('micErr')); }
}

// the teacher pops up only to praise, remind or cheer, then hides again
function say(mood, text, ms = 1800) {
  const el = $('#p-teacher'); if (!el || !P) return;
  el.innerHTML = `<div class="t-pop ${mood}">${GZ.teacher(mood)}<div class="bubble">${esc(text)}</div></div>`;
  clearTimeout(P.sayT);
  if (ms) P.sayT = setTimeout(() => { const c = $('.t-pop', el); if (c) { c.classList.add('out'); setTimeout(() => c.remove(), 250); } }, ms);
}

function update() {
  if (!P) return;
  const { exp, idx } = P;
  $('#p-count').textContent = `${Math.min(idx + 1, exp.length)}/${exp.length}`;
  $$('.fnote').forEach((el) => {
    const k = Number(el.dataset.i) - idx;
    el.classList.toggle('cur', k === 0);
    el.style.left = k < 0 ? 'calc(var(--hit) + 40px)' : `calc(var(--hit) - ${k * 58}px)`;
    el.style.opacity = k < 0 || k > 5 ? 0 : 1 - k * 0.13;
  });
  const target = idx < exp.length ? exp[idx].num : null;
  $$('.srow, .cell').forEach((p) => p.classList.toggle('target', Number(p.dataset.s) === target));
  const done = idx >= exp.length;
  $('#p-go').hidden = !done;
  $('#p-hint').textContent = done ? t('sDone') : expectedText(exp[idx]);
  if (done) say('cheer', t('sDone'), 0);
}

// a note was heard (mic) or touched on screen
function handle(n, fromPad) {
  if (!P || P.idx >= P.exp.length) return;
  const now = performance.now();
  if (!fromPad && (now < P.ignoreUntil || now < P.tapUntil)) return;
  const cur = P.exp[P.idx];
  const s = n.s ?? (GZ.stringOfMidi(n.midi) || {}).num;
  if (P.ignoreMidi === n.midi && now < P.ignoreUntil) return;          // tremolo repeats / double triggers
  if (cur.note.gliss && cur.note.gliss.some((g) => GZ.byNum(g).midi === n.midi)) { if (s) flashPad(document, s, true); return; } // sweep notes
  if (n.midi === cur.midi) {
    if (s) flashPad(document, s, true);
    P.idx++;
    P.ignoreMidi = n.midi;
    P.ignoreUntil = now + (cur.note.rep ? cur.dur * 1000 : 250);
    if (P.idx < P.exp.length) say('happy', t('sGood'), 1200);
    update();
  } else {
    if (fromPad && cur.note.gliss) return; // on-screen sweeps cross other strings on the way
    if (s) flashPad(document, s, false);
    say('oops', t('sWrong', { got: ui().describeGot(n.midi), s: cur.num }), 2600);
  }
}

/* =================== SCREEN 4: RECORD & SUBMIT =================== */
let Rc = null;
function stopRecordSession() {
  if (!Rc) return;
  Rc.stopMic && Rc.stopMic(); Rc.stopWave && Rc.stopWave();
  cancelAnimationFrame(Rc.timerRaf);
  if (Rc.mr && Rc.mr.state === 'recording') Rc.mr.stop();
  GZ.mic.stop();
  Rc = null;
}
GZ.leaveHooks.push(stopRecordSession);

function renderRecord(id) {
  const l = GZ.lessonById(id);
  if (!l || !GZ.isUnlocked(l) || !l.notes.length) { location.hash = '#/home'; return; }
  stopRecordSession();
  const exp = GZ.expand(l);
  const v = $('#view-record');
  Rc = { l, state: 'idle', events: [], log: [], t0: 0, audioUrl: null };

  v.innerHTML = `
    <header class="bar">${ui().backBtn('#/practice/' + l.id)}<h1>${t('recordTitle')}</h1></header>
    <div class="score-sheet">
      <h2>${esc(ui().lessonTitle(l))}</h2>
      <div class="jp-line">${exp.map((e) => `<span class="jn">${GZ.jianpuHTML(e.j, e.octOff)}${(e.note.b || 1) > 1 ? `<span class="hold">${' –'.repeat((e.note.b || 1) - 1)}</span>` : ''}</span>`).join('')}</div>
    </div>
    <section class="rec-panel">
      <div class="need"><span>🎵</span><div>${t('recNeed')}</div></div>
      <div id="r-teacher"></div>
      <div class="rec-wave"><canvas id="r-wave"></canvas><div class="rec-timer" id="r-timer">00:00</div></div>
      <div class="rec-btn-wrap">${GZ.store.get('recTip', '0') !== '1' ? `<div class="tip up" id="r-tip">${t('recTip')}</div>` : ''}<button class="rec-btn" id="r-btn" aria-label="record">${MIC_SVG}</button></div>
      <div class="rec-status" id="r-status">${t('recHint')}</div>
      <div class="rec-heard" id="r-heard"></div>
      <audio id="r-audio" controls hidden></audio>
      <button class="btn primary big" id="r-retry" hidden>${t('retryMic')}</button>
      <button class="btn primary big" id="r-submit" disabled>${t('submit')}</button>
    </section>`;

  Rc.stopWave = startWave($('#r-wave'));
  $('#r-btn').onclick = () => { GZ.store.set('recTip', '1'); const tp = $('#r-tip'); if (tp) tp.remove(); Rc.state === 'rec' ? stopRec() : startRec(); };
  $('#r-submit').onclick = submit;
  $('#r-retry').onclick = startRec;
}

function addEvent(n) {
  const sec = (n.t - Rc.t0) / 1000;
  if (sec < 0) return;
  Rc.events.push({ t: sec, midi: n.midi });
  const s = n.midi != null ? GZ.stringOfMidi(n.midi) : null;
  Rc.log.push({ timeInSeconds: +sec.toFixed(2), detectedString: s ? s.num : null, frequency: +n.freq.toFixed(1) });
  $('#r-heard').innerHTML = `${t('heard')}: <b>${esc(ui().describeGot(n.midi))}</b> · ${t('noteCount')}: ${Rc.events.length}`;
}

async function startRec() {
  const btn = $('#r-btn');
  Rc.events = []; Rc.log = []; Rc.audioUrl = null;
  $('#r-audio').hidden = true; $('#r-submit').disabled = true; $('#r-heard').textContent = '';
  $('#r-teacher').innerHTML = ''; $('#r-retry').hidden = true; $('#r-submit').hidden = false;
  {
    try { await GZ.mic.start(); } catch (e) { micFailed(); return; }
    Rc.stopMic = startMicLoop(addEvent);
    if (window.MediaRecorder) {
      try {
        const chunks = [];
        Rc.mr = new MediaRecorder(GZ.mic.stream);
        Rc.mr.ondataavailable = (e) => e.data.size && chunks.push(e.data);
        Rc.mr.onstop = () => {
          if (!Rc) return;
          Rc.audioUrl = URL.createObjectURL(new Blob(chunks, { type: Rc.mr.mimeType }));
          const a = $('#r-audio'); a.src = Rc.audioUrl; a.hidden = false;
        };
        Rc.mr.start();
      } catch (e) { Rc.mr = null; }
    }
  }
  Rc.state = 'rec'; Rc.t0 = performance.now();
  btn.classList.add('on');
  $('#r-status').textContent = t('recRunning');
  const tick = () => {
    if (!Rc || Rc.state !== 'rec') return;
    const s = (performance.now() - Rc.t0) / 1000;
    $('#r-timer').textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
    Rc.timerRaf = requestAnimationFrame(tick);
  };
  tick();
}
function micFailed() {
  $('#r-status').textContent = t('recMicStatus');
  $('#r-retry').hidden = false; $('#r-submit').hidden = true;
  $('#r-teacher').innerHTML = `<div class="t-pop oops">${GZ.teacher('oops')}<div class="bubble">${esc(t('recMicErr'))}</div></div>`;
}
function stopRec() {
  Rc.state = 'done';
  Rc.stopMic && Rc.stopMic(); Rc.stopMic = null;
  if (Rc.mr && Rc.mr.state === 'recording') Rc.mr.stop();
  GZ.mic.stop();
  $('#r-btn').classList.remove('on');
  $('#r-status').textContent = t('recDone');
  $('#r-submit').disabled = false;
}
function submit() {
  if (!Rc.events.length) { ui().toast(t('nothingHeard')); return; }
  const l = Rc.l;
  const res = GZ.grade(l, Rc.events);
  const xp = GZ.recordAttempt(l, res.score);
  GZ.lastResult = { id: l.id, res, xp, demo: false, audioUrl: Rc.audioUrl, log: Rc.log };
  location.hash = '#/result/' + l.id;
}

GZ.screens = { practice: renderPractice, record: renderRecord };
})();
