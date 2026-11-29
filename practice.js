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
  virtualMode: 'Pluck on screen (no guzheng needed)',
  pressMode: 'Left hand pressing',
  hearNote: '🔊 Hear this note', restart: '↺ Start over',
  goRecord: 'Record & submit',
  sPluck: 'String {s} · {f}!',
  sHua: 'Sweep strings {a}→{b}, land on string {s}!',
  sYao: 'Tremolo on string {s} · Yao zhi!',
  sPress: 'Pluck string {s} and press up to {j}!',
  sGood: 'Correct! 👍',
  sWrong: 'That was {got}. Pluck string {s}!',
  sDone: 'Well done! Now record your performance to submit.',
  sStartMic: 'Turn on the mic, or pluck on screen to start.',
  micErr: "Can't use the microphone. Try “Pluck on screen”.",
  recHint: 'Tap the button and play the whole piece',
  recRunning: 'Recording… tap to stop',
  recDone: 'Done! Submit, or record again.',
  submit: 'Submit for grading', rerecord: 'Record again',
  heard: 'Heard', nothingHeard: 'No notes were heard. Please record again.',
  noteCount: 'Notes heard',
}, {
  practiceTitle: 'Luyện cùng cô giáo', recordTitle: 'Thu âm nộp bài',
  micOn: '🎤 Bật micro', micOff: '🎤 Đang bật micro, chạm để tắt',
  virtualMode: 'Gảy thử trên màn hình (không cần đàn)',
  pressMode: 'Tay trái đang nhấn dây',
  hearNote: '🔊 Nghe nốt này', restart: '↺ Tập lại từ đầu',
  goRecord: 'Thu âm nộp bài',
  sPluck: 'Dây {s} · {f}!',
  sHua: 'Vuốt dây {a}→{b}, dừng ở dây {s}!',
  sYao: 'Ve nốt dây {s} · Diêu chỉ!',
  sPress: 'Gảy dây {s} rồi nhấn lên nốt {j}!',
  sGood: 'Đúng rồi! 👍',
  sWrong: 'Đó là {got}. Hãy gảy dây {s} nhé!',
  sDone: 'Giỏi lắm! Giờ thu âm cả bài để nộp nhé.',
  sStartMic: 'Bật micro, hoặc gảy thử trên màn hình để bắt đầu.',
  micErr: 'Không dùng được micro. Hãy thử “Gảy thử trên màn hình”.',
  recHint: 'Bấm nút rồi đánh cả bài',
  recRunning: 'Đang ghi âm… chạm để dừng',
  recDone: 'Xong! Nộp bài, hoặc ghi lại.',
  submit: 'Nộp bài chấm điểm', rerecord: 'Ghi lại',
  heard: 'Nghe được', nothingHeard: 'Chưa nghe được nốt nào. Hãy ghi lại nhé.',
  noteCount: 'Số nốt',
});

const isVirtual = () => GZ.store.get('virtual', '0') === '1';
const setVirtual = (v) => GZ.store.set('virtual', v ? '1' : '0');

/* ---------- shared pieces ---------- */
// all 21 strings, string 1 (highest) on the left — as seen from the player's end of a real guzheng
function laneNums() { return Array.from({ length: 21 }, (_, i) => i + 1); }
function padsHTML(nums) {
  return nums.map((s) => {
    const st = GZ.byNum(s);
    return `<button class="pad ${st.jianpu === '5' ? 'mk' : ''}" data-s="${s}"><b>${s}</b>${GZ.jianpuHTML(st.jianpu, st.octOff)}</button>`;
  }).join('');
}
function flashPad(root, s, ok) {
  const p = $(`.pad[data-s="${s}"]`, root); if (!p) return;
  p.classList.remove('hit-ok', 'hit-bad'); void p.offsetWidth;
  p.classList.add(ok ? 'hit-ok' : 'hit-bad');
  const ln = $(`.lane[data-s="${s}"]`, root); if (!ln) return;
  ln.classList.remove('twang', 'twang-bad'); void ln.offsetWidth;
  ln.classList.add(ok ? 'twang' : 'twang-bad');
  clearTimeout(ln._tw); ln._tw = setTimeout(() => ln.classList.remove('twang', 'twang-bad'), 650);
}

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
  const nums = laneNums(l);
  const N = nums.length;
  const hasPress = l.notes.some((n) => n.press);
  const v = $('#view-practice');
  P = { l, exp, idx: 0, nums, press: false, ignoreMidi: null, ignoreUntil: 0, timer: 0 };

  v.innerHTML = `
    <header class="bar">${ui().backBtn('#/lesson/' + l.id)}<h1>${t('practiceTitle')}</h1><span class="bar-count" id="p-count"></span></header>
    <div class="stage">
      <div class="p-teacher" id="p-teacher"></div>
      <div class="track" style="--n:${N}">
        <div class="lanes">${nums.map((s) => `<div class="lane ${GZ.byNum(s).jianpu === '5' ? 'mk' : ''}" data-s="${s}" style="--bw:${(1.2 + s * 0.06).toFixed(2)}px;--by:${170 - (s - 1) * 6.5}px"><b class="bridge"></b><i></i></div>`).join('')}</div>
        <div class="hitline"></div>
        <div class="fnotes">${exp.map((e) => {
          const F = GZ.FINGERS[e.f];
          const x = ((nums.indexOf(e.num) + 0.5) / N) * 100;
          const mark = e.note.gliss ? '↘' : e.note.rep ? '≈' : e.note.press ? '↑' : '';
          return `<div class="fnote" data-i="${e.i}" style="left:${x}%;background:${F.color}">${GZ.jianpuHTML(e.j, e.octOff)}${mark ? `<em>${mark}</em>` : ''}</div>`;
        }).join('')}</div>
        <div class="pads">${padsHTML(nums)}</div>
      </div>
    </div>
    <div class="mic-bar">
      <button class="mic-btn" id="p-mic" aria-label="mic"><svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg></button>
      <canvas id="p-wave"></canvas>
    </div>
    <main class="p-controls">
      <label class="field"><span>${t('virtualMode')}</span><input type="checkbox" class="toggle" id="p-virtual" ${isVirtual() ? 'checked' : ''}></label>
      ${hasPress ? `<label class="field"><span>${t('pressMode')}</span><input type="checkbox" class="toggle" id="p-press"></label>` : ''}
      <div class="row">
        <button class="btn ghost" id="p-hear">${t('hearNote')}</button>
        <button class="btn ghost" id="p-restart">${t('restart')}</button>
      </div>
      <a class="btn primary big" id="p-go" href="#/record/${l.id}" hidden>${t('goRecord')}</a>
    </main>`;

  P.stopWave = startWave($('#p-wave'));
  $('#p-virtual').onchange = (e) => { setVirtual(e.target.checked); v.classList.toggle('virtual', e.target.checked); };
  v.classList.toggle('virtual', isVirtual());
  if (hasPress) $('#p-press').onchange = (e) => { P.press = e.target.checked; };
  $('#p-hear').onclick = () => {
    const e = P.exp[Math.min(P.idx, P.exp.length - 1)];
    ui().playNote(e, e.dur);
    P.ignoreUntil = performance.now() + 1500; // don't let the mic hear the demo
  };
  $('#p-restart').onclick = () => { P.idx = 0; update(); };
  $('#p-mic').onclick = toggleMic;
  $$('.pad', v).forEach((b) => b.onpointerdown = (ev) => {
    if (!isVirtual()) return;
    ev.preventDefault();
    const s = Number(b.dataset.s);
    const cur = P.exp[P.idx];
    const raise = P.press && cur && cur.num === s && cur.note.press ? cur.note.press : 0;
    const midi = GZ.byNum(s).midi + raise;
    GZ.pluck(GZ.midiFreq(midi));
    handle({ midi, s }, true);
  });
  update(true);
}

async function toggleMic() {
  const btn = $('#p-mic');
  if (GZ.mic.stream) { P.stopMic && P.stopMic(); GZ.mic.stop(); btn.classList.remove('on'); return; }
  try {
    await GZ.mic.start();
    btn.classList.add('on');
    P.stopMic = startMicLoop((n) => handle(n, false));
  } catch (e) { ui().toast(t('micErr')); }
}

function setTeacher(mood, text) {
  const el = $('#p-teacher');
  if (el) el.innerHTML = GZ.teacherBlock(mood, text, 'small');
}

function update(first) {
  if (!P) return;
  const { exp, idx } = P;
  $('#p-count').textContent = `${Math.min(idx + 1, exp.length)}/${exp.length}`;
  $$('.fnote').forEach((el) => {
    const k = Number(el.dataset.i) - idx;
    el.classList.toggle('cur', k === 0);
    el.classList.toggle('gone', k < 0);
    el.style.top = k < 0 ? 'calc(var(--hit) + 30px)' : `calc(var(--hit) - ${k * 52}px)`;
    el.style.opacity = k < 0 || k > 4 ? 0 : 1 - k * 0.15;
  });
  $$('.pad').forEach((p) => p.classList.toggle('target', idx < exp.length && Number(p.dataset.s) === exp[idx].num));
  $$('.lane').forEach((p) => p.classList.toggle('target', idx < exp.length && Number(p.dataset.s) === exp[idx].num));
  const done = idx >= exp.length;
  $('#p-go').hidden = !done;
  if (done) setTeacher('cheer', t('sDone'));
  else setTeacher('idle', first && !isVirtual() ? `${expectedText(exp[idx])} ${t('sStartMic')}` : expectedText(exp[idx]));
}

// a note was heard (mic) or tapped (virtual)
function handle(n, fromPad) {
  if (!P || P.idx >= P.exp.length) return;
  const now = performance.now();
  if (!fromPad && now < P.ignoreUntil) return;
  const cur = P.exp[P.idx];
  const s = n.s ?? (GZ.stringOfMidi(n.midi) || {}).num;
  if (P.ignoreMidi === n.midi && now < P.ignoreUntil) return;          // tremolo repeats / double triggers
  if (cur.note.gliss && cur.note.gliss.some((g) => GZ.byNum(g).midi === n.midi)) { if (s) flashPad(document, s, true); return; } // sweep notes
  if (n.midi === cur.midi) {
    if (s) flashPad(document, s, true);
    P.idx++;
    P.ignoreMidi = n.midi;
    P.ignoreUntil = now + (cur.note.rep ? cur.dur * 1000 : 250);
    clearTimeout(P.timer);
    if (P.idx < P.exp.length) { setTeacher('happy', t('sGood')); P.timer = setTimeout(update, 450); }
    update_positions();
  } else {
    if (s) flashPad(document, s, false);
    setTeacher('oops', t('sWrong', { got: ui().describeGot(n.midi), s: cur.num }));
  }
}
// move the falling notes immediately, the teacher text updates a moment later
function update_positions() {
  const keepTeacher = P.idx < P.exp.length;
  const tch = $('#p-teacher').innerHTML;
  update();
  if (keepTeacher) $('#p-teacher').innerHTML = tch;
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
  const nums = laneNums(l);
  const hasPress = l.notes.some((n) => n.press);
  const v = $('#view-record');
  Rc = { l, state: 'idle', events: [], log: [], t0: 0, audioUrl: null, press: false };

  v.innerHTML = `
    <header class="bar">${ui().backBtn('#/practice/' + l.id)}<h1>${t('recordTitle')}</h1></header>
    <div class="score-sheet">
      <h2>${esc(ui().lessonTitle(l))}</h2>
      <div class="jp-line">${exp.map((e) => `<span class="jn">${GZ.jianpuHTML(e.j, e.octOff)}${(e.note.b || 1) > 1 ? `<span class="hold">${' –'.repeat((e.note.b || 1) - 1)}</span>` : ''}</span>`).join('')}</div>
    </div>
    <section class="rec-panel">
      <div class="rec-wave"><canvas id="r-wave"></canvas><div class="rec-timer" id="r-timer">00:00</div></div>
      <button class="rec-btn" id="r-btn" aria-label="record"><svg viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg></button>
      <div class="rec-status" id="r-status">${t('recHint')}</div>
      <div class="rec-heard" id="r-heard"></div>
      <div class="rec-pads ${isVirtual() ? '' : 'hide'}" id="r-pads"><div class="pads" style="--n:${nums.length}">${padsHTML(nums)}</div></div>
      <label class="field light"><span>${t('virtualMode')}</span><input type="checkbox" class="toggle" id="r-virtual" ${isVirtual() ? 'checked' : ''}></label>
      ${hasPress ? `<label class="field light"><span>${t('pressMode')}</span><input type="checkbox" class="toggle" id="r-press"></label>` : ''}
      <audio id="r-audio" controls hidden></audio>
      <button class="btn primary big" id="r-submit" disabled>${t('submit')}</button>
    </section>`;

  Rc.stopWave = startWave($('#r-wave'));
  $('#r-virtual').onchange = (e) => { setVirtual(e.target.checked); $('#r-pads').classList.toggle('hide', !e.target.checked); };
  if (hasPress) $('#r-press').onchange = (e) => { Rc.press = e.target.checked; };
  $('#r-btn').onclick = () => (Rc.state === 'rec' ? stopRec() : startRec());
  $('#r-submit').onclick = submit;
  $$('#r-pads .pad').forEach((b) => b.onpointerdown = (ev) => {
    ev.preventDefault();
    const s = Number(b.dataset.s);
    // left-hand press raises the pitch of a string that has a pressed note in this lesson
    const pressNote = Rc.press ? Rc.l.notes.find((n) => n.press && n.s === s) : null;
    const midi = GZ.byNum(s).midi + (pressNote ? pressNote.press : 0);
    GZ.pluck(GZ.midiFreq(midi));
    flashPad(v, s, true);
    if (Rc.state === 'rec') addEvent({ t: performance.now(), midi, freq: GZ.midiFreq(midi) });
  });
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
  if (!isVirtual()) {
    try { await GZ.mic.start(); } catch (e) { ui().toast(t('micErr')); return; }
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
  } else GZ.audio();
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
