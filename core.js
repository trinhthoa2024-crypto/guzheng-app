/* Core: i18n, storage, audio, strings, pitch detection, grading */
(() => {
'use strict';
const GZ = (window.GZ = {});

/* ---------- storage ---------- */
GZ.store = {
  get: (k, d) => { try { const v = localStorage.getItem('gz.' + k); return v == null ? d : v; } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem('gz.' + k, v); } catch {} },
  getJSON: (k, d) => { try { return JSON.parse(localStorage.getItem('gz.' + k)) ?? d; } catch { return d; } },
  setJSON: (k, v) => { try { localStorage.setItem('gz.' + k, JSON.stringify(v)); } catch {} },
};

/* ---------- i18n ---------- */
GZ.I18N = { en: {}, vi: {} };
GZ.addI18n = (en, vi) => { Object.assign(GZ.I18N.en, en); Object.assign(GZ.I18N.vi, vi); };
GZ.lang = GZ.store.get('lang', 'en');
if (!['en', 'vi'].includes(GZ.lang)) GZ.lang = 'en';
GZ.t = (k, vars) => {
  let s = GZ.I18N[GZ.lang][k] ?? GZ.I18N.en[k] ?? k;
  if (vars) s = s.replace(/\{(\w+)\}/g, (_, v) => (vars[v] ?? ''));
  return s;
};
GZ.L = (o) => (o == null ? '' : typeof o === 'string' ? o : (o[GZ.lang] ?? o.en));
GZ.$ = (s, r = document) => r.querySelector(s);
GZ.$$ = (s, r = document) => r.querySelectorAll(s);
GZ.esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
GZ.leaveHooks = []; // called on every route change (stop mic, timers…)
const langListeners = [];
GZ.onLang = (f) => langListeners.push(f);
GZ.applyStatic = () => {
  document.documentElement.lang = GZ.lang;
  GZ.$$('[data-i18n]').forEach((el) => { el.textContent = GZ.t(el.dataset.i18n); });
  document.title = GZ.t('appName');
};
GZ.setLang = (l) => { GZ.lang = l; GZ.store.set('lang', l); GZ.applyStatic(); langListeners.forEach((f) => f()); };

/* ---------- audio ---------- */
let ctx = null;
GZ.audio = () => {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
};
// Master output for synthesized strings, with an analyser for the waveform display
GZ.out = () => {
  if (!GZ._out) {
    const ac = GZ.audio();
    const g = ac.createGain(); const an = ac.createAnalyser();
    an.fftSize = 2048; g.connect(an); an.connect(ac.destination);
    GZ._out = g; GZ.outAnalyser = an;
  }
  return GZ._out;
};

/* ---------- microphone (shared by practice & recording) ---------- */
GZ.mic = {
  stream: null, analyser: null, buf: null,
  async start() {
    if (this.stream) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('nomic');
    const ac = GZ.audio();
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    const src = ac.createMediaStreamSource(this.stream);
    this.analyser = ac.createAnalyser(); this.analyser.fftSize = 4096;
    src.connect(this.analyser);
    this.buf = new Float32Array(this.analyser.fftSize);
  },
  stop() {
    if (this.stream) this.stream.getTracks().forEach((tr) => tr.stop());
    this.stream = null; this.analyser = null;
  },
  read() { this.analyser.getFloatTimeDomainData(this.buf); return this.buf; },
};

/* ---------- note listener: turns a stream of audio frames into note onsets ----------
   An onset is either a clear rise in loudness (a new pluck, also on the same string)
   or a stable change of pitch (e.g. left-hand press, soft pluck). */
GZ.createListener = (onNote) => {
  const st = { valley: 1, lastOnset: -1e9, pending: null, cands: [], lastMidi: null, chg: [] };
  const med = (a) => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };
  function emit(t, m) {
    const r = Math.round(m);
    st.lastMidi = r; st.lastOnset = Math.max(st.lastOnset, t); st.chg = [];
    onNote({ t, midi: Math.abs(m - r) * 100 <= 35 ? r : null, midiF: m, freq: GZ.midiFreq(m) });
  }
  return {
    feed(buf, sr, now) {
      let rms = 0; for (let i = 0; i < buf.length; i++) rms += buf[i] * buf[i];
      rms = Math.sqrt(rms / buf.length);
      const r = rms > 0.006 ? GZ.detectPitch(buf, sr) : null;
      const midiF = r && r.clarity > 0.8 && r.freq > 60 && r.freq < 1400 ? 69 + 12 * Math.log2(r.freq / GZ.a4) : null;
      if (now - st.lastOnset > 110 && rms > 0.012 && rms > st.valley * 1.8) { st.pending = now; st.cands = []; st.valley = rms; st.chg = []; }
      else st.valley = Math.min(st.valley, rms);
      // only accept a pitch once the last 3 readings agree (a glissando or a mix of strings is not stable)
      const stable = (a) => a.length >= 3 && Math.max(...a.slice(-3)) - Math.min(...a.slice(-3)) < 0.3;
      if (st.pending != null) {
        if (midiF != null) st.cands.push(midiF);
        if (stable(st.cands)) { emit(st.pending, med(st.cands.slice(-3))); st.pending = null; }
        else if (now - st.pending > 600) st.pending = null;
      } else if (midiF != null && rms > 0.012) {
        if (Math.round(midiF) !== st.lastMidi) {
          st.chg.push(midiF);
          if (st.chg.length >= 4 && stable(st.chg)) emit(now - 120, med(st.chg.slice(-3)));
        } else st.chg = [];
      }
      return { rms, midiF };
    },
  };
};

/* ---------- real guzheng samples (recorded by the user) ----------
   samples/meta.json lists, per set (soft/loud) and string, the file and how many cents
   the recording was off; playback corrects that so every note is exactly in tune. */
GZ.samples = { ready: false, buf: { soft: {}, loud: {} }, gliss: {} };
GZ.loadSamples = async () => {
  const dec = new OfflineAudioContext(1, 1, 48000);
  const meta = await (await fetch('samples/meta.json')).json();
  const load = async (name) => dec.decodeAudioData(await (await fetch(`samples/${name}.m4a`)).arrayBuffer());
  const jobs = [];
  for (const [set, m] of Object.entries(meta.strings)) {
    for (const [num, d] of Object.entries(m)) jobs.push(load(d.file).then((b) => { GZ.samples.buf[set][num] = { buffer: b, cents: d.cents }; }));
  }
  for (const [dir, d] of Object.entries(meta.gliss)) jobs.push(load(d.file).then((b) => { GZ.samples.gliss[dir] = b; }));
  await Promise.all(jobs);
  GZ.samples.ready = true;
};
function samplePluck(freq, t0, dur, vol) {
  const ac = GZ.audio();
  const m = 69 + 12 * Math.log2(freq / GZ.a4);
  // closest string at or below the note (pressed notes are played by raising a lower string)
  let s = null;
  for (const st of GZ.STRINGS) if (st.midi <= Math.round(m) + 0.01 && (!s || st.midi > s.midi)) s = st;
  if (!s) s = GZ.STRINGS[0];
  const set = vol >= 0.35 ? 'loud' : 'soft';
  const smp = GZ.samples.buf[set][s.num] || GZ.samples.buf.loud[s.num];
  const sampleFreq = GZ.freqOf(s) * (440 / GZ.a4) * Math.pow(2, smp.cents / 1200); // recorded at A4 = 440
  const src = ac.createBufferSource();
  src.buffer = smp.buffer;
  src.playbackRate.value = freq / sampleFreq;
  const g = ac.createGain();
  const level = Math.min(1.4, set === 'loud' ? vol / 0.45 : vol / 0.25);
  const end = t0 + Math.min(dur, smp.buffer.duration);
  g.gain.setValueAtTime(level, t0);
  if (dur < smp.buffer.duration) { g.gain.setValueAtTime(level, Math.max(t0, end - 0.12)); g.gain.linearRampToValueAtTime(0.0001, end); }
  src.connect(g); g.connect(GZ.out());
  src.start(t0); src.stop(end + 0.02);
}
// Play a recorded glissando ('up' = low→high, 'down' = high→low)
GZ.playGliss = (dir = 'down', vol = 0.8) => {
  const b = GZ.samples.gliss[dir]; if (!b) return;
  const ac = GZ.audio(); const src = ac.createBufferSource(); const g = ac.createGain();
  src.buffer = b; g.gain.value = vol; src.connect(g); g.connect(GZ.out()); src.start();
};

GZ.pluck = (freq, when = 0, dur = Infinity, vol = 0.45) => {
  if (GZ.samples.ready) { samplePluck(freq, Math.max(GZ.audio().currentTime + 0.01, when), dur, vol); return; }
  if (!isFinite(dur)) dur = 2.4;
  const ac = GZ.audio();
  const t0 = Math.max(ac.currentTime + 0.01, when);
  const out = ac.createGain();
  out.gain.setValueAtTime(0.0001, t0);
  out.gain.exponentialRampToValueAtTime(vol, t0 + 0.006);
  out.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  const lp = ac.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(Math.min(freq * 10, 12000), t0);
  lp.frequency.exponentialRampToValueAtTime(Math.max(freq * 1.5, 200), t0 + dur);
  lp.connect(out); out.connect(GZ.out());
  [['triangle', 1, 1], ['sine', 2, 0.35], ['sawtooth', 1, 0.12]].forEach(([type, mul, amp]) => {
    const o = ac.createOscillator(); const g = ac.createGain();
    o.type = type; o.frequency.value = freq * mul; g.gain.value = amp;
    o.connect(g); g.connect(lp); o.start(t0); o.stop(t0 + dur + 0.05);
  });
};

/* ---------- strings: 21, D major pentatonic ---------- */
const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const PENTA = [{ s: 0, j: '1' }, { s: 2, j: '2' }, { s: 4, j: '3' }, { s: 7, j: '5' }, { s: 9, j: '6' }];
GZ.NAMES = NAMES;
GZ.a4 = Number(GZ.store.get('a4', 440)) || 440;
// index 0 = string 21 (D2, lowest) … index 20 = string 1 (D6, highest)
GZ.STRINGS = Array.from({ length: 21 }, (_, i) => {
  const oct = Math.floor(i / 5), p = PENTA[i % 5];
  const midi = 38 + oct * 12 + p.s;
  return { num: 21 - i, midi, name: NAMES[midi % 12] + (Math.floor(midi / 12) - 1), jianpu: p.j, octOff: oct - 2 };
});
GZ.byNum = (n) => GZ.STRINGS[21 - n];
GZ.midiFreq = (m) => GZ.a4 * Math.pow(2, (m - 69) / 12);
GZ.freqOf = (s) => GZ.midiFreq(s.midi);
GZ.midiName = (m) => NAMES[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);
GZ.stringOfMidi = (m) => GZ.STRINGS.find((s) => s.midi === m) || null;
GZ.jianpuHTML = (j, octOff) => {
  const dots = '•'.repeat(Math.abs(octOff));
  return `<span class="jp"><i>${octOff > 0 ? dots : ''}</i>${j}<i>${octOff < 0 ? dots : ''}</i></span>`;
};

/* ---------- fingers / techniques ---------- */
GZ.FINGERS = {
  tuo: { color: '#c8323b', name: { en: 'Tuo · thumb', vi: 'Thác · ngón cái' } },
  mo:  { color: '#2f6fd0', name: { en: 'Mo · index', vi: 'Mạt · ngón trỏ' } },
  gou: { color: '#2e8b6e', name: { en: 'Gou · middle', vi: 'Câu · ngón giữa' } },
  da:  { color: '#d9a21b', name: { en: 'Da · ring', vi: 'Đả · ngón áp út' } },
  hua: { color: '#8a4fc9', name: { en: 'Hua zhi · glissando', vi: 'Hoa chỉ · vuốt dây' } },
  yao: { color: '#d4567f', name: { en: 'Yao zhi · tremolo', vi: 'Diêu chỉ · ve nốt' } },
};

/* ---------- lesson helpers ---------- */
// Expand a lesson's notes into a timeline: [{i, num, midi, j, octOff, f, t, dur, note}]
GZ.expand = (lesson) => {
  const spb = 60 / lesson.bpm; let t = 0;
  return lesson.notes.map((n, i) => {
    const s = GZ.byNum(n.s);
    const midi = s.midi + (n.press || 0);
    const e = { i, num: n.s, midi, j: n.j || s.jianpu, octOff: s.octOff, f: n.f, t, dur: (n.b || 1) * spb, note: n };
    t += e.dur;
    return e;
  });
};

/* ---------- pitch detection (McLeod NSDF) ---------- */
GZ.detectPitch = (buf, sr) => {
  const n = buf.length;
  let rms = 0;
  for (let i = 0; i < n; i++) rms += buf[i] * buf[i];
  rms = Math.sqrt(rms / n);
  if (rms < 0.006) return null;
  const maxLag = Math.min(Math.floor(sr / 55), n >> 1);
  const minLag = Math.floor(sr / 1500);
  const nsdf = new Float32Array(maxLag + 2);
  for (let tau = 0; tau <= maxLag + 1; tau++) {
    let acf = 0, m = 0;
    for (let i = 0, L = n - tau; i < L; i++) { const a = buf[i], b = buf[i + tau]; acf += a * b; m += a * a + b * b; }
    nsdf[tau] = m > 0 ? (2 * acf) / m : 0;
  }
  const peaks = [];
  let tau = 1;
  while (tau < maxLag && nsdf[tau] > 0) tau++;
  let curMax = -1, curIdx = -1;
  for (; tau <= maxLag; tau++) {
    if (nsdf[tau] > 0) { if (nsdf[tau] > curMax) { curMax = nsdf[tau]; curIdx = tau; } }
    else if (curIdx >= 0) { peaks.push(curIdx); curMax = -1; curIdx = -1; }
  }
  if (curIdx >= 0) peaks.push(curIdx);
  if (!peaks.length) return null;
  let best = 0; for (const p of peaks) best = Math.max(best, nsdf[p]);
  const pick = peaks.find((p) => p >= minLag && nsdf[p] >= 0.9 * best);
  if (pick == null) return null;
  const x0 = nsdf[pick - 1], x1 = nsdf[pick], x2 = nsdf[pick + 1];
  const d = x0 - 2 * x1 + x2;
  const shift = d ? (0.5 * (x0 - x2)) / d : 0;
  return { freq: sr / (pick + shift), clarity: x1, rms };
};
GZ.centsBetween = (f, ref) => 1200 * Math.log2(f / ref);
GZ.nearestString = (f) => {
  let bi = 0, bc = Infinity;
  GZ.STRINGS.forEach((s, i) => { const c = Math.abs(GZ.centsBetween(f, GZ.freqOf(s))); if (c < bc) { bc = c; bi = i; } });
  return bi;
};
// Frequency → MIDI note if within ±tol cents of a semitone, else null
GZ.freqToMidi = (f, tol = 35) => {
  const m = 69 + 12 * Math.log2(f / GZ.a4);
  const r = Math.round(m);
  return Math.abs(m - r) * 100 <= tol ? r : null;
};

/* ---------- grading ----------
   events: [{t: seconds, midi}] onsets detected from the recording.
   Aligns them to the expected notes (edit-distance), so a late start or
   an extra note doesn't shift every later note into "wrong". */
// Remove glissando sweep notes before a Hua zhi target, and merge tremolo repeats
GZ.cleanEvents = (lesson, events) => {
  const exp = GZ.expand(lesson);
  const yaoMidis = new Set(exp.filter((e) => e.note.rep).map((e) => e.midi));
  const huas = exp.filter((e) => e.note.gliss).map((e) => ({ target: e.midi, set: new Set(e.note.gliss.map((s) => GZ.byNum(s).midi)) }));
  // "pluck, then press": the open-string pitch heard just before the pressed pitch isn't a mistake
  const presses = exp.filter((e) => e.note.press).map((e) => ({ base: GZ.byNum(e.num).midi, target: e.midi }));
  const ev = events.filter((e, k) => {
    const nx = events[k + 1];
    if (nx && nx.t - e.t <= 1.5 && presses.some((p) => p.base === e.midi && p.target === nx.midi)) return false;
    for (const h of huas) {
      if (!h.set.has(e.midi)) continue;
      for (let q = k + 1; q < events.length && events[q].t - e.t <= 0.5; q++) {
        if (events[q].midi === h.target) return false;
        if (!h.set.has(events[q].midi)) break;
      }
    }
    return true;
  });
  const out = [];
  for (const e of ev) {
    const p = out[out.length - 1];
    if (p && p.midi === e.midi && yaoMidis.has(e.midi) && e.t - p.lastT < 0.7) { p.lastT = e.t; continue; }
    out.push({ ...e, lastT: e.t });
  }
  return out;
};

GZ.grade = (lesson, rawEvents) => {
  const exp = GZ.expand(lesson);
  const events = GZ.cleanEvents(lesson, rawEvents);
  const N = exp.length, M = events.length;
  const DEL = 1, INS = 0.6;
  // a wrong note close in pitch to the expected one is the more likely intended pairing
  const cost = (a, b) => (a === b ? 0 : 0.8 + 0.2 * Math.min(1, Math.abs(a - b) / 12));
  const dp = Array.from({ length: N + 1 }, () => new Float64Array(M + 1));
  for (let i = 1; i <= N; i++) dp[i][0] = i * DEL;
  for (let j = 1; j <= M; j++) dp[0][j] = j * INS;
  for (let i = 1; i <= N; i++) for (let j = 1; j <= M; j++) {
    const match = cost(exp[i - 1].midi, events[j - 1].midi);
    dp[i][j] = Math.min(dp[i - 1][j - 1] + match, dp[i - 1][j] + DEL, dp[i][j - 1] + INS);
  }
  const items = new Array(N); let extras = 0;
  let i = N, j = M;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0) {
      const match = cost(exp[i - 1].midi, events[j - 1].midi);
      if (dp[i][j] === dp[i - 1][j - 1] + match) {
        items[i - 1] = { exp: exp[i - 1], status: match ? 'wrong' : 'ok', t: events[j - 1].t, got: events[j - 1].midi };
        i--; j--; continue;
      }
    }
    if (i > 0 && dp[i][j] === dp[i - 1][j] + DEL) { items[i - 1] = { exp: exp[i - 1], status: 'miss', t: null }; i--; continue; }
    extras++; j--;
  }
  // estimate times for missing notes by interpolating between the played notes around them
  const anchor = items.find((x) => x.t != null);
  const offset = anchor ? anchor.t - anchor.exp.t : 0;
  items.forEach((x, k) => {
    if (x.t != null) return;
    let a = k - 1; while (a >= 0 && items[a].status === 'miss') a--;
    let b = k + 1; while (b < N && (items[b].t == null || items[b].status === 'miss')) b++;
    const A = items[a], B = items[b];
    if (A && B && B.exp.t > A.exp.t) x.t = A.t + ((B.t - A.t) * (x.exp.t - A.exp.t)) / (B.exp.t - A.exp.t);
    else x.t = Math.max(0, x.exp.t + offset);
  });
  const ok = items.filter((x) => x.status === 'ok').length;
  const score = Math.max(0, Math.min(100, Math.round((100 * ok) / N - 2 * extras)));
  return { score, items, extras, passed: score >= 85 };
};
GZ.fmtTime = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/* ---------- progress ---------- */
const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
GZ.progress = GZ.store.getJSON('progress', { best: {}, xp: 0, streak: 0, lastDay: null, pro: false });
GZ.saveProgress = () => GZ.store.setJSON('progress', GZ.progress);
GZ.isUnlocked = (lesson) => {
  if (lesson.course !== 'beginner') return GZ.progress.pro;
  return lesson.n === 1 || (GZ.progress.best[lesson.id - 1] ?? 0) >= 85;
};
GZ.touchStreak = () => {
  const p = GZ.progress, d = today();
  if (p.lastDay === d) return;
  const y = new Date(); y.setDate(y.getDate() - 1);
  const yd = `${y.getFullYear()}-${y.getMonth() + 1}-${y.getDate()}`;
  p.streak = p.lastDay === yd ? p.streak + 1 : 1;
  p.lastDay = d;
};
// Streak is broken if the last practice day was before yesterday
GZ.currentStreak = () => {
  const p = GZ.progress; if (!p.lastDay) return 0;
  const y = new Date(); y.setDate(y.getDate() - 1);
  const yd = `${y.getFullYear()}-${y.getMonth() + 1}-${y.getDate()}`;
  return p.lastDay === today() || p.lastDay === yd ? p.streak : 0;
};
// Record an attempt; returns XP gained
GZ.recordAttempt = (lesson, score) => {
  const p = GZ.progress;
  GZ.touchStreak();
  const prev = p.best[lesson.id] ?? 0;
  let xp = 0;
  if (score >= 85 && prev < 85) xp = 50;
  else if (score > prev) xp = 10;
  p.best[lesson.id] = Math.max(prev, score);
  p.xp += xp;
  GZ.saveProgress();
  return xp;
};
})();
