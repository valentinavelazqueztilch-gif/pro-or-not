/* Pro or Not? — a 60-second esports skill check for an event booth.
   Three rounds (reflexes, aim, call memory), a pro benchmark, a daily
   leaderboard, a 2-player hot-seat duel and a QR score card.
   Plain JS, no build step, works offline. */
(() => {
'use strict';

/* ---------- config ---------- */
const CFG_KEY = 'pon_cfg';
const cfg = Object.assign({ event: '', lang: 'es', sound: '1', url: '' }, load(CFG_KEY, {}));

/* ---------- icons ---------- */
const SVG = (p, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" ${extra}>${p}</svg>`;
const ICON = {
  bolt: SVG('<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>'),
  cross: SVG('<circle cx="12" cy="12" r="7"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>'),
  arrows: SVG('<path d="M12 3v7M9 6l3-3 3 3M12 21v-7M9 18l3 3 3-3M3 12h5M21 12h-5"/>'),
  up: SVG('<path d="M12 19V5M5 12l7-7 7 7"/>', 'stroke-width="2.8"'),
  down: SVG('<path d="M12 5v14M5 12l7 7 7-7"/>', 'stroke-width="2.8"'),
  left: SVG('<path d="M19 12H5M12 5l-7 7 7 7"/>', 'stroke-width="2.8"'),
  right: SVG('<path d="M5 12h14M12 5l7 7-7 7"/>', 'stroke-width="2.8"'),
  chevUp: SVG('<path d="m6 15 6-6 6 6"/>', 'stroke-width="3"'),
  chevDown: SVG('<path d="m6 9 6 6 6-6"/>', 'stroke-width="3"'),
  trophy: SVG('<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3"/>'),
  shield: SVG('<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/>'),
  hand: SVG('<path d="M9 11V5a1.5 1.5 0 0 1 3 0v5M12 10V4a1.5 1.5 0 0 1 3 0v6M15 10V6a1.5 1.5 0 0 1 3 0v8a6 6 0 0 1-6 6h-1a6 6 0 0 1-5-2.7L3.5 13a1.6 1.6 0 0 1 2.6-1.8L9 14"/>'),
};

/* ---------- i18n ---------- */
const T = {
  es: {
    chip: 'Desafío esports · 60 segundos',
    headline: '¿Tenés reflejos<br>de <em>pro</em>?',
    sub: '3 pruebas rápidas. Al final, tu puntaje se compara con el de un jugador profesional.',
    step1: 'Reflejos', step1d: 'Tocá apenas se pone azul',
    step2: 'Puntería', step2d: 'Acertá a los blancos',
    step3: 'Memoria', step3d: 'Repetí la jugada',
    play: 'Jugar', duel: 'Duelo de a 2', today: 'Ranking de hoy', proline: 'Puntaje de un pro',
    record: 'Récord del día', norecord: 'Todavía nadie jugó hoy. ¡El primer puntaje es el récord!',
    players: (n) => `${n} ${n === 1 ? 'jugador' : 'jugadores'}`,
    ready: '¡Estoy listo!', points: 'Puntos', yourscore: 'Tu puntaje',
    initials: 'Poné tus iniciales', save: 'Guardar en el ranking', scan: 'Llevate tu puntaje',
    scan2: 'Escaneá con la cámara del celular', again: 'Jugar de nuevo',
    duelres: 'Resultado del duelo', download: 'Guardar imagen', tryit: 'Probalo vos',
    stepOf: (n) => `Prueba ${n} de 3`,
    r1: 'Reflejos', r1how: 'Mirá el recuadro. Cuando se ponga <em>azul</em>, tocalo lo más rápido que puedas.',
    r1rules: ['Son 5 intentos', 'Si tocás antes de tiempo, perdés puntos', 'Un pro reacciona en unos 210 ms'],
    r2: 'Puntería', r2how: 'Van a aparecer <em>blancos</em> en la pantalla. Tocalos antes de que se achiquen y desaparezcan.',
    r2rules: ['Dura 20 segundos', 'Cada acierto suma', 'Tocar donde no hay nada baja tu precisión'],
    r3: 'Memoria de jugadas', r3how: 'Se van a iluminar unas <em>flechas</em>. Mirá el orden y después repetilo tocando las flechas.',
    r3rules: ['Dura 25 segundos', 'Cada jugada que acertás es más larga', 'También podés usar las flechas del teclado'],
    d1a: 'Esperá', d1b: '¡Tocá!', d2a: 'Aparece', d2b: 'Tocalo', d3a: 'Mirá', d3b: 'Repetí',
    tip1: 'Tocá apenas se ponga azul', tip2: 'Tocá los blancos', tip3: 'Mirá y repetí la jugada',
    wait: 'Esperá…', waitSub: 'Todavía no toques', go: '¡Ahora!', goSub: 'Tocá ya',
    early: 'Muy pronto', earlySub: 'Tocaste antes de tiempo · se cuenta como lento',
    rate: (ms) => ms < 250 ? '¡Rapidísimo!' : ms < 330 ? 'Muy rápido' : ms < 420 ? 'Bien' : 'Un poco lento',
    hitsLbl: (n) => `Aciertos: ${n}`,
    watch: 'Mirá la jugada', yourTurn: 'Ahora repetila', nice: '¡Correcto! Va una más larga', oops: 'Error · va otra',
    tierRookie: 'Novato', tierContender: 'Competidor', tierSemi: 'Semi-pro', tierPro: 'Nivel pro',
    msgPro: (d) => `¡Le ganaste al pro por <b>${d}</b> puntos!`,
    msgBelow: (d) => `Te faltaron <b>${d}</b> puntos para llegar al nivel pro.`,
    pos: (p, n) => `Puesto ${p} de ${n} hoy`, posFirst: 'Sos el primer puntaje del día',
    sReflex: 'Reflejos', sAim: 'Puntería', sMem: 'Memoria',
    vReflex: (ms) => `${ms} ms`, vAim: (h) => `${h} aciertos`, vMem: (b) => `${b} flechas`,
    proRef: 'Pro', player: (n) => `Jugador ${n}`, wins: (n) => `¡Gana el ${n}!`, tie: '¡Empate!',
    handTitle: 'Turno del jugador 2', handHow: (s) => `El jugador 1 hizo <em>${s}</em> puntos. Pasale el lugar al jugador 2.`,
    go2: '¡Empezar!',
  },
  en: {
    chip: 'Esports skill check · 60 seconds',
    headline: 'Do you have<br><em>pro</em> reflexes?',
    sub: '3 quick tests. At the end, your score is compared with a professional player.',
    step1: 'Reflexes', step1d: 'Tap as soon as it turns blue',
    step2: 'Aim', step2d: 'Hit the targets',
    step3: 'Memory', step3d: 'Repeat the call',
    play: 'Play', duel: '2-player duel', today: "Today's ranking", proline: 'Pro score',
    record: 'Record of the day', norecord: 'Nobody has played yet today. The first score is the record!',
    players: (n) => `${n} ${n === 1 ? 'player' : 'players'}`,
    ready: "I'm ready!", points: 'Points', yourscore: 'Your score',
    initials: 'Enter your initials', save: 'Save to ranking', scan: 'Take your score with you',
    scan2: 'Scan with your phone camera', again: 'Play again',
    duelres: 'Duel result', download: 'Save image', tryit: 'Try it yourself',
    stepOf: (n) => `Test ${n} of 3`,
    r1: 'Reflexes', r1how: 'Watch the box. When it turns <em>blue</em>, tap it as fast as you can.',
    r1rules: ['5 tries', 'Tapping too early costs you points', 'A pro reacts in about 210 ms'],
    r2: 'Aim', r2how: '<em>Targets</em> will pop up on screen. Tap them before they shrink and vanish.',
    r2rules: ['Lasts 20 seconds', 'Every hit scores', 'Tapping empty space lowers your accuracy'],
    r3: 'Call memory', r3how: '<em>Arrows</em> will light up. Watch the order, then repeat it by tapping the arrows.',
    r3rules: ['Lasts 25 seconds', 'Every correct call gets longer', 'Keyboard arrows work too'],
    d1a: 'Wait', d1b: 'Tap!', d2a: 'It appears', d2b: 'Tap it', d3a: 'Watch', d3b: 'Repeat',
    tip1: 'Tap as soon as it turns blue', tip2: 'Tap the targets', tip3: 'Watch and repeat the call',
    wait: 'Wait…', waitSub: "Don't tap yet", go: 'Now!', goSub: 'Tap now',
    early: 'Too soon', earlySub: 'You tapped early · counts as slow',
    rate: (ms) => ms < 250 ? 'Lightning fast!' : ms < 330 ? 'Very fast' : ms < 420 ? 'Good' : 'A bit slow',
    hitsLbl: (n) => `Hits: ${n}`,
    watch: 'Watch the call', yourTurn: 'Now repeat it', nice: 'Correct! Next one is longer', oops: 'Wrong · next one',
    tierRookie: 'Rookie', tierContender: 'Contender', tierSemi: 'Semi-pro', tierPro: 'Pro level',
    msgPro: (d) => `You beat the pro by <b>${d}</b> points!`,
    msgBelow: (d) => `You were <b>${d}</b> points away from pro level.`,
    pos: (p, n) => `Rank ${p} of ${n} today`, posFirst: 'First score of the day',
    sReflex: 'Reflexes', sAim: 'Aim', sMem: 'Memory',
    vReflex: (ms) => `${ms} ms`, vAim: (h) => `${h} hits`, vMem: (b) => `${b} arrows`,
    proRef: 'Pro', player: (n) => `Player ${n}`, wins: (n) => `${n} wins!`, tie: "It's a tie!",
    handTitle: "Player 2's turn", handHow: (s) => `Player 1 scored <em>${s}</em> points. Hand over to player 2.`,
    go2: 'Start!',
  },
};
const t = (k, ...a) => { const v = (T[cfg.lang] || T.es)[k] ?? T.en[k]; return typeof v === 'function' ? v(...a) : v; };
const fmt = (n) => Number(n).toLocaleString(cfg.lang === 'es' ? 'es-PY' : 'en-US');

/* ---------- scoring ---------- */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ROUND = { reflexTries: 5, aimTime: 20000, memTime: 25000 };
const score = {
  reflex: (avg) => Math.round(clamp((550 - avg) / (550 - 170), 0, 1) * 1000),
  aim: (hits, acc) => Math.round(clamp(hits * 32 + acc * 250, 0, 1000)),
  mem: (pts) => Math.round(clamp(pts, 0, 1000)),
};
// Pro benchmark: what a strong competitive player is expected to reach (editable estimate).
const PRO = { reflexAvg: 210, aimHits: 22, aimAcc: 0.9, memBest: 8 };
const proMemPts = (() => { let s = 0; for (let L = 3; L <= PRO.memBest; L++) s += L * 30; return s; })();
const PRO_PTS = { reflex: score.reflex(PRO.reflexAvg), aim: score.aim(PRO.aimHits, PRO.aimAcc), mem: score.mem(proMemPts) };
PRO_PTS.total = PRO_PTS.reflex + PRO_PTS.aim + PRO_PTS.mem;

/* ---------- storage ---------- */
function load(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } }
function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
const dayKey = () => 'pon_board_' + new Date().toISOString().slice(0, 10);
const board = () => load(dayKey(), []);

/* ---------- dom ---------- */
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
let current = null;
const A = () => window.Arena || { mode() {}, screen() {}, bar() {}, react() {}, celebrate() {} };
const SHOT = { 's-attract': 'attract', 's-intro': 'intro', 's-play': 'play', 's-results': 'results', 's-duel': 'results', 's-card': 'card', 's-op': 'attract' };
function show(id) {
  $$('.screen').forEach((s) => s.classList.toggle('on', s.id === id)); current = id;
  document.body.dataset.screen = id; A().mode(SHOT[id] || 'attract');
}
function applyI18n() {
  document.documentElement.lang = cfg.lang;
  $$('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  $$('[data-i18n-html]').forEach((el) => { el.innerHTML = t(el.dataset.i18nHtml); });
  $$('[data-icon]').forEach((el) => { el.innerHTML = ICON[el.dataset.icon]; });
  $$('.lang button').forEach((b) => b.classList.toggle('on', b.dataset.lang === cfg.lang));
  $$('.key').forEach((k) => { k.innerHTML = ICON[k.dataset.dir]; });
  $('#event-name').textContent = cfg.event;
  $('#pro-score').textContent = fmt(PRO_PTS.total);
}

/* ---------- sound ---------- */
let ac = null;
function beep(f = 660, d = 0.08, type = 'sine', v = 0.15) {
  if (cfg.sound !== '1') return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(v, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + d);
    o.connect(g).connect(ac.destination); o.start(); o.stop(ac.currentTime + d + 0.02);
  } catch {}
}

/* ---------- input routing ---------- */
// Every input source funnels into act(kind, data): 'tap', 'dir', 'confirm', 'letter', 'back'.
let handler = null;
let lastInput = performance.now();
function act(kind, data) { lastInput = performance.now(); if (handler) handler(kind, data); }

window.addEventListener('keydown', (e) => {
  if (current === 's-op' && e.target.matches('input,select')) return;
  const k = e.key;
  if ((k === 'o' || k === 'O') && current !== 's-results') { if (current !== 's-op') openOp(); return; }
  if (k === ' ' || k === 'Enter') { e.preventDefault(); if (e.repeat) return; act('tap'); act('confirm'); return; }
  const dir = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }[k];
  if (dir) { e.preventDefault(); act('dir', dir); return; }
  if (/^[a-zA-Z0-9]$/.test(k)) act('letter', k.toUpperCase());
  if (k === 'Backspace') act('back');
});

// Gamepad: A = tap/confirm, D-pad = directions, left stick = aim cursor.
const pad = { prev: [], x: 0.5, y: 0.5, active: false };
function pollPad(dt) {
  const gp = (navigator.getGamepads ? [...navigator.getGamepads()] : []).find(Boolean);
  if (!gp) return;
  const b = gp.buttons.map((x) => x.pressed);
  const edge = (i) => b[i] && !pad.prev[i];
  if (edge(0)) { act('tap', { pad: true }); act('confirm'); }
  if (edge(12)) act('dir', 'up'); if (edge(13)) act('dir', 'down');
  if (edge(14)) act('dir', 'left'); if (edge(15)) act('dir', 'right');
  const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
  if (Math.hypot(ax, ay) > 0.18) {
    pad.active = true; lastInput = performance.now();
    pad.x = clamp(pad.x + ax * dt * 0.0011, 0, 1); pad.y = clamp(pad.y + ay * dt * 0.0011, 0, 1);
  }
  pad.prev = b;
}

/* ---------- flow ---------- */
let mode = 'solo', players = [], playerIdx = 0, res = null, savedName = '';
const newResult = () => ({ reflex: { times: [], avg: 0, pts: 0 }, aim: { hits: 0, shots: 0, acc: 0, pts: 0 }, mem: { best: 0, pts: 0 }, total: 0 });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function attract() {
  mode = 'solo'; players = []; playerIdx = 0;
  renderBoard(); show('s-attract');
  A().screen({ title: 'PRO OR NOT?', sub: cfg.event || t('chip') });
  handler = (k) => { if (k === 'confirm') startSolo(); };
}
function startSolo() { mode = 'solo'; players = [newResult()]; playerIdx = 0; res = players[0]; runRounds(); }
function startDuel() { mode = 'duel'; players = [newResult(), newResult()]; playerIdx = 0; res = players[0]; runRounds(); }

async function runRounds() {
  handler = null;
  await intro(1); await roundReflex();
  await intro(2); await roundAim();
  await intro(3); await roundMemory();
  res.total = res.reflex.pts + res.aim.pts + res.mem.pts;
  if (mode === 'duel' && playerIdx === 0) { playerIdx = 1; res = players[1]; await handOver(); return runRounds(); }
  if (mode === 'duel') return duelResults();
  results();
}

/* ----- tutorial screen before each round ----- */
function demoHTML(n) {
  const step = (box, label, cls = '') => `<div class="demo-step"><div class="demo-box ${cls}">${box}</div><p>${label}</p></div>`;
  const arrow = '<span class="demo-arrow">→</span>';
  if (n === 1) return step(t('wait'), `1 · <b>${t('d1a')}</b>`) + arrow + step(ICON.hand, `2 · <b>${t('d1b')}</b>`, 'go');
  if (n === 2) return step(`<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="34" fill="#19c3ff"/><circle cx="50" cy="50" r="22" fill="#0d1b2e"/><circle cx="50" cy="50" r="9" fill="#eef4ff"/></svg>`, `1 · <b>${t('d2a')}</b>`)
    + arrow + step(`<svg viewBox="0 0 100 100" stroke="#eef4ff" stroke-width="7" stroke-linecap="round"><path d="M30 30l14 14M70 30L56 44M30 70l14-14M70 70L56 56"/></svg>`, `2 · <b>${t('d2b')}</b>`);
  const seq = (cls) => `<div class="demo-seq">${['up', 'right', 'down'].map((d) => `<i class="${cls}">${ICON[d]}</i>`).join('')}</div>`;
  return step(seq(''), `1 · <b>${t('d3a')}</b>`) + arrow + step(ICON.hand, `2 · <b>${t('d3b')}</b>`);
}
function intro(n) {
  return new Promise((done) => {
    show('s-intro');
    $('#countdown').classList.remove('on');
    $('#intro-step').textContent = (mode === 'duel' ? t('player', playerIdx + 1) + ' · ' : '') + t('stepOf', n);
    $('#intro-num').textContent = '0' + n;
    $('#intro-title').textContent = t('r' + n);
    $('#intro-text').innerHTML = t(`r${n}how`);
    $('#intro-rules').innerHTML = t(`r${n}rules`).map((r) => `<li>${r}</li>`).join('');
    $('#intro-demo').innerHTML = demoHTML(n);
    A().screen({ kicker: t('stepOf', n), big: '0' + n, sub: t('r' + n), accent: '#19c3ff' });
    $('#btn-ready span').textContent = t('ready');
    let started = false;
    const go = async () => {
      if (started) return; started = true; handler = null;
      const cd = $('#countdown'), num = $('#count-num'); cd.classList.add('on');
      for (let c = 3; c > 0; c--) { num.textContent = c; num.style.animation = 'none'; void num.offsetWidth; num.style.animation = ''; beep(440, 0.07); await sleep(750); }
      cd.classList.remove('on'); done();
    };
    $('#btn-ready').onclick = go;
    handler = (k) => { if (k === 'confirm') go(); };
  });
}
function handOver() {
  return new Promise((done) => {
    show('s-intro');
    $('#countdown').classList.remove('on');
    $('#intro-step').textContent = t('player', 2);
    $('#intro-num').textContent = 'P2';
    $('#intro-title').textContent = t('handTitle');
    $('#intro-text').innerHTML = t('handHow', fmt(players[0].total));
    $('#intro-rules').innerHTML = '';
    $('#intro-demo').innerHTML = `<div class="demo-step"><div class="demo-box">${ICON.hand}</div><p><b>${t('player', 2)}</b></p></div>`;
    $('#btn-ready span').textContent = t('go2');
    const go = () => { handler = null; done(); };
    $('#btn-ready').onclick = go; handler = (k) => { if (k === 'confirm') go(); };
  });
}

function playScreen(which, n) {
  show('s-play');
  $$('.stage>*').forEach((el) => el.classList.toggle('on', el.id === which));
  roundName = (mode === 'duel' ? t('player', playerIdx + 1) + ' · ' : '') + t('r' + n);
  $('#hud-round').textContent = t('stepOf', n) + ' · ' + t('r' + n);
  $('#hud-tip').textContent = t('tip' + n);
  $('#hud-player').textContent = mode === 'duel' ? 'P' + (playerIdx + 1) : '';
  $$('[data-i18n="points"]').forEach((e) => { e.textContent = t('points'); });
  setPoints(res.reflex.pts + res.aim.pts + res.mem.pts);
  setBar(1);
}
const setBar = (f) => { $('#hud-time').style.transform = `scaleX(${clamp(f, 0, 1)})`; A().bar(clamp(f, 0, 1)); };
let roundName = '';
const setPoints = (p) => { $('#hud-points').textContent = fmt(p); A().screen({ kicker: roundName, big: fmt(p), sub: t('points') }); };

/* ----- round 1: reflexes ----- */
function roundReflex() {
  return new Promise((done) => {
    playScreen('reflex', 1);
    const padEl = $('#reflex-pad'), lab = $('#reflex-label'), sub = $('#reflex-sub'), triesEl = $('#tries');
    let state = 'pause', goAt = 0, timer = 0, tries = 0; const marks = [];
    const drawTries = () => { triesEl.innerHTML = Array.from({ length: ROUND.reflexTries }, (_, i) => `<i class="${marks[i] || (i === tries ? 'cur' : '')}"></i>`).join(''); };
    const set = (cls, a, b) => { padEl.className = 'reflex-pad ' + cls; lab.textContent = a; sub.textContent = b || ''; };
    const arm = () => {
      state = 'wait'; drawTries(); set('wait', t('wait'), t('waitSub'));
      timer = setTimeout(() => { state = 'go'; goAt = performance.now(); set('go', t('go'), t('goSub')); beep(880, 0.05, 'square', 0.08); }, 1200 + Math.random() * 1800);
    };
    const record = (ms, ok) => {
      res.reflex.times.push(ms); marks[tries] = ok ? 'ok' : 'bad'; tries++;
      drawTries(); setBar(1 - tries / ROUND.reflexTries);
      if (tries >= ROUND.reflexTries) {
        const avg = res.reflex.times.reduce((a, b) => a + b, 0) / tries;
        res.reflex.avg = Math.round(avg); res.reflex.pts = score.reflex(avg);
        setPoints(res.reflex.pts);
        handler = null; setTimeout(done, 1100);
      } else setTimeout(arm, 1100);
    };
    handler = (k) => {
      if (k !== 'tap') return;
      if (state === 'wait') { clearTimeout(timer); state = 'pause'; beep(180, 0.15, 'sawtooth', 0.08); set('early', t('early'), t('earlySub')); A().react('miss'); record(600, false); return; }
      if (state === 'go') { const ms = Math.round(performance.now() - goAt); state = 'pause'; beep(1200, 0.05); set('done', ms + ' ms', t('rate', ms)); A().react(ms < 330 ? 'hit' : 'soft'); record(ms, true); }
    };
    drawTries(); setTimeout(arm, 300);
  });
}

/* ----- round 2: aim ----- */
function roundAim() {
  return new Promise((done) => {
    playScreen('aimwrap', 2);
    const cv = $('#aim'), cx = cv.getContext('2d'), countEl = $('#aim-count');
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let W = 0, H = 0;
    const fit = () => { const r = cv.getBoundingClientRect(); W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    fit();
    const R = () => clamp(Math.min(W, H) * 0.08, 28, 64);
    let targets = [], marks = [], start = performance.now(), nextSpawn = 0, running = true;
    pad.x = 0.5; pad.y = 0.5; pad.active = false;
    countEl.textContent = t('hitsLbl', 0);
    const spawn = (now) => {
      const r = R(), m = r + 8;
      targets.push({ x: m + Math.random() * (W - 2 * m), y: m + Math.random() * (H - 2 * m), born: now, life: 1500, r });
    };
    const radiusOf = (tg, now) => { const k = clamp(1 - (now - tg.born) / tg.life, 0, 1); const grow = clamp((now - tg.born) / 120, 0, 1); return tg.r * (0.4 + 0.6 * k) * grow; };
    const shoot = (x, y) => {
      res.aim.shots++;
      const now = performance.now();
      for (let i = targets.length - 1; i >= 0; i--) {
        const tg = targets[i];
        if (Math.hypot(x - tg.x, y - tg.y) <= radiusOf(tg, now) + 8) {
          targets.splice(i, 1); res.aim.hits++; beep(990, 0.04); A().react('hit');
          marks.push({ x: tg.x, y: tg.y, at: now, ok: true });
          countEl.textContent = t('hitsLbl', res.aim.hits);
          setPoints(res.reflex.pts + score.aim(res.aim.hits, res.aim.hits / res.aim.shots));
          return;
        }
      }
      marks.push({ x, y, at: now, ok: false }); beep(200, 0.05, 'triangle', 0.05);
    };
    const onDown = (e) => { e.preventDefault(); const r = cv.getBoundingClientRect(); lastInput = performance.now(); shoot(e.clientX - r.left, e.clientY - r.top); };
    cv.addEventListener('pointerdown', onDown);
    handler = (k, d) => { if (k === 'tap' && d && d.pad) shoot(pad.x * W, pad.y * H); };
    window.addEventListener('resize', fit);
    window.__ponTargets = () => { const r = cv.getBoundingClientRect(); return targets.map((tg) => ({ x: r.left + tg.x, y: r.top + tg.y })); };
    const frame = (now) => {
      if (!running) return;
      const left = ROUND.aimTime - (now - start);
      setBar(left / ROUND.aimTime);
      if (now >= nextSpawn && targets.length < 2) { spawn(now); nextSpawn = now + 380 + Math.random() * 380; }
      targets = targets.filter((tg) => now - tg.born < tg.life);
      cx.clearRect(0, 0, W, H);
      for (const tg of targets) {
        const rr = radiusOf(tg, now);
        cx.lineWidth = 2; cx.strokeStyle = 'rgba(25,195,255,.35)';
        cx.beginPath(); cx.arc(tg.x, tg.y, tg.r + 6, 0, Math.PI * 2); cx.stroke();
        cx.beginPath(); cx.arc(tg.x, tg.y, rr, 0, Math.PI * 2); cx.fillStyle = '#19c3ff'; cx.fill();
        cx.beginPath(); cx.arc(tg.x, tg.y, rr * 0.64, 0, Math.PI * 2); cx.fillStyle = '#0a111d'; cx.fill();
        cx.beginPath(); cx.arc(tg.x, tg.y, rr * 0.3, 0, Math.PI * 2); cx.fillStyle = '#eef4ff'; cx.fill();
      }
      marks = marks.filter((p) => now - p.at < 420);
      for (const p of marks) {
        const a = 1 - (now - p.at) / 420;
        cx.globalAlpha = a; cx.lineCap = 'round';
        if (p.ok) {
          const s = 10 + (1 - a) * 8, g = 6; cx.strokeStyle = '#eef4ff'; cx.lineWidth = 3.5; cx.beginPath();
          cx.moveTo(p.x - g - s, p.y - g - s); cx.lineTo(p.x - g, p.y - g); cx.moveTo(p.x + g + s, p.y - g - s); cx.lineTo(p.x + g, p.y - g);
          cx.moveTo(p.x - g - s, p.y + g + s); cx.lineTo(p.x - g, p.y + g); cx.moveTo(p.x + g + s, p.y + g + s); cx.lineTo(p.x + g, p.y + g); cx.stroke();
        } else { cx.fillStyle = '#5d6b82'; cx.beginPath(); cx.arc(p.x, p.y, 4, 0, Math.PI * 2); cx.fill(); }
        cx.globalAlpha = 1;
      }
      if (pad.active) {
        const x = pad.x * W, y = pad.y * H; cx.strokeStyle = '#ffc94d'; cx.lineWidth = 2;
        cx.beginPath(); cx.arc(x, y, 12, 0, Math.PI * 2); cx.moveTo(x - 20, y); cx.lineTo(x + 20, y); cx.moveTo(x, y - 20); cx.lineTo(x, y + 20); cx.stroke();
      }
      if (left <= 0) {
        running = false; cv.removeEventListener('pointerdown', onDown); window.removeEventListener('resize', fit); handler = null;
        const acc = res.aim.shots ? res.aim.hits / res.aim.shots : 0;
        res.aim.acc = acc; res.aim.pts = score.aim(res.aim.hits, acc);
        setPoints(res.reflex.pts + res.aim.pts);
        setTimeout(done, 600); return;
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
}

/* ----- round 3: call memory ----- */
function roundMemory() {
  return new Promise((done) => {
    playScreen('memory', 3);
    const DIRS = ['up', 'down', 'left', 'right'], TONE = { up: 523, right: 659, down: 392, left: 784 };
    const box = $('#memory'), status = $('#mem-status'), seqEl = $('#mem-seq');
    const key = (d) => box.querySelector(`.key[data-dir="${d}"]`);
    let L = 3, seq = [], pos = 0, elapsed = 0, lastTick = 0, phase = 'show', over = false, pts = 0;
    const say = (txt, cls) => { status.textContent = txt; status.className = 'mem-status ' + (cls || ''); };
    const tick = (now) => {
      if (over) return;
      elapsed += now - lastTick; lastTick = now;
      setBar(1 - elapsed / ROUND.memTime);
      if (elapsed >= ROUND.memTime) return finish();
      requestAnimationFrame(tick);
    };
    const finish = () => {
      over = true; handler = null; box.classList.add('locked');
      res.mem.pts = score.mem(pts); setPoints(res.reflex.pts + res.aim.pts + res.mem.pts);
      setTimeout(() => { box.classList.remove('locked'); done(); }, 700);
    };
    const drawSeq = (showIdx = -1, bad = -1) => {
      seqEl.innerHTML = seq.map((d, i) => {
        const cls = i === bad ? 'bad' : i < pos ? 'ok' : i === showIdx ? 'show' : (phase === 'input' && i === pos ? 'cur' : '');
        const content = (i < pos || i === showIdx || i === bad) ? ICON[d] : '';
        return `<i class="${cls}">${content}</i>`;
      }).join('');
    };
    const playSeq = async () => {
      phase = 'show'; box.classList.add('locked'); say(t('watch'), 'watch');
      seq = Array.from({ length: L }, () => DIRS[Math.floor(Math.random() * 4)]); pos = 0; drawSeq();
      await sleep(500);
      for (let i = 0; i < seq.length; i++) {
        if (over) return;
        const d = seq[i]; key(d).classList.add('lit'); drawSeq(i); beep(TONE[d], 0.12);
        await sleep(430); key(d).classList.remove('lit'); drawSeq(); await sleep(140);
      }
      if (over) return;
      phase = 'input'; box.classList.remove('locked'); say(t('yourTurn')); drawSeq();
    };
    const press = (d) => {
      if (phase !== 'input' || over) return;
      const k = key(d); k.classList.add('press'); setTimeout(() => k.classList.remove('press'), 110);
      if (d === seq[pos]) {
        pos++; drawSeq(); beep(TONE[d], 0.08);
        if (pos === seq.length) {
          pts += L * 30; res.mem.best = Math.max(res.mem.best, L);
          setPoints(res.reflex.pts + res.aim.pts + score.mem(pts));
          say(t('nice'), 'good'); A().react('hit'); L++; phase = 'pause'; setTimeout(playSeq, 650);
        }
      } else {
        drawSeq(-1, pos); beep(160, 0.2, 'sawtooth', 0.08);
        say(t('oops'), 'bad'); A().react('miss'); L = Math.max(3, L - 1); phase = 'pause'; setTimeout(playSeq, 900);
      }
    };
    box.querySelectorAll('.key').forEach((b) => { b.onpointerdown = (e) => { e.preventDefault(); lastInput = performance.now(); press(b.dataset.dir); }; });
    let sx = 0, sy = 0;
    box.onpointerdown = (e) => { if (!e.target.closest('.key')) { sx = e.clientX; sy = e.clientY; } };
    box.onpointerup = (e) => {
      if (e.target.closest('.key')) return;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.hypot(dx, dy) > 40) press(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
    };
    handler = (k, d) => { if (k === 'dir') press(d); };
    requestAnimationFrame((n) => { lastTick = n; tick(n); });
    playSeq();
  });
}

/* ---------- results ---------- */
function tierOf(total) {
  const f = total / PRO_PTS.total;
  if (f >= 1) return { name: t('tierPro'), pro: true };
  if (f >= 0.85) return { name: t('tierSemi') };
  if (f >= 0.6) return { name: t('tierContender') };
  return { name: t('tierRookie') };
}
function tierHTML(total) { const tr = tierOf(total); return { html: (tr.pro ? ICON.trophy : ICON.shield) + `<span>${tr.name}</span>`, pro: !!tr.pro }; }
function statsHTML(r) {
  const card = (name, val, proVal, pts, proPts) =>
    `<div class="stat ${pts >= proPts ? 'win' : ''}"><small>${name}</small><b>${val}</b><em>${t('proRef')}: <strong>${proVal}</strong></em><div class="meter"><i style="width:${pts / 10}%"></i><u style="left:${proPts / 10}%"></u></div></div>`;
  return card(t('sReflex'), t('vReflex', r.reflex.avg), t('vReflex', PRO.reflexAvg), r.reflex.pts, PRO_PTS.reflex) +
    card(t('sAim'), t('vAim', r.aim.hits), t('vAim', PRO.aimHits), r.aim.pts, PRO_PTS.aim) +
    card(t('sMem'), t('vMem', r.mem.best), t('vMem', PRO.memBest), r.mem.pts, PRO_PTS.mem);
}
function setTier(el, total) { const x = tierHTML(total); el.innerHTML = x.html; el.classList.toggle('pro', x.pro); }

function results() {
  show('s-results');
  countUp($('#res-total'), res.total);
  setTier($('#res-tier'), res.total);
  const d = res.total - PRO_PTS.total;
  $('#res-msg').innerHTML = d >= 0 ? t('msgPro', fmt(d)) : t('msgBelow', fmt(-d));
  const b = board(), pos = b.filter((e) => e.s > res.total).length + 1;
  $('#res-pos').textContent = b.length ? t('pos', pos, b.length + 1) : t('posFirst');
  $('#res-stats').innerHTML = statsHTML(res);
  savedName = '';
  $('#entry').style.display = ''; $('#share').style.display = 'none';
  beep(res.total >= PRO_PTS.total ? 1047 : 523, 0.25, 'triangle', 0.12);
  const proWin = res.total >= PRO_PTS.total;
  A().screen({ kicker: t('yourscore'), big: fmt(res.total), sub: tierOf(res.total).name, accent: proWin ? '#ffc94d' : '#19c3ff' });
  setTimeout(() => A().celebrate(proWin), 700);
  initialsEntry();
}
function countUp(el, to) {
  const start = performance.now(), dur = 1000;
  const step = (n) => { const k = clamp((n - start) / dur, 0, 1); el.textContent = fmt(Math.round(to * (1 - Math.pow(1 - k, 3)))); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}

const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
function initialsEntry() {
  const letters = [0, 0, 0]; let cur = 0;
  const slots = $('#slots');
  const draw = () => {
    slots.innerHTML = letters.map((l, i) =>
      `<div class="slot ${i === cur ? 'cur' : ''}" data-i="${i}"><button data-d="1" aria-label="next">${ICON.chevUp}</button><b>${ABC[l]}</b><button data-d="-1" aria-label="previous">${ICON.chevDown}</button></div>`).join('');
  };
  draw();
  slots.onpointerdown = (e) => {
    const s = e.target.closest('.slot'); if (!s) return; e.preventDefault();
    cur = +s.dataset.i; const btn = e.target.closest('button');
    if (btn) letters[cur] = (letters[cur] + (btn.dataset.d === '1' ? 1 : ABC.length - 1)) % ABC.length;
    lastInput = performance.now(); draw();
  };
  const commit = () => {
    if (savedName) return;
    savedName = letters.map((l) => ABC[l]).join('');
    const b = board(); b.push({ n: savedName, s: res.total, r: res.reflex.avg, h: res.aim.hits, m: res.mem.best, t: Date.now() });
    b.sort((x, y) => y.s - x.s); save(dayKey(), b.slice(0, 500));
    beep(784, 0.1); setTimeout(() => beep(1047, 0.15), 110);
    $('#entry').style.display = 'none'; $('#share').style.display = '';
    renderQR();
  };
  $('#btn-save').onclick = commit;
  handler = (k, d) => {
    if (savedName) { if (k === 'confirm') attract(); return; }
    if (k === 'dir') {
      if (d === 'left') cur = (cur + 2) % 3; else if (d === 'right') cur = (cur + 1) % 3;
      else letters[cur] = (letters[cur] + (d === 'up' ? 1 : ABC.length - 1)) % ABC.length;
      draw();
    } else if (k === 'letter') { const i = ABC.indexOf(d); if (i >= 0) { letters[cur] = i; cur = Math.min(2, cur + 1); draw(); } }
    else if (k === 'back') { cur = Math.max(0, cur - 1); draw(); }
    else if (k === 'confirm') commit();
  };
}

/* ---------- QR score card ---------- */
function cardPayload(r, name) { return [name, r.total, r.reflex.avg, r.reflex.pts, r.aim.hits, r.aim.pts, r.mem.best, r.mem.pts, cfg.event, new Date().toISOString().slice(0, 10), cfg.lang]; }
function cardURL(p) { return (cfg.url || location.href).split('#')[0] + '#c=' + encodeURIComponent(p.join('|')); }
function renderQR() {
  try {
    const qr = qrcode(0, 'M'); qr.addData(cardURL(cardPayload(res, savedName))); qr.make();
    $('#qr').innerHTML = qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
  } catch { $('#qr').textContent = ''; }
}
function openCard(a) {
  const [n, s, ra, rp, ah, ap, mb, mp, e, d, l] = a;
  if (l && T[l]) cfg.lang = l;
  applyI18n();
  const r = { total: +s, reflex: { avg: +ra, pts: +rp }, aim: { hits: +ah, pts: +ap }, mem: { best: +mb, pts: +mp } };
  $('#card-name').textContent = n;
  $('#card-total').textContent = fmt(r.total);
  setTier($('#card-tier'), r.total);
  $('#card-stats').innerHTML = statsHTML(r);
  $('#card-event').textContent = [e, d].filter(Boolean).join(' · ');
  show('s-card'); handler = null;
  $('#btn-card-dl').onclick = () => downloadCard(n, r, e, d);
  $('#btn-card-play').onclick = () => { history.replaceState(null, '', location.pathname); attract(); };
}
function downloadCard(n, r, e, d) {
  const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#0f2440'); g.addColorStop(0.75, '#05080f'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.strokeStyle = '#19c3ff'; x.lineWidth = 6; x.beginPath(); x.moveTo(60, 120); x.lineTo(60, 60); x.lineTo(120, 60); x.moveTo(W - 60, H - 120); x.lineTo(W - 60, H - 60); x.lineTo(W - 120, H - 60); x.stroke();
  x.fillStyle = '#8be3ff'; x.font = '700 34px Chakra, sans-serif'; x.fillText(t('chip').toUpperCase(), 100, 170);
  x.fillStyle = '#eef4ff'; x.font = '700 140px Chakra, sans-serif'; x.fillText('PRO', 100, 320);
  x.fillStyle = '#19c3ff'; x.fillText('OR NOT?', 100, 450);
  x.fillStyle = '#ffc94d'; x.font = '700 72px Chakra, sans-serif'; x.fillText(n, 100, 590);
  x.fillStyle = '#eef4ff'; x.font = '700 210px Chakra, sans-serif'; x.fillText(fmt(r.total), 100, 800);
  x.fillStyle = '#8593aa'; x.font = '600 44px Chakra, sans-serif'; x.fillText('/ 3.000 · ' + tierOf(r.total).name.toUpperCase(), 100, 870);
  [[t('sReflex'), t('vReflex', r.reflex.avg), r.reflex.pts, PRO_PTS.reflex], [t('sAim'), t('vAim', r.aim.hits), r.aim.pts, PRO_PTS.aim], [t('sMem'), t('vMem', r.mem.best), r.mem.pts, PRO_PTS.mem]].forEach(([nm, v, p, pro], i) => {
    const y = 980 + i * 92;
    x.fillStyle = '#eef4ff'; x.font = '700 36px Chakra, sans-serif'; x.fillText(nm.toUpperCase(), 100, y);
    x.fillStyle = '#8593aa'; x.font = '600 32px Inter, sans-serif'; x.fillText(v, 100, y + 40);
    x.fillStyle = 'rgba(180,210,255,.18)'; x.fillRect(480, y - 8, 500, 10);
    x.fillStyle = '#19c3ff'; x.fillRect(480, y - 8, 500 * p / 1000, 10);
    x.fillStyle = '#ffc94d'; x.fillRect(480 + 500 * pro / 1000 - 2, y - 18, 4, 30);
  });
  x.fillStyle = '#8593aa'; x.font = '600 30px Chakra, sans-serif'; x.fillText([e, d].filter(Boolean).join(' · ').toUpperCase(), 100, 1290);
  const a = document.createElement('a'); a.download = `pro-or-not-${n}-${r.total}.png`; a.href = c.toDataURL('image/png'); a.click();
}

/* ---------- duel ---------- */
function duelResults() {
  show('s-duel');
  const [a, b] = players;
  $('#duel-winner').textContent = a.total === b.total ? t('tie') : t('wins', t('player', a.total > b.total ? 1 : 2));
  $('#duel-cols').innerHTML = players.map((r, i) =>
    `<div class="${r.total > players[1 - i].total ? 'w' : ''}"><h3>${t('player', i + 1).toUpperCase()}</h3><div class="score-line"><b>${fmt(r.total)}</b><span>/ 3.000</span></div><div class="stats">${statsHTML(r)}</div></div>`).join('');
  beep(880, 0.2, 'triangle', 0.12);
  A().screen({ kicker: t('duelres'), big: fmt(Math.max(a.total, b.total)), sub: $('#duel-winner').textContent, accent: '#ffc94d' });
  setTimeout(() => A().celebrate(true), 600);
  handler = (k) => { if (k === 'confirm') attract(); };
}

/* ---------- leaderboard ---------- */
function renderBoard() {
  const all = board(), top = all.slice(0, 10), rec = $('#record');
  $('#board-count').textContent = all.length ? t('players', all.length) : '';
  if (all.length) { rec.className = 'record'; rec.innerHTML = `<div><small>${t('record')}</small><b>${all[0].n}</b></div><strong>${fmt(all[0].s)}</strong>`; }
  else { rec.className = 'record none'; rec.textContent = t('norecord'); }
  $('#board').innerHTML = top.slice(1).map((e) => `<li class="${e.n === savedName ? 'me' : ''}"><span>${e.n}</span><b>${fmt(e.s)}</b></li>`).join('');
  $('#board').style.counterReset = 'r 1';
}

/* ---------- operator panel ---------- */
let opReturn = null;
function openOp() {
  opReturn = current; const prevHandler = handler; handler = null;
  $('#op-event').value = cfg.event; $('#op-lang').value = cfg.lang; $('#op-sound').value = cfg.sound; $('#op-url').value = cfg.url;
  const b = board();
  $('#op-stats').textContent = `Hoy: ${b.length} puntajes · mejor ${b[0] ? b[0].s : '—'} · pro ${PRO_PTS.total}`;
  show('s-op');
  $('#op-close').onclick = () => {
    cfg.event = $('#op-event').value.trim(); cfg.lang = $('#op-lang').value; cfg.sound = $('#op-sound').value; cfg.url = $('#op-url').value.trim();
    save(CFG_KEY, cfg); applyI18n();
    if (opReturn === 's-attract' || !prevHandler) attract(); else { show(opReturn); handler = prevHandler; }
  };
}
$('#op-reset').onclick = () => { if (confirm('¿Borrar el ranking de hoy? / Delete today\'s ranking?')) { save(dayKey(), []); $('#op-stats').textContent = 'OK.'; } };
$('#op-full').onclick = () => { const d = document.documentElement; (d.requestFullscreen || d.webkitRequestFullscreen || (() => {})).call(d); };
$('#op-export').onclick = () => {
  const rows = [['initials', 'score', 'reflex_avg_ms', 'aim_hits', 'memory_best', 'time']].concat(board().map((e) => [e.n, e.s, e.r, e.h, e.m, new Date(e.t).toISOString()]));
  const a = document.createElement('a'); a.download = dayKey().replace('pon_board_', 'pro-or-not-') + '.csv';
  a.href = 'data:text/csv;charset=utf-8,' + encodeURIComponent(rows.map((r) => r.join(',')).join('\n')); a.click();
};
let holdT = 0;
$('#corner').addEventListener('pointerdown', () => { holdT = setTimeout(openOp, 3000); });
['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => $('#corner').addEventListener(ev, () => clearTimeout(holdT)));

/* ---------- buttons ---------- */
$('#btn-play').onclick = () => { lastInput = performance.now(); startSolo(); };
$('#btn-duel').onclick = () => { lastInput = performance.now(); startDuel(); };
$('#btn-again').onclick = () => attract();
$('#btn-duel-again').onclick = () => attract();
$$('.lang button').forEach((b) => { b.onclick = () => { cfg.lang = b.dataset.lang; save(CFG_KEY, cfg); applyI18n(); renderBoard(); }; });
$('#reflex-pad').addEventListener('pointerdown', (e) => { e.preventDefault(); act('tap'); });
document.addEventListener('contextmenu', (e) => e.preventDefault());

/* ---------- main loop: gamepad + idle reset ---------- */
let lastFrame = performance.now();
function loop(now) {
  pollPad(now - lastFrame); lastFrame = now;
  if ((current === 's-results' || current === 's-duel') && now - lastInput > 40000) attract();
  requestAnimationFrame(loop);
}

/* ---------- big booth screens: scale the whole UI up ---------- */
function fitScreen() { const z = clamp(Math.min(innerWidth / 1440, innerHeight / 860), 1, 1.8); document.body.style.zoom = z > 1.02 ? z.toFixed(3) : ''; }
addEventListener('resize', fitScreen); fitScreen();

/* ---------- boot ---------- */
applyI18n();
const m = location.hash.match(/^#c=(.+)$/);
if (m) { try { openCard(decodeURIComponent(m[1]).split('|')); } catch { attract(); } } else attract();
requestAnimationFrame(loop);

// test hook (used by tests/playthrough.py)
window.__pon = { score, PRO_PTS, act, get current() { return current; }, get res() { return res; },
  debugResults(total) { lastInput = performance.now() + 600000; mode = 'solo'; res = newResult(); res.reflex = { times: [], avg: 205, pts: 1000 }; res.aim = { hits: 23, shots: 25, acc: .92, pts: 966 }; res.mem = { best: 8, pts: total - 1966 }; res.total = total; results(); } };
})();
