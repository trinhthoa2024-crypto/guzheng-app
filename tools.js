/* Tools tab: tuner + metronome */
(() => {
'use strict';
const { $, $$, t } = GZ;

GZ.addI18n({
  tabTools: 'Tools', tabTuner: 'Tuner', tabMetro: 'Metronome',
  modeAuto: 'Auto detect', modeManual: 'Pick a string',
  string: 'String', target: 'Target', heard: 'Heard',
  start: 'Start tuning', stop: 'Stop', playRef: 'Play reference',
  strings: '21 strings · D major pentatonic',
  stringsNote: 'Tap a string to hear it. Green = marker strings 3, 8, 13, 18 (A).',
  low: '← Low (21)', high: 'High (1) →',
  refPitch: 'Reference pitch',
  hintStart: 'Tap “Start tuning”, then pluck one string',
  hintListening: 'Listening… pluck a string',
  hintLow: 'Too low — tighten the string',
  hintHigh: 'Too high — loosen the string',
  hintOk: 'In tune!',
  hintMicError: "Can't use the microphone. Please allow mic access in your browser.",
  hintNoMic: "This browser doesn't support microphone input.",
  play: 'Start', pause: 'Stop',
  beatsPerBar: 'Beats per bar', accent: 'Accent first beat', tap: 'Tap tempo',
}, {
  tabTools: 'Công cụ', tabTuner: 'Lên dây', tabMetro: 'Đếm nhịp',
  modeAuto: 'Tự nhận dây', modeManual: 'Chọn dây',
  string: 'Dây', target: 'Chuẩn', heard: 'Nghe được',
  start: 'Bắt đầu lên dây', stop: 'Dừng', playRef: 'Nghe nốt mẫu',
  strings: '21 dây · ngũ cung Rê trưởng',
  stringsNote: 'Chạm vào dây để nghe. Màu xanh = dây mốc 3, 8, 13, 18 (La).',
  low: '← Trầm (21)', high: 'Cao (1) →',
  refPitch: 'Cao độ chuẩn',
  hintStart: 'Bấm “Bắt đầu lên dây” rồi gảy một dây',
  hintListening: 'Đang nghe… hãy gảy một dây',
  hintLow: 'Thấp quá — vặn căng dây lên',
  hintHigh: 'Cao quá — nới dây ra',
  hintOk: 'Chuẩn rồi!',
  hintMicError: 'Không dùng được micro. Hãy cho phép trình duyệt truy cập micro.',
  hintNoMic: 'Trình duyệt này không hỗ trợ micro.',
  play: 'Bắt đầu', pause: 'Dừng',
  beatsPerBar: 'Số phách mỗi ô nhịp', accent: 'Nhấn phách đầu', tap: 'Gõ để đo nhịp',
});

/* sub-switch */
$$('[data-tool]').forEach((b) => b.addEventListener('click', () => {
  $$('[data-tool]').forEach((x) => x.classList.toggle('active', x === b));
  $$('.tool').forEach((v) => v.classList.toggle('active', v.id === 'tool-' + b.dataset.tool));
}));

const STRINGS = GZ.STRINGS;
const freqOf = GZ.freqOf;
const jp = (s) => GZ.jianpuHTML(s.jianpu, s.octOff);

/* strings strip */
const stripEl = $('#strings');
STRINGS.forEach((s, i) => {
  const b = document.createElement('button');
  b.className = 'str' + (s.jianpu === '5' ? ' dnote' : '');
  b.dataset.idx = i;
  b.title = `${s.num} · ${s.name}`;
  b.innerHTML = `<span class="num">${s.num}</span><span class="bar" style="height:${110 - i * 3}px"></span>${jp(s)}`;
  b.addEventListener('click', () => { setMode('manual'); selectString(i); GZ.pluck(freqOf(s)); });
  stripEl.appendChild(b);
});

const tuner = { mode: 'auto', sel: 10, cur: null, running: false, stream: null, analyser: null, buf: null, hist: [], lastHeard: 0, hint: 'hintStart', tuned: new Set() };

function setMode(m) {
  tuner.mode = m;
  $$('[data-mode]').forEach((b) => b.classList.toggle('active', b.dataset.mode === m));
  $$('.str').forEach((el) => el.classList.toggle('sel', m === 'manual' && Number(el.dataset.idx) === tuner.sel));
  if (m === 'manual') showString(tuner.sel);
}
$$('[data-mode]').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));

function selectString(i) {
  tuner.sel = i;
  $$('.str').forEach((el) => el.classList.toggle('sel', Number(el.dataset.idx) === i));
  showString(i);
}
function showString(i) {
  const s = STRINGS[i];
  $('#t-string').textContent = s.num;
  $('#t-note').textContent = s.name;
  $('#t-jianpu').innerHTML = jp(s);
  $('#t-target').textContent = freqOf(s).toFixed(1);
}
function renderHint() {
  const el = $('#t-hint');
  el.textContent = t(tuner.hint);
  el.className = 'hint ' + ({ hintLow: 'low', hintHigh: 'high', hintOk: 'ok', hintMicError: 'err', hintNoMic: 'err' }[tuner.hint] || '');
}
function setHint(k) { if (tuner.hint !== k) { tuner.hint = k; renderHint(); } }

/* gauge */
const GA = 65;
(function buildGauge() {
  const g = $('#g-ticks'); const cx = 150, cy = 152;
  for (let c = -50; c <= 50; c += 5) {
    const a = (c / 50) * GA * Math.PI / 180;
    const major = c % 25 === 0; const r1 = 122, r2 = major ? 104 : 112;
    const l = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    l.setAttribute('x1', cx + r1 * Math.sin(a)); l.setAttribute('y1', cy - r1 * Math.cos(a));
    l.setAttribute('x2', cx + r2 * Math.sin(a)); l.setAttribute('y2', cy - r2 * Math.cos(a));
    if (major) l.classList.add('major');
    g.appendChild(l);
  }
  const za = (5 / 50) * GA * Math.PI / 180, r = 132;
  $('#g-zone').setAttribute('d', `M ${cx - r * Math.sin(za)} ${cy - r * Math.cos(za)} A ${r} ${r} 0 0 1 ${cx + r * Math.sin(za)} ${cy - r * Math.cos(za)}`);
})();
const needle = $('#g-needle');
function setNeedle(cents, idle) {
  const c = Math.max(-50, Math.min(50, cents));
  needle.style.transform = `rotate(${(c / 50) * GA}deg)`;
  needle.classList.toggle('ok', !idle && Math.abs(cents) <= 5);
  needle.classList.toggle('idle', !!idle);
  $('#t-cents').textContent = idle ? '0 ¢' : `${cents > 0 ? '+' : ''}${Math.round(cents)} ¢`;
}
setNeedle(0, true);

const median = (a) => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };
function handleFreq(f) {
  if (tuner.hist.length && Math.abs(GZ.centsBetween(f, median(tuner.hist))) > 80) tuner.hist = [];
  tuner.hist.push(f); if (tuner.hist.length > 5) tuner.hist.shift();
  const fm = median(tuner.hist);
  const idx = tuner.mode === 'auto' ? GZ.nearestString(fm) : tuner.sel;
  tuner.cur = idx;
  if (tuner.mode === 'auto') showString(idx);
  const cents = GZ.centsBetween(fm, freqOf(STRINGS[idx]));
  $('#t-heard').textContent = fm.toFixed(1);
  setNeedle(cents, false);
  setHint(Math.abs(cents) <= 5 ? 'hintOk' : cents < 0 ? 'hintLow' : 'hintHigh');
  if (Math.abs(cents) <= 5) tuner.tuned.add(idx);
  $$('.str').forEach((el) => {
    const i = Number(el.dataset.idx);
    el.classList.toggle('active', i === idx);
    el.classList.toggle('tuned', tuner.tuned.has(i));
  });
}

let lastTick = 0;
function loop(ts) {
  if (!tuner.running) return;
  requestAnimationFrame(loop);
  if (ts - lastTick < 45) return;
  lastTick = ts;
  tuner.analyser.getFloatTimeDomainData(tuner.buf);
  const r = GZ.detectPitch(tuner.buf, GZ.audio().sampleRate);
  if (r && r.clarity > 0.8 && r.freq > 60 && r.freq < 1400) { tuner.lastHeard = ts; handleFreq(r.freq); }
  else if (ts - tuner.lastHeard > 1500) {
    tuner.hist = [];
    setNeedle(0, true); setHint('hintListening');
    $$('.str.active').forEach((el) => el.classList.remove('active'));
  }
}
async function startTuner() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { setHint('hintNoMic'); return; }
  try {
    const ac = GZ.audio();
    tuner.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    const src = ac.createMediaStreamSource(tuner.stream);
    tuner.analyser = ac.createAnalyser();
    tuner.analyser.fftSize = 4096;
    src.connect(tuner.analyser);
    tuner.buf = new Float32Array(tuner.analyser.fftSize);
    tuner.running = true; tuner.lastHeard = 0;
    setStartBtn(true); setHint('hintListening');
    requestAnimationFrame(loop);
  } catch (e) { setHint('hintMicError'); }
}
function stopTuner() {
  if (!tuner.running && !tuner.stream) return;
  tuner.running = false;
  if (tuner.stream) tuner.stream.getTracks().forEach((tr) => tr.stop());
  tuner.stream = null;
  setStartBtn(false); setNeedle(0, true); setHint('hintStart');
}
function setStartBtn(on) {
  const b = $('#t-start');
  b.dataset.i18n = on ? 'stop' : 'start'; b.textContent = t(b.dataset.i18n);
  b.classList.toggle('on', on);
}
$('#t-start').addEventListener('click', () => (tuner.running ? stopTuner() : startTuner()));
$('#t-ref').addEventListener('click', () => {
  const i = tuner.mode === 'manual' ? tuner.sel : (tuner.cur ?? tuner.sel);
  GZ.pluck(freqOf(STRINGS[i]));
});
function setA4(v) {
  GZ.a4 = Math.max(430, Math.min(450, v)); GZ.store.set('a4', GZ.a4);
  $('#a4').textContent = GZ.a4;
  showString(tuner.mode === 'manual' ? tuner.sel : (tuner.cur ?? tuner.sel));
}
$('#a4-minus').addEventListener('click', () => setA4(GZ.a4 - 1));
$('#a4-plus').addEventListener('click', () => setA4(GZ.a4 + 1));

/* metronome */
const S = GZ.store;
const metro = { bpm: Number(S.get('bpm', 80)) || 80, beats: Number(S.get('beats', 4)) || 4, accent: S.get('accent', '1') === '1', playing: false, next: 0, beat: 0, timer: null, queue: [], taps: [] };
const tempoName = (b) => (b < 60 ? 'Largo' : b < 76 ? 'Adagio' : b < 108 ? 'Andante' : b < 120 ? 'Moderato' : b < 168 ? 'Allegro' : 'Presto');
function setBpm(v) {
  metro.bpm = Math.max(30, Math.min(240, Math.round(v))); S.set('bpm', metro.bpm);
  $('#m-bpm').textContent = metro.bpm; $('#m-slider').value = metro.bpm; $('#m-name').textContent = tempoName(metro.bpm);
}
function buildDots() {
  const d = $('#m-dots'); d.innerHTML = '';
  for (let i = 0; i < metro.beats; i++) { const s = document.createElement('span'); s.className = 'dot' + (i === 0 && metro.accent && metro.beats > 1 ? ' first' : ''); d.appendChild(s); }
}
const beatsEl = $('#m-beats');
[1, 2, 3, 4, 6].forEach((n) => {
  const b = document.createElement('button'); b.textContent = n;
  b.addEventListener('click', () => { metro.beats = n; S.set('beats', n); if (metro.beat >= n) metro.beat = 0; renderBeats(); });
  beatsEl.appendChild(b);
});
function renderBeats() { [...beatsEl.children].forEach((b) => b.classList.toggle('active', Number(b.textContent) === metro.beats)); buildDots(); }
function click(time, accent) {
  const ac = GZ.audio(); const o = ac.createOscillator(); const g = ac.createGain();
  o.type = 'sine'; o.frequency.value = accent ? 1760 : 1100;
  g.gain.setValueAtTime(0.0001, time);
  g.gain.exponentialRampToValueAtTime(accent ? 0.9 : 0.55, time + 0.002);
  g.gain.exponentialRampToValueAtTime(0.0001, time + 0.05);
  o.connect(g); g.connect(ac.destination); o.start(time); o.stop(time + 0.06);
}
function scheduler() {
  const ac = GZ.audio();
  while (metro.next < ac.currentTime + 0.12) {
    click(metro.next, metro.accent && metro.beats > 1 && metro.beat === 0);
    metro.queue.push({ t: metro.next, b: metro.beat });
    metro.next += 60 / metro.bpm;
    metro.beat = (metro.beat + 1) % metro.beats;
  }
}
function drawBeats() {
  if (!metro.playing) return;
  requestAnimationFrame(drawBeats);
  const now = GZ.audio().currentTime;
  let cur = null;
  while (metro.queue.length && metro.queue[0].t <= now) cur = metro.queue.shift().b;
  if (cur != null) {
    const dots = $('#m-dots').children;
    [...dots].forEach((d, i) => d.classList.toggle('on', i === cur));
    setTimeout(() => dots[cur] && dots[cur].classList.remove('on'), Math.min(120, 30000 / metro.bpm));
  }
}
function toggleMetro() {
  const b = $('#m-play');
  if (metro.playing) {
    metro.playing = false; clearInterval(metro.timer); metro.queue = [];
    [...$('#m-dots').children].forEach((d) => d.classList.remove('on'));
  } else {
    const ac = GZ.audio();
    metro.playing = true; metro.beat = 0; metro.next = ac.currentTime + 0.08; metro.queue = [];
    scheduler(); metro.timer = setInterval(scheduler, 25);
    requestAnimationFrame(drawBeats);
  }
  b.dataset.i18n = metro.playing ? 'pause' : 'play'; b.textContent = t(b.dataset.i18n);
  b.classList.toggle('on', metro.playing);
}
$('#m-play').addEventListener('click', toggleMetro);
$('#m-slider').addEventListener('input', (e) => setBpm(Number(e.target.value)));
$('#m-minus').addEventListener('click', () => setBpm(metro.bpm - 1));
$('#m-plus').addEventListener('click', () => setBpm(metro.bpm + 1));
$('#m-accent').checked = metro.accent;
$('#m-accent').addEventListener('change', (e) => { metro.accent = e.target.checked; S.set('accent', metro.accent ? '1' : '0'); buildDots(); });
$('#m-tap').addEventListener('click', () => {
  const now = performance.now();
  if (metro.taps.length && now - metro.taps[metro.taps.length - 1] > 2000) metro.taps = [];
  metro.taps.push(now); if (metro.taps.length > 5) metro.taps.shift();
  if (metro.taps.length >= 2) {
    const iv = []; for (let i = 1; i < metro.taps.length; i++) iv.push(metro.taps[i] - metro.taps[i - 1]);
    setBpm(60000 / (iv.reduce((a, b) => a + b, 0) / iv.length));
  }
});

$('#a4').textContent = GZ.a4;
showString(tuner.sel);
setBpm(metro.bpm);
renderBeats();
GZ.onLang(renderHint);
renderHint();

GZ.tools = { stopTuner };
})();
