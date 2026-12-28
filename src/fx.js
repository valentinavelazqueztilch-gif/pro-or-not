/* Pro or Not? — sound, music, announcer and hit feel.
   Everything is synthesized with Web Audio (no sound files) except the announcer lines,
   which are short pre-rendered clips in voice/voice.js (window.PON_VOICE). */
(() => {
'use strict';
const AC = window.AudioContext || window.webkitAudioContext;
const FX = window.FX = {};
const opts = { sound: () => true, music: () => true, voice: () => true, lang: () => 'en', motion: () => 'auto' };
FX.config = (o) => Object.assign(opts, o);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const motionMedia = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)'); } catch { return null; } })();
FX.reduce = () => opts.motion() === 'on' || (opts.motion() !== 'off' && !!(motionMedia && motionMedia.matches));

/* ---------- audio graph ---------- */
let ac = null, out, master, sfxBus, musBus, voxBus, verbIn, noiseBuf = null;
function ctx() {
  if (!AC) return null;
  if (!ac) {
    try { ac = new AC(); } catch { return null; }
    const comp = ac.createDynamicsCompressor();
    comp.threshold.value = -16; comp.knee.value = 8; comp.ratio.value = 5; comp.attack.value = 0.003; comp.release.value = 0.18;
    master = ac.createGain(); master.gain.value = 0.85;
    master.connect(comp); comp.connect(ac.destination); out = comp;
    sfxBus = bus(0.7); musBus = bus(0); voxBus = bus(1.15);
    // small arena reverb (synthetic impulse) for the announcer and big hits
    const conv = ac.createConvolver(); conv.buffer = impulse(1.8, 2.6);
    verbIn = ac.createGain(); verbIn.gain.value = 0.22; verbIn.connect(conv); conv.connect(master);
    setTimeout(preloadVoice, 50);
  }
  if (ac.state === 'suspended') ac.resume().catch(() => {});
  return ac;
}
FX.unlock = () => { if (opts.sound()) ctx(); };
function bus(v) { const g = ac.createGain(); g.gain.value = v; g.connect(master); return g; }
function impulse(sec, decay) {
  const n = Math.floor(ac.sampleRate * sec), b = ac.createBuffer(2, n, ac.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay); }
  return b;
}
function noise() {
  if (!noiseBuf) { const n = Math.floor(ac.sampleRate * 1.5); noiseBuf = ac.createBuffer(1, n, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; }
  const s = ac.createBufferSource(); s.buffer = noiseBuf; return s;
}
// gain envelope: up to `peak` in `a` s, then down to silence in `d` s
function env(t, peak, a, d, dest) {
  const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  g.connect(dest); return g;
}
// gain envelope with a sustain: up in a, hold until t+len-r, down in r
function hold(t, peak, a, len, r, dest) {
  const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(peak, t + a); g.gain.setValueAtTime(peak, t + Math.max(a, len - r)); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  g.connect(dest); return g;
}
function osc(type, f, t, dur, dest, f2) {
  const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  o.connect(dest); o.start(t); o.stop(t + dur + 0.05); return o;
}
function filt(type, f, q, dest) { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; if (q != null) b.Q.value = q; b.connect(dest); return b; }
function nz(t, dur, dest, rate = 1) { const s = noise(); s.playbackRate.value = rate; s.connect(dest); s.start(t, Math.random() * 0.6); s.stop(t + dur + 0.05); return s; }
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

/* ---------- sound effects ---------- */
function brass(t, freqs, d, v = 0.12) {
  const f = filt('lowpass', 700, 1, env(t, v, 0.04, d, sfxBus));
  f.frequency.setValueAtTime(700, t); f.frequency.linearRampToValueAtTime(3200, t + 0.06); f.frequency.exponentialRampToValueAtTime(1400, t + 0.04 + d);
  const fv = filt('lowpass', 1800, 0.7, env(t, v * 0.6, 0.04, d, verbIn));
  freqs.forEach((fr) => { osc('sawtooth', fr, t, d + 0.05, f); osc('sawtooth', fr * 1.006, t, d + 0.05, f); osc('sawtooth', fr, t, d, fv); });
}
const R = {
  shot(t, v = 1) { // dry shot: crack + body + tail in the room
    nz(t, 0.08, filt('bandpass', 2600, 0.6, env(t, 0.5 * v, 0.001, 0.07, sfxBus)));
    osc('sine', 190, t, 0.14, env(t, 0.65 * v, 0.002, 0.13, sfxBus), 45);
    nz(t, 0.25, filt('lowpass', 900, 0.5, env(t, 0.25 * v, 0.002, 0.22, verbIn)));
  },
  ping(t, f = 1850, v = 0.25, d = 0.35) { // steel plate ring
    osc('sine', f, t, d, env(t, v, 0.001, d, sfxBus));
    osc('sine', f * 1.51, t, d * 0.7, env(t, v * 0.45, 0.001, d * 0.6, sfxBus));
    osc('sine', f, t, d, env(t, v * 0.4, 0.001, d, verbIn));
  },
  hit(t) { R.shot(t, 0.8); R.ping(t + 0.012, 1700 + Math.random() * 220, 0.2, 0.28); },
  bull(t) { R.shot(t, 1); R.ping(t + 0.01, 2349, 0.28, 0.6); R.ping(t + 0.07, 3136, 0.18, 0.6); },
  gold(t) { R.shot(t, 0.9); [1568, 2093, 2637, 3136].forEach((f, i) => R.ping(t + 0.02 + i * 0.045, f, 0.15, 0.3)); },
  miss(t) { R.shot(t, 0.5); },
  star(t) { // laser zap
    osc('sine', 2300, t, 0.14, env(t, 0.28, 0.002, 0.13, sfxBus), 650);
    osc('triangle', 1100, t, 0.22, env(t, 0.14, 0.002, 0.2, verbIn), 1700);
    nz(t, 0.05, filt('highpass', 4000, 0.7, env(t, 0.18, 0.001, 0.04, sfxBus)));
  },
  wrong(t) { const g = filt('lowpass', 1200, 1, env(t, 0.2, 0.005, 0.3, sfxBus)); osc('sawtooth', 110, t, 0.32, g); osc('sawtooth', 116, t, 0.32, g); },
  trap(t) { R.wrong(t); const g = filt('lowpass', 900, 1, env(t + 0.14, 0.2, 0.005, 0.28, sfxBus)); osc('sawtooth', 92, t + 0.14, 0.3, g); osc('square', 97, t + 0.14, 0.3, g); },
  brk(t) { osc('triangle', 420, t, 0.25, env(t, 0.12, 0.004, 0.22, sfxBus), 160); },
  go(t) { osc('square', 1320, t, 0.06, filt('lowpass', 4000, 0.7, env(t, 0.1, 0.001, 0.06, sfxBus))); },
  tick(t) {
    osc('square', 880, t, 0.06, filt('lowpass', 3000, 0.7, env(t, 0.15, 0.001, 0.06, sfxBus)));
    nz(t, 0.03, filt('highpass', 5000, 0.7, env(t, 0.1, 0.001, 0.03, sfxBus)));
  },
  boom(t, v = 1) {
    osc('sine', 95, t, 0.6, env(t, 0.9 * v, 0.003, 0.55, sfxBus), 32);
    nz(t, 0.4, filt('lowpass', 500, 0.7, env(t, 0.4 * v, 0.003, 0.35, verbIn)));
  },
  horn(t) { // start horn: bright brass chord + hit
    const f = filt('lowpass', 600, 2, env(t, 0.26, 0.01, 0.7, sfxBus));
    f.frequency.setValueAtTime(600, t); f.frequency.exponentialRampToValueAtTime(4000, t + 0.12); f.frequency.exponentialRampToValueAtTime(1200, t + 0.7);
    [220, 277.2, 329.6, 440].forEach((fr) => { osc('sawtooth', fr, t, 0.75, f); osc('sawtooth', fr * 1.007, t, 0.75, f); });
    R.boom(t, 0.6);
  },
  riser(t, up = 1) { // streak up: noise sweep + glide + ring
    const f = filt('bandpass', 500, 2, env(t, 0.2, 0.25, 0.12, sfxBus));
    f.frequency.setValueAtTime(500, t); f.frequency.exponentialRampToValueAtTime(5000, t + 0.35); nz(t, 0.4, f);
    osc('sawtooth', 300 * up, t, 0.4, filt('lowpass', 2500, 1, env(t, 0.07, 0.3, 0.1, sfxBus)), 900 * up);
    R.ping(t + 0.36, 1568 * up, 0.16, 0.4);
  },
  key(t, f = 523) { osc('triangle', f, t, 0.24, env(t, 0.22, 0.003, 0.22, sfxBus)); osc('sine', f * 2, t, 0.12, env(t, 0.07, 0.002, 0.1, sfxBus)); osc('triangle', f, t, 0.3, env(t, 0.08, 0.003, 0.3, verbIn)); },
  correct(t) { [784, 988, 1319].forEach((f, i) => R.key(t + i * 0.06, f)); },
  sum(t) { R.ping(t, 1319, 0.13, 0.25); R.ping(t + 0.1, 1760, 0.13, 0.35); },
  save(t) { R.ping(t, 1047, 0.16, 0.3); R.ping(t + 0.1, 1568, 0.16, 0.5); },
  whoosh(t) { const f = filt('bandpass', 300, 1.2, env(t, 0.16, 0.15, 0.2, sfxBus)); f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(3500, t + 0.32); nz(t, 0.4, f); },
  stamp(t) { R.boom(t, 1.2); R.shot(t, 0.8); nz(t, 0.12, filt('bandpass', 1200, 0.8, env(t, 0.35, 0.001, 0.1, sfxBus))); },
  cheer(t, len = 3.2, v = 1) { // crowd roar + applause
    const g = hold(t, 0.3 * v, 0.35, len, len * 0.5, sfxBus), gv = hold(t, 0.12 * v, 0.35, len, len * 0.5, verbIn);
    [[620, 0.9, 0.9], [1450, 1.2, 1.1], [2600, 1.4, 1.3]].forEach(([f, q, rate], i) => {
      const b = filt('bandpass', f, q, g), bv = filt('bandpass', f, q, gv);
      const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 0.5 + i * 0.37; lg.gain.value = f * 0.28;
      lfo.connect(lg); lg.connect(b.frequency); lfo.start(t); lfo.stop(t + len + 0.1);
      nz(t, len, b, rate); nz(t, len, bv, rate);
    });
    const n = Math.round(55 * len * v);
    for (let i = 0; i < n; i++) {
      const ct = t + 0.08 + Math.random() * len * 0.8;
      nz(ct, 0.03, filt('bandpass', 1600 + Math.random() * 1800, 1.4, env(ct, 0.05 + Math.random() * 0.07, 0.001, 0.02 + Math.random() * 0.025, sfxBus)));
    }
  },
  fanfare(t) { brass(t, [392, 494, 587], 0.13); brass(t + 0.16, [392, 494, 587], 0.13); brass(t + 0.32, [523, 659, 784, 1047], 1.5, 0.14); R.boom(t + 0.32, 0.8); },
  outro(t) { brass(t, [330, 392, 494], 0.45, 0.06); brass(t + 0.5, [294, 370, 440], 1.1, 0.05); },
};
FX.sfx = (name, ...a) => {
  if (!opts.sound()) return;
  const c = ctx(); if (!c || !R[name]) return;
  try { R[name](c.currentTime + 0.005, ...a); } catch {}
};
FX.buzz = (ms) => { try { if (!FX.reduce() && opts.sound() && navigator.vibrate) navigator.vibrate(ms); } catch {} };

/* ---------- music: a generated esports loop, three intensities ---------- */
// Am – F – C – G, chord tones + bass root (MIDI)
const PROG = [[57, 60, 64, 45], [53, 57, 60, 41], [55, 60, 64, 48], [55, 59, 62, 43]];
const LEVEL = [{ bpm: 104, vol: 0.2, cut: 900 }, { bpm: 124, vol: 0.32, cut: 1400 }, { bpm: 142, vol: 0.36, cut: 2600 }];
const M = { on: false, level: 0, bpm: 104, step: 0, next: 0, timer: 0 };
function playStep(s, t) {
  const L = M.level, i = s % 16, ch = PROG[Math.floor(s / 16) % 4], sp = 60 / M.bpm / 4, cut = LEVEL[L].cut;
  if (i === 0) { // pad for the whole bar
    const len = sp * 16, f = filt('lowpass', cut, 0.8, hold(t, 0.045, 0.3, len + 0.25, 0.5, musBus));
    ch.slice(0, 3).forEach((m) => { osc('sawtooth', mtof(m), t, len + 0.25, f); osc('sawtooth', mtof(m) * 1.008, t, len + 0.25, f); });
  }
  const arpEvery = L === 2 ? 1 : 2;
  if (i % arpEvery === 0) {
    const n = ch[(i / arpEvery) % 3] + (L === 2 && i % 4 === 2 ? 24 : 12);
    osc(L === 0 ? 'triangle' : 'square', mtof(n), t, sp * 1.6, filt('lowpass', cut * 1.6, 1, env(t, L === 0 ? 0.05 : 0.03, 0.003, sp * 1.5, musBus)));
  }
  const hat = (v, d) => nz(t, d, filt('highpass', 7000, 0.7, env(t, v, 0.001, d, musBus)));
  if (L === 0 && i % 4 === 2) hat(0.025, 0.04);
  if (L >= 1) hat(i % 2 ? 0.018 : 0.035, 0.035);
  if (L === 2 && i % 4 === 2) hat(0.04, 0.13);
  if (L >= 1 && (i % 4 === 0 || (L === 2 && i === 14))) osc('sine', 150, t, 0.28, env(t, 0.85, 0.001, 0.26, musBus), 42);
  if (L >= 1 && (i === 4 || i === 12)) {
    for (let k = 0; k < 3; k++) nz(t + k * 0.011, 0.08, filt('bandpass', 1500, 0.9, env(t + k * 0.011, 0.22, 0.001, 0.07, musBus)));
    nz(t, 0.2, filt('bandpass', 1500, 0.9, env(t, 0.08, 0.001, 0.18, verbIn)));
  }
  if (L >= 1 && (L === 2 ? i % 2 === 0 : i % 4 === 2)) {
    const m = ch[3] + (L === 2 && i % 4 === 2 ? 12 : 0), f = filt('lowpass', 500, 4, env(t, 0.16, 0.003, sp * 1.8, musBus));
    f.frequency.setValueAtTime(1300, t); f.frequency.exponentialRampToValueAtTime(300, t + sp * 1.8);
    osc('sawtooth', mtof(m), t, sp * 1.9, f); osc('square', mtof(m - 12), t, sp * 1.9, f);
  }
}
function sched() {
  if (!M.on || !ac) return;
  if (M.next < ac.currentTime - 0.3) M.next = ac.currentTime + 0.05; // tab was asleep: don't burst
  while (M.next < ac.currentTime + 0.14) {
    try { playStep(M.step, M.next); } catch {}
    M.next += 60 / M.bpm / 4; M.step = (M.step + 1) % 64;
    if (M.step % 16 === 0) M.bpm = LEVEL[M.level].bpm; // tempo changes land on the bar
  }
}
FX.music = (lvl) => { // 'menu' | 'play' | 'final' | 'off'
  const L = { menu: 0, play: 1, final: 2 }[lvl];
  if (L == null || !opts.sound() || !opts.music()) { FX.musicOff(); return; }
  const c = ctx(); if (!c) return;
  M.level = L;
  musBus.gain.cancelScheduledValues(c.currentTime); musBus.gain.setTargetAtTime(LEVEL[L].vol, c.currentTime, 0.4);
  if (!M.on) { M.on = true; M.bpm = LEVEL[L].bpm; M.next = c.currentTime + 0.08; M.step = 0; M.timer = setInterval(sched, 25); }
};
FX.musicOff = (fade = 0.5) => {
  if (!M.on) return; M.on = false; clearInterval(M.timer);
  if (ac) { musBus.gain.cancelScheduledValues(ac.currentTime); musBus.gain.setTargetAtTime(0, ac.currentTime, fade / 3); }
};
FX.musicLevel = () => (M.on ? ['menu', 'play', 'final'][M.level] : 'off');

/* ---------- announcer ---------- */
const VO = { buf: {}, last: {}, until: 0, pri: 0, src: null };
function voiceBuf(key, lang = opts.lang()) {
  const id = lang + '_' + key;
  if (VO.buf[id]) return VO.buf[id];
  const b64 = (window.PON_VOICE || {})[id]; if (!b64) return null;
  const bytes = Uint8Array.from(atob(b64), (ch) => ch.charCodeAt(0));
  VO.buf[id] = new Promise((ok) => { try { const p = ac.decodeAudioData(bytes.buffer, ok, () => ok(null)); if (p && p.catch) p.catch(() => ok(null)); } catch { ok(null); } });
  return VO.buf[id];
}
function preloadVoice() {
  if (!ac || !window.PON_VOICE) return;
  const keys = Object.keys(window.PON_VOICE).filter((k) => k.startsWith(opts.lang() + '_')).map((k) => k.slice(opts.lang().length + 1));
  keys.forEach((k, i) => setTimeout(() => voiceBuf(k), i * 20));
}
FX.preloadVoice = () => { if (ac) preloadVoice(); };
// pri: 1 = flavour (skipped if anyone is talking), 2 = important (cuts flavour), 3 = must play
FX.say = (key, o = {}) => {
  const pri = o.pri || 1, gap = o.gap || 0;
  if (!opts.sound() || !opts.voice()) return;
  const c = ctx(); if (!c) return;
  const now = c.currentTime;
  if (gap && VO.last[key] && now - VO.last[key] < gap) return;
  if (now < VO.until && pri <= VO.pri && pri < 3) return;
  const p = voiceBuf(key); if (!p) return;
  VO.last[key] = now; VO.pri = pri; VO.until = now + 0.8;
  p.then((buf) => {
    if (!buf) return;
    const t = c.currentTime + 0.01 + (o.delay || 0);
    if (VO.src && pri >= VO.pri) { try { VO.src.stop(t); } catch {} }
    const s = c.createBufferSource(); s.buffer = buf;
    const hp = filt('highpass', 130, 0.7, voxBus), send = ac.createGain(); send.gain.value = 0.55; hp.connect(send); send.connect(verbIn);
    s.connect(hp); s.start(t);
    VO.src = s; VO.pri = pri; VO.until = t + buf.duration;
    if (M.on) { // duck the music under the voice
      const v = LEVEL[M.level].vol;
      musBus.gain.cancelScheduledValues(t); musBus.gain.setTargetAtTime(v * 0.35, t, 0.04); musBus.gain.setTargetAtTime(v, t + buf.duration, 0.25);
    }
  });
};
FX.stopVoice = () => { if (VO.src) { try { VO.src.stop(); } catch {} } VO.until = 0; };

/* ---------- recording tap (score clip) ---------- */
FX.recordAudio = () => {
  const c = ctx(); if (!c || !c.createMediaStreamDestination) return null;
  const d = c.createMediaStreamDestination(); out.connect(d);
  return { stream: d.stream, stop() { try { out.disconnect(d); } catch {} } };
};

/* ---------- screen shake (once per hit, never looping) ---------- */
const SH = new Map(); let shRun = false;
FX.shake = (el, mag = 4) => {
  if (!el || FX.reduce()) return;
  const s = SH.get(el) || { e: 0, mag: 0 };
  s.mag = Math.max(mag, s.e > 0.15 ? s.mag : 0); s.e = 1; SH.set(el, s);
  if (!shRun) { shRun = true; requestAnimationFrame(shLoop); }
};
function shLoop() {
  for (const [el, s] of SH) {
    if (FX.reduce()) { el.style.translate = ''; SH.delete(el); continue; }
    s.e *= 0.8;
    if (s.e < 0.04) { el.style.translate = ''; SH.delete(el); continue; }
    const a = s.mag * s.e; el.style.translate = `${((Math.random() * 2 - 1) * a).toFixed(1)}px ${((Math.random() * 2 - 1) * a).toFixed(1)}px`;
  }
  if (SH.size) requestAnimationFrame(shLoop); else shRun = false;
}

/* ---------- slow motion on a bullseye (game clock only) ---------- */
let sm = { start: 0, hold: 0, ease: 0, until: 0 };
FX.slowmo = (holdMs = 170, easeMs = 260) => { if (FX.reduce()) return; const n = performance.now(); sm = { start: n, hold: holdMs, ease: easeMs, until: n + holdMs + easeMs }; };
FX.timeScale = (now = performance.now()) => {
  if (FX.reduce()) { sm.until = 0; return 1; }
  if (now >= sm.until) return 1;
  const k = now - sm.start; if (k < sm.hold) return 0.28;
  return 0.28 + 0.72 * clamp((k - sm.hold) / sm.ease, 0, 1);
};

/* ---------- hit particles: sparks and rings, drawn by each round's canvas ---------- */
FX.particles = () => {
  const P = [];
  return {
    burst(x, y, colors, n = 14, speed = 0.36) {
      if (FX.reduce()) return;
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, v = speed * (0.35 + Math.random());
        P.push({ kind: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.07, life: 360 + Math.random() * 280, age: 0, c: colors[i % colors.length], w: 2 + Math.random() * 2.5 });
      }
    },
    ring(x, y, r0, color, w = 4, life = 320) { P.push({ kind: 'ring', x, y, r0, c: color, w, life, age: 0 }); },
    draw(cx, dt) {
      for (let i = P.length - 1; i >= 0; i--) {
        const p = P[i]; if (p.kind === 'spark' && FX.reduce()) { P.splice(i, 1); continue; } p.age += dt;
        if (p.age >= p.life) { P.splice(i, 1); continue; }
        const k = p.age / p.life; cx.globalAlpha = 1 - k;
        if (p.kind === 'ring') {
          cx.strokeStyle = p.c; cx.lineWidth = p.w * (1 - k) + 0.5;
          cx.beginPath(); cx.arc(p.x, p.y, p.r0 * (FX.reduce() ? 1 : 1 + k * 1.1), 0, Math.PI * 2); cx.stroke();
        } else {
          p.vy += 0.0009 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
          cx.strokeStyle = p.c; cx.lineWidth = p.w * (1 - k * 0.6); cx.lineCap = 'round';
          cx.beginPath(); cx.moveTo(p.x, p.y); cx.lineTo(p.x - p.vx * 26, p.y - p.vy * 26); cx.stroke();
        }
      }
      cx.globalAlpha = 1;
    },
    clear() { P.length = 0; },
  };
};

/* ---------- confetti: one burst, then gone ---------- */
let confId = 0;
FX.confetti = (cv, colors = ['#19c3ff', '#ffc94d', '#ff3d9a', '#eef4ff', '#3ddc97']) => {
  if (!cv || FX.reduce()) return;
  const r = cv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = Math.max(1, r.width * dpr); cv.height = Math.max(1, r.height * dpr);
  const cx = cv.getContext('2d'); cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const W = r.width, H = r.height, n = 180, id = ++confId;
  const C = Array.from({ length: n }, (_, i) => ({
    x: W * (i % 2 ? 0.12 : 0.88) + (Math.random() - 0.5) * W * 0.1, y: H * 0.95,
    vx: (i % 2 ? 1 : -1) * (0.15 + Math.random() * 0.55), vy: -(0.9 + Math.random() * 0.9),
    r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.02, w: 6 + Math.random() * 6, h: 10 + Math.random() * 9, c: colors[i % colors.length],
  }));
  let last = performance.now(); const t0 = last;
  const f = (now) => {
    if (id !== confId) return;
    if (FX.reduce()) { cx.clearRect(0, 0, W, H); return; }
    const dt = Math.min(40, now - last); last = now; const age = now - t0;
    cx.clearRect(0, 0, W, H);
    cx.globalAlpha = clamp(1 - (age - 3800) / 900, 0, 1);
    for (const p of C) {
      p.vy = Math.min(p.vy + 0.0016 * dt, 0.22); p.vx *= 0.992;
      p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt;
      cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r); cx.scale(1, Math.cos(p.r * 3) || 0.1);
      cx.fillStyle = p.c; cx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); cx.restore();
    }
    cx.globalAlpha = 1;
    if (age < 4800) requestAnimationFrame(f); else cx.clearRect(0, 0, W, H);
  };
  requestAnimationFrame(f);
};
FX.confettiStop = () => { confId++; };
})();
