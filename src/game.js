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
  star: SVG('<path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z"/>'),
  shield: SVG('<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/>'),
  hand: SVG('<path d="M9 11V5a1.5 1.5 0 0 1 3 0v5M12 10V4a1.5 1.5 0 0 1 3 0v6M15 10V6a1.5 1.5 0 0 1 3 0v8a6 6 0 0 1-6 6h-1a6 6 0 0 1-5-2.7L3.5 13a1.6 1.6 0 0 1 2.6-1.8L9 14"/>'),
};

/* ---------- i18n ---------- */
const T = {
  es: {
    chip: 'Cloud9 Tryouts · Prueba de ingreso · 90 s',
    headline: '¿Tenés reflejos<br>de <em>pro</em>?',
    sub: 'Hacé la prueba para entrar al equipo: 3 pruebas y una ronda final. Si superás el puntaje de un pro, quedás fichado.',
    step1: 'Reflejos', step1d: 'Tocá solo la estrella azul',
    step2: 'Puntería', step2d: 'Tiro al blanco',
    step3: 'Memoria', step3d: 'Repetí la jugada', step4: 'Final', step4d: 'Todo junto, 12 segundos',
    play: 'Jugar', duel: 'Duelo de a 2', today: 'Ranking de hoy', proline: 'Puntaje de un pro (estimado)',
    record: 'Récord del día', norecord: 'Todavía nadie jugó hoy. ¡El primer puntaje es el récord!',
    players: (n) => `${n} ${n === 1 ? 'jugador' : 'jugadores'}`,
    ready: '¡Estoy listo!', points: 'Puntos', yourscore: 'Tu puntaje',
    initials: 'Poné tus iniciales', save: 'Guardar en el ranking', scan: 'Llevate tu puntaje',
    scan2: 'Escaneá con la cámara del celular', again: 'Jugar de nuevo',
    duelres: 'Resultado del duelo', download: 'Guardar imagen', tryit: 'Probalo vos',
    stepOf: (n) => (n === 4 ? 'Ronda final' : `Prueba ${n} de 3`),
    r1: 'Reflejos', r1how: 'Van a pasar figuras de todos los colores. Cuando aparezca la <em>estrella azul</em>, tocá lo más rápido que puedas.',
    r1rules: ['Son 6 intentos y cada uno es más rápido', 'Si tocás otra figura, perdés la racha', 'Ojo con la estrella rosa: es una trampa'],
    r2: 'Puntería', r2how: 'Tiro al blanco: los <em>blancos</em> suben y pasan por los rieles. Tocalos antes de que se escondan. El centro vale más.',
    r2rules: ['Dura 20 segundos y se acelera', 'Centro = puntos extra · blancos dorados = mucho más', 'Varios aciertos seguidos multiplican tus puntos'],
    r3: 'Memoria de jugadas', r3how: 'Se van a iluminar unas <em>flechas</em>. Mirá el orden y después repetilo tocando las flechas.',
    r3rules: ['Tenés 18 segundos para responder (el reloj se frena mientras mirás)', 'Cada jugada es más larga', 'También podés usar las flechas del teclado'],
    r4: 'Ronda final', r4how: 'Todo junto: tocá las <em>estrellas azules</em>, los <em>blancos</em> y los <em>dorados</em>. Las estrellas rosas son trampa.',
    r4rules: ['Dura 12 segundos', 'La estrella rosa te resta 60 puntos y corta la racha', 'Con racha, todo vale x2 o x3'],
    d4a: 'Tocá todo', d4b: 'Menos la rosa', tip4: 'Todo menos la rosa',
    d1a: 'No toques', d1b: '¡Tocá!', d2a: 'Sube', d2b: 'Al centro', d3a: 'Mirá', d3b: 'Repetí',
    tip1: 'Solo la estrella azul', tip2: 'Apuntá al centro', tip3: 'Mirá y repetí la jugada',
    wait: 'Esperá…', waitSub: 'Tocá solo la estrella azul', go: '¡Ahora!', goSub: 'Tocá ya', wrong: '¡Esa no!', wrongSub: 'Esa no era la estrella azul', missed: 'Se escapó', missedSub: 'La estrella pasó sin que la toques', bull: '¡Centro!', streak: 'Racha', multUp: (m) => `¡Racha! Puntos x${m}`, faster: '¡Más rápido!', evenFaster: '¡Todavía más rápido!', goldOn: '¡Blancos dorados! Valen más', lastSecs: '¡Últimos segundos!', trapHit: '¡Trampa! −60', trapsLbl: (n) => `Trampas: ${n}`, sumPts: (p) => `Sumaste <b>${p}</b> puntos`, sumMem: (b) => `Tu jugada más larga: <b>${b}</b> flechas`, sumFin: (h, tr) => `<b>${h}</b> aciertos · <b>${tr}</b> ${tr === 1 ? 'trampa' : 'trampas'}`, niceP: (g) => `¡Correcto! +${g}`, sumTitle: 'Resultado', tapNext: 'Tocá para seguir', sumStars: (ok, n) => `Tocaste <b>${ok} de ${n}</b> estrellas azules`, sumAvg: (ms) => `Tu promedio: <b>${ms} ms</b> · Un pro: ~210 ms`, sumHits: (h) => `Le pegaste a <b>${h}</b> ${h === 1 ? 'blanco' : 'blancos'}`, sumBulls: (b, a) => `<b>${b}</b> al centro · Precisión <b>${a}%</b>`, sumBigStars: (ok, n) => `${ok}/${n}`, hitMs: (ms) => `¡Bien! ${ms} ms`,
    early: 'Muy pronto', earlySub: 'Tocaste antes de tiempo · se cuenta como lento',
    rate: (ms) => ms < 250 ? '¡Rapidísimo!' : ms < 330 ? 'Muy rápido' : ms < 420 ? 'Bien' : 'Un poco lento',
    hitsLbl: (n) => `Aciertos: ${n}`,
    watch: 'Mirá la jugada', yourTurn: 'Ahora repetila', nice: '¡Correcto! Va una más larga', oops: 'Error · va otra',
    tierRookie: 'Novato', tierContender: 'A prueba', tierSemi: 'Suplente del equipo', tierPro: 'Fichado como titular',
    msgPro: (d) => `¡Quedaste en el equipo! Le ganaste al pro por <b>${d}</b> puntos.`,
    msgBelow: (d) => `Te faltaron <b>${d}</b> puntos para quedar en el equipo.`,
    pos: (p, n) => `Puesto ${p} de ${n} hoy`, posFirst: 'Sos el primer puntaje del día',
    sReflex: 'Reflejos', sAim: 'Puntería', sMem: 'Memoria', sFin: 'Final', vFin: (h) => `${h} ${h === 1 ? 'acierto' : 'aciertos'}`, proOf: (p) => `Pro estimado: ${p}`,
    vReflex: (ms) => `${ms} ms`, vAim: (h) => `${h} ${h === 1 ? 'acierto' : 'aciertos'}`, vMem: (b) => `${b} flechas`,
    proRef: 'Pro', player: (n) => `Jugador ${n}`, wins: (n) => `¡Gana el ${n}!`, tie: '¡Empate!',
    handTitle: 'Turno del jugador 2', handHow: (s) => `El jugador 1 hizo <em>${s}</em> puntos. Pasale el lugar al jugador 2.`,
    go2: '¡Empezar!',
    roleLbl: 'Tu puesto en el equipo', youLbl: 'Vos', proLbl: 'Pro',
    role: { entry: 'Entrada', sniper: 'Francotirador', igl: 'Estratega', clutch: 'Clutch', flex: 'Todoterreno' },
    roleWhy: { entry: 'Lo tuyo son los reflejos: reaccionás antes que nadie y abrís la jugada.', sniper: 'Lo tuyo es la puntería: cuando apuntás, pegás.', igl: 'Lo tuyo es la memoria: te acordás de cada jugada. Podrías dar las órdenes.', clutch: 'Rendís mejor bajo presión: tu mejor momento fue la ronda final.', flex: 'Sos parejo en todo: podés jugar en cualquier puesto.' },
    proNote: 'El puntaje pro es una referencia estimada con partidas simuladas, no el de un jugador real.',
  },
  en: {
    chip: 'Cloud9 Tryouts · Team tryout · 90 s',
    headline: 'Do you have<br><em>pro</em> reflexes?',
    sub: 'Try out for the team: 3 tests and a final round. Beat a pro\'s score and you\'re signed.',
    step1: 'Reflexes', step1d: 'Tap only the blue star',
    step2: 'Aim', step2d: 'Shooting gallery',
    step3: 'Memory', step3d: 'Repeat the call', step4: 'Final', step4d: 'Everything at once, 12 s',
    play: 'Play', duel: '2-player duel', today: "Today's ranking", proline: 'Pro score (estimated)',
    record: "Today's best", norecord: 'Nobody has played yet today. The first score is the record!',
    players: (n) => `${n} ${n === 1 ? 'player' : 'players'}`,
    ready: "I'm ready!", points: 'Points', yourscore: 'Your score',
    initials: 'Enter your initials', save: 'Save to ranking', scan: 'Take your score with you',
    scan2: 'Scan with your phone camera', again: 'Play again',
    duelres: 'Duel result', download: 'Save image', tryit: 'Try it yourself',
    stepOf: (n) => (n === 4 ? 'Final round' : `Test ${n} of 3`),
    r1: 'Reflexes', r1how: 'Shapes of every color will fly by. When the <em>blue star</em> shows up, tap as fast as you can.',
    r1rules: ['6 tries, each one faster', 'Tapping another shape breaks your streak', "Watch out for the pink star: it's a trap"],
    r2: 'Aim', r2how: 'Shooting gallery: <em>targets</em> pop up and slide along the rails. Hit them before they hide. The bullseye is worth more.',
    r2rules: ['Lasts 20 seconds and speeds up', 'Bullseye = bonus · golden targets = a lot more', 'Hits in a row multiply your points'],
    r3: 'Call memory', r3how: '<em>Arrows</em> will light up. Watch the order, then repeat it by tapping the arrows.',
    r3rules: ['You get 18 seconds to answer (the clock stops while you watch)', 'Every call gets longer', 'Keyboard arrows work too'],
    r4: 'Final round', r4how: 'Everything at once: tap the <em>blue stars</em>, the <em>targets</em> and the <em>golden ones</em>. Pink stars are traps.',
    r4rules: ['Lasts 12 seconds', 'A pink star costs you 60 points and breaks your streak', 'With a streak, everything is worth x2 or x3'],
    d4a: 'Tap it all', d4b: 'Except pink', tip4: 'Everything but pink',
    d1a: "Don't tap", d1b: 'Tap!', d2a: 'Pops up', d2b: 'Bullseye', d3a: 'Watch', d3b: 'Repeat',
    tip1: 'Only the blue star', tip2: 'Aim for the center', tip3: 'Watch and repeat the call',
    wait: 'Wait…', waitSub: 'Tap only the blue star', go: 'Now!', goSub: 'Tap now', wrong: 'Not that one!', wrongSub: 'That was not the blue star', missed: 'It got away', missedSub: 'The star flew by untouched', bull: 'Bullseye!', streak: 'Streak', multUp: (m) => `Streak! Points x${m}`, faster: 'Faster!', evenFaster: 'Even faster!', goldOn: 'Golden targets! Worth more', lastSecs: 'Last seconds!', trapHit: 'Trap! −60', trapsLbl: (n) => `Traps: ${n}`, sumPts: (p) => `You scored <b>${p}</b> points`, sumMem: (b) => `Your longest call: <b>${b}</b> arrows`, sumFin: (h, tr) => `<b>${h}</b> hits · <b>${tr}</b> ${tr === 1 ? 'trap' : 'traps'}`, niceP: (g) => `Correct! +${g}`, sumTitle: 'Result', tapNext: 'Tap to continue', sumStars: (ok, n) => `You tapped <b>${ok} of ${n}</b> blue stars`, sumAvg: (ms) => `Your average: <b>${ms} ms</b> · A pro: ~210 ms`, sumHits: (h) => `You hit <b>${h}</b> ${h === 1 ? 'target' : 'targets'}`, sumBulls: (b, a) => `<b>${b}</b> bullseyes · Accuracy <b>${a}%</b>`, sumBigStars: (ok, n) => `${ok}/${n}`, hitMs: (ms) => `Nice! ${ms} ms`,
    early: 'Too soon', earlySub: 'You tapped early · counts as slow',
    rate: (ms) => ms < 250 ? 'Lightning fast!' : ms < 330 ? 'Very fast' : ms < 420 ? 'Good' : 'A bit slow',
    hitsLbl: (n) => `Hits: ${n}`,
    watch: 'Watch the call', yourTurn: 'Now repeat it', nice: 'Correct! Next one is longer', oops: 'Missed it · here comes another',
    tierRookie: 'Rookie', tierContender: 'On trial', tierSemi: 'Substitute', tierPro: 'Signed as a starter',
    msgPro: (d) => `You made the team! You beat the pro by <b>${d}</b> points.`,
    msgBelow: (d) => `You were <b>${d}</b> points short of making the team.`,
    pos: (p, n) => `Rank ${p} of ${n} today`, posFirst: 'First score of the day',
    sReflex: 'Reflexes', sAim: 'Aim', sMem: 'Memory', sFin: 'Final', vFin: (h) => `${h} ${h === 1 ? 'hit' : 'hits'}`, proOf: (p) => `Estimated pro: ${p}`,
    vReflex: (ms) => `${ms} ms`, vAim: (h) => `${h} ${h === 1 ? 'hit' : 'hits'}`, vMem: (b) => `${b} arrows`,
    proRef: 'Pro', player: (n) => `Player ${n}`, wins: (n) => `${n} wins!`, tie: "It's a tie!",
    handTitle: "Player 2's turn", handHow: (s) => `Player 1 scored <em>${s}</em> points. Hand over to player 2.`,
    go2: 'Start!',
    roleLbl: 'Your role on the team', youLbl: 'You', proLbl: 'Pro',
    role: { entry: 'Entry fragger', sniper: 'Sniper', igl: 'Shotcaller', clutch: 'Clutch player', flex: 'Flex' },
    roleWhy: { entry: 'Reflexes are your thing: you react first and open the play.', sniper: 'Aim is your thing: when you line it up, you hit it.', igl: 'Memory is your thing: you remember every call. You could lead the team.', clutch: 'You play best under pressure: the final round was your best moment.', flex: 'You are even across the board: you can play any role.' },
    proNote: 'The pro score is an estimate from simulated runs, not a real player\'s score.',
  },
};
const t = (k, ...a) => { const v = (T[cfg.lang] || T.es)[k] ?? T.en[k]; return typeof v === 'function' ? v(...a) : v; };
const fmt = (n) => Number(n).toLocaleString(cfg.lang === 'es' ? 'es-PY' : 'en-US');

/* ---------- scoring ---------- */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ROUND = { reflexTries: 6, aimTime: 20000, memTime: 18000, finTime: 12000 };
// Pro benchmark: what a strong competitive player is expected to reach (editable estimate,
// calibrated with simulated runs — see tests/calibrate.py).
// Simulated runs (23/12/2026): perfect bot 11.6k, bot "pro" 6.8k–8.5k (superhuman aim), casual bot 3.6k.
const PRO = { reflexAvg: 210, aimHits: 26, memBest: 7, finHits: 16 };
const PRO_PTS = { reflex: 1650, aim: 2000, mem: 1290, fin: 1700 };
PRO_PTS.total = PRO_PTS.reflex + PRO_PTS.aim + PRO_PTS.mem + PRO_PTS.fin;
const PRO_BASE = { ...PRO_PTS };
// the booth operator can replace the estimate with a real player's score (operator panel)
function applyPro(total) {
  const k = total > 0 ? total / PRO_BASE.total : 1;
  ['reflex', 'aim', 'mem', 'fin'].forEach((s) => { PRO_PTS[s] = Math.round(PRO_BASE[s] * k); });
  PRO_PTS.total = PRO_PTS.reflex + PRO_PTS.aim + PRO_PTS.mem + PRO_PTS.fin;
}
applyPro(+cfg.pro || 0);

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
const newResult = () => ({ reflex: { times: [], avg: 0, ok: 0, pts: 0 }, aim: { hits: 0, shots: 0, acc: 0, bulls: 0, gold: 0, pts: 0 }, mem: { best: 0, pts: 0 }, fin: { hits: 0, traps: 0, pts: 0 }, total: 0 });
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
  await intro(4); await roundFinal();
  res.total = sumPts();
  if (mode === 'duel' && playerIdx === 0) { playerIdx = 1; res = players[1]; await handOver(); return runRounds(); }
  if (mode === 'duel') return duelResults();
  results();
}

/* ----- tutorial screen before each round ----- */
function demoHTML(n) {
  const step = (box, label, cls = '') => `<div class="demo-step"><div class="demo-box ${cls}">${box}</div><p>${label}</p></div>`;
  const arrow = '<span class="demo-arrow">→</span>';
  if (n === 1) return step(`<svg viewBox="0 0 100 100"><path d="M22 70l16-30 16 30z" fill="#ff3d9a"/><rect x="56" y="22" width="24" height="24" rx="3" fill="#7a3cff"/><circle cx="68" cy="70" r="12" fill="#ffc94d"/><path d="M30 18l6 13 14 2-10 10 2 14-12-7-12 7 2-14-10-10 14-2z" fill="#ff3d9a"/></svg>`, `1 · <b>${t('d1a')}</b>`) + arrow + step(`<svg viewBox="0 0 100 100"><path d="M50 12l11 24 26 3-19 18 5 26-23-13-23 13 5-26-19-18 26-3z" fill="#19c3ff"/></svg>`, `2 · <b>${t('d1b')}</b>`);
  if (n === 2) return step(`<svg viewBox="0 0 100 100"><rect x="47" y="66" width="6" height="26" fill="#8a96ad"/><circle cx="50" cy="42" r="32" fill="#f4f6fb"/><circle cx="50" cy="42" r="25" fill="#ff3b5c"/><circle cx="50" cy="42" r="18" fill="#f4f6fb"/><circle cx="50" cy="42" r="11" fill="#ff3b5c"/><circle cx="50" cy="42" r="5" fill="#ffc94d"/></svg>`, `1 · <b>${t('d2a')}</b>`) + arrow + step(`<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="34" fill="#f4f6fb"/><circle cx="50" cy="50" r="26" fill="#ff3b5c"/><circle cx="50" cy="50" r="18" fill="#f4f6fb"/><circle cx="50" cy="50" r="10" fill="#ff3b5c"/><circle cx="50" cy="50" r="5" fill="#ffc94d"/><circle cx="51" cy="49" r="4" fill="#0a111d"/><path d="M51 32v8M51 58v8M33 49h8M61 49h8" stroke="#0a111d" stroke-width="3" stroke-linecap="round"/></svg>`, `2 · <b>${t('d2b')}</b>`);
  if (n === 4) return step(`<svg viewBox="0 0 100 100"><path d="M28 14l6 13 14 2-10 10 2 14-12-7-12 7 2-14-10-10 14-2z" fill="#19c3ff"/><circle cx="70" cy="34" r="18" fill="#f4f6fb"/><circle cx="70" cy="34" r="12" fill="#ff3b5c"/><circle cx="70" cy="34" r="5" fill="#ffc94d"/><circle cx="44" cy="72" r="16" fill="#fff3c4"/><circle cx="44" cy="72" r="10" fill="#ffb400"/><circle cx="44" cy="72" r="4" fill="#ff3b5c"/></svg>`, `1 · <b>${t('d4a')}</b>`) + arrow + step(`<svg viewBox="0 0 100 100"><path d="M50 12l11 24 26 3-19 18 5 26-23-13-23 13 5-26-19-18 26-3z" fill="#ff3d9a"/><path d="M22 22l56 56M78 22L22 78" stroke="#ff4d6d" stroke-width="8" stroke-linecap="round"/></svg>`, `2 · <b>${t('d4b')}</b>`);
  const seq = (cls) => `<div class="demo-seq">${['up', 'right', 'down'].map((d) => `<i class="${cls}">${ICON[d]}</i>`).join('')}</div>`;
  return step(seq(''), `1 · <b>${t('d3a')}</b>`) + arrow + step(ICON.hand, `2 · <b>${t('d3b')}</b>`);
}
function intro(n) {
  return new Promise((done) => {
    show('s-intro');
    $('#countdown').classList.remove('on');
    $('#intro-step').textContent = (mode === 'duel' ? t('player', playerIdx + 1) + ' · ' : '') + t('stepOf', n);
    $('#intro-num').textContent = n === 4 ? '★' : '0' + n;
    $('#intro-title').textContent = t('r' + n);
    $('#intro-text').innerHTML = t(`r${n}how`);
    $('#intro-rules').innerHTML = t(`r${n}rules`).map((r) => `<li>${r}</li>`).join('');
    $('#intro-demo').innerHTML = demoHTML(n);
    A().screen({ kicker: t('stepOf', n), big: n === 4 ? '★' : '0' + n, sub: t('r' + n), accent: '#19c3ff' });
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
  $('#hud-round').textContent = n === 4 ? t('r4') : t('stepOf', n) + ' · ' + t('r' + n);
  $('#hud-tip').textContent = t('tip' + n);
  $('#hud-player').textContent = mode === 'duel' ? 'P' + (playerIdx + 1) : '';
  $$('[data-i18n="points"]').forEach((e) => { e.textContent = t('points'); });
  setPoints(sumPts()); resetCombo();
  setBar(1);
}
const setBar = (f) => { $('#hud-time').style.transform = `scaleX(${clamp(f, 0, 1)})`; A().bar(clamp(f, 0, 1)); };
let roundName = '';
const setPoints = (p) => { $('#hud-points').textContent = fmt(p); A().screen({ kicker: roundName, big: fmt(p), sub: t('points') }); };

/* ----- shared canvas helper ----- */
function canvasFit(cv) {
  const o = { cx: cv.getContext('2d'), W: 0, H: 0 };
  o.fit = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1), r = cv.getBoundingClientRect();
    o.W = r.width; o.H = r.height; cv.width = Math.max(1, o.W * dpr); cv.height = Math.max(1, o.H * dpr);
    o.cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  o.fit();
  return o;
}
function shapePath(cx, kind, r) {
  cx.beginPath();
  if (kind === 'circle') { cx.arc(0, 0, r * 0.8, 0, Math.PI * 2); return; }
  if (kind === 'sq') { cx.rect(-r * 0.7, -r * 0.7, r * 1.4, r * 1.4); return; }
  const n = kind === 'tri' ? 3 : kind === 'hex' ? 6 : 10;
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (i * Math.PI * 2) / n;
    const rr = kind === 'star' ? (i % 2 ? r * 0.45 : r) : r * (kind === 'tri' ? 1 : 0.85);
    cx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr);
  }
  cx.closePath();
}

/* ----- streak multiplier + toasts (shared by every round) ----- */
let combo = 0, prevMult = 1;
const mult = () => (combo >= 6 ? 3 : combo >= 3 ? 2 : 1);
const sumPts = () => res.reflex.pts + res.aim.pts + res.mem.pts + res.fin.pts;
function drawCombo() {
  const el = $('#hud-combo'), m = mult();
  el.innerHTML = combo >= 2 ? `<b>x${m}</b><span>${t('streak')} ${combo}</span>` : '';
  el.className = 'hud-combo' + (m > 1 ? ' m' + m : '');
  if (m > prevMult) { void el.offsetWidth; el.classList.add('pop'); toast(t('multUp', m), m === 3 ? 'gold' : ''); beep(m === 3 ? 1568 : 1319, 0.12, 'triangle', 0.1); }
  prevMult = m;
}
function comboHit() { combo++; drawCombo(); }
function comboBreak() { if (combo >= 3) beep(150, 0.12, 'triangle', 0.06); combo = 0; drawCombo(); }
function resetCombo() { combo = 0; prevMult = 1; drawCombo(); }
function toast(txt, cls = '') {
  const el = document.createElement('div'); el.className = 'toast ' + cls; el.textContent = txt;
  $('#stage').appendChild(el); setTimeout(() => el.remove(), 1500);
}

/* ----- result card shown at the end of each round ----- */
function roundSummary(kicker, big, lines) {
  return new Promise((ok) => {
    const el = document.createElement('div'); el.className = 'sumcard';
    el.innerHTML = `<p class="sum-k">${kicker}</p><p class="sum-big">${big}</p>${lines.map((l) => `<p class="sum-l">${l}</p>`).join('')}<p class="sum-tap">${t('tapNext')}</p>`;
    $('#stage').appendChild(el); beep(780, 0.08); setTimeout(() => beep(1040, 0.1), 110);
    const shown = performance.now(); let gone = false;
    // a player still tapping fast from the round must not skip the card by accident
    const end = (force) => { if (gone || (!force && performance.now() - shown < 1300)) return; gone = true; el.remove(); handler = null; ok(); };
    handler = (k) => { if (k === 'confirm') end(); };
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); end(); });
    setTimeout(() => end(true), 3200);
  });
}

/* ----- round 1: reflexes (go / no-go: only the blue star counts; gets faster every try) ----- */
function roundReflex() {
  return new Promise((done) => {
    playScreen('reflex', 1);
    const padEl = $('#reflex-pad'), lab = $('#reflex-label'), sub = $('#reflex-sub'), triesEl = $('#tries');
    const C = canvasFit($('#reflex-fx'));
    const N = ROUND.reflexTries;
    let state = 'pause', goAt = 0, timer = 0, trapTimers = [], tries = 0, running = true, nextFig = 0, star = null;
    let figs = [];
    const marks = [];
    const lvl = () => clamp(tries / (N - 1), 0, 1);
    const DECOY = [['tri', '#ff3d9a'], ['sq', '#7a3cff'], ['circle', '#ffc94d'], ['hex', '#8a96ad'], ['tri', '#7a3cff'], ['circle', '#ff3d9a'], ['sq', '#ffc94d']];
    const size = () => clamp(Math.min(C.W, C.H) * 0.075, 18, 56);
    const fly = (kind, color, now, opt = {}) => {
      const dir = Math.random() < 0.5 ? 1 : -1, r = size() * (opt.big ? 1.25 : 0.7 + Math.random() * 0.5);
      const dur = (opt.slow ? 2600 : 1500 + Math.random() * 1300) / (1 + lvl() * 0.9);
      figs.push({ kind, color, r, dir, x: dir > 0 ? -r * 1.5 : C.W + r * 1.5, y: C.H * (0.3 + Math.random() * 0.62),
        vx: dir * C.W / dur, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.004 * (1 + lvl()), born: now });
    };
    const drawTries = () => { triesEl.innerHTML = Array.from({ length: N }, (_, i) => `<i class="${marks[i] || (i === tries ? 'cur' : '')}">${marks[i] === 'ok' ? '✓' : marks[i] === 'bad' ? '✕' : i + 1}</i>`).join(''); };
    const set = (cls, a, b) => { padEl.className = 'reflex-pad ' + cls; lab.textContent = a; sub.textContent = b || ''; };
    const arm = () => {
      state = 'wait'; star = null; drawTries(); set('wait', t('wait'), t('waitSub'));
      if (tries === 2) toast(t('faster')); else if (tries === 4) toast(t('evenFaster'), 'gold');
      const delay = 1500 + Math.random() * 2000;
      // traps: pink stars that look like the target; more of them as it gets harder
      const traps = tries === 0 ? 0 : (Math.random() < 0.4 + lvl() * 0.5 ? 1 : 0) + (lvl() > 0.6 && Math.random() < 0.5 ? 1 : 0);
      trapTimers = Array.from({ length: traps }, (_, i) => setTimeout(() => { if (state === 'wait') fly('star', '#ff3d9a', performance.now(), { big: true, slow: i === 0 }); }, delay * (0.2 + Math.random() * 0.55)));
      timer = setTimeout(() => {
        state = 'go'; goAt = performance.now(); set('go', t('go'), t('goSub')); beep(880, 0.05, 'square', 0.08);
        const r = size() * (1.5 - lvl() * 0.45);
        star = { x: C.W * (0.25 + Math.random() * 0.5), y: C.H * (0.45 + Math.random() * 0.35), r, born: goAt, rot: 0, vx: (Math.random() < 0.5 ? -1 : 1) * C.W / (4000 - lvl() * 2400) };
        timer = setTimeout(() => { if (state === 'go') { state = 'pause'; star = null; beep(200, 0.12, 'triangle', 0.06); comboBreak(); set('early', t('missed'), t('missedSub')); A().react('miss'); record(600, false); } }, 2000 - lvl() * 500);
      }, delay);
    };
    const record = (ms, ok) => {
      res.reflex.times.push(ms); marks[tries] = ok ? 'ok' : 'bad'; tries++;
      drawTries(); setBar(1 - tries / N);
      if (tries >= N) {
        res.reflex.avg = Math.round(res.reflex.times.reduce((a, b) => a + b, 0) / tries);
        res.reflex.ok = marks.filter((m) => m === 'ok').length;
        handler = null;
        setTimeout(async () => {
          await roundSummary(t('sumTitle') + ' · ' + t('r1'), `${res.reflex.ok}/${N}`, [t('sumStars', res.reflex.ok, N), t('sumAvg', res.reflex.avg), t('sumPts', fmt(res.reflex.pts))]);
          running = false; window.removeEventListener('resize', C.fit); done();
        }, 1500);
      } else setTimeout(arm, 1500);
    };
    handler = (k) => {
      if (k !== 'tap') return;
      if (state === 'wait') { clearTimeout(timer); trapTimers.forEach(clearTimeout); state = 'pause'; beep(180, 0.15, 'sawtooth', 0.08); comboBreak(); set('early', t('wrong'), t('wrongSub')); A().react('miss'); record(600, false); return; }
      if (state === 'go') {
        clearTimeout(timer); const ms = Math.round(performance.now() - goAt); state = 'pause'; beep(1200, 0.05);
        comboHit();
        const gain = Math.round(40 + 160 * clamp((550 - ms) / 380, 0, 1)) * mult();
        res.reflex.pts += gain; setPoints(sumPts());
        if (star) { star.hitAt = performance.now(); star.ms = ms; star.gain = gain; }
        set('done', t('hitMs', ms), t('rate', ms)); A().react(ms < 330 ? 'hit' : 'soft'); record(ms, true);
      }
    };
    window.addEventListener('resize', C.fit);
    let last = performance.now();
    const frame = (now) => {
      if (!running) return;
      const dt = Math.min(50, now - last); last = now;
      if (now >= nextFig && figs.length < 7 + Math.round(lvl() * 5)) { const d = DECOY[Math.floor(Math.random() * DECOY.length)]; fly(d[0], d[1], now); nextFig = now + (260 + Math.random() * 420) * (1 - lvl() * 0.45); }
      const { cx, W, H } = C;
      cx.clearRect(0, 0, W, H);
      figs = figs.filter((f) => f.x > -f.r * 2 && f.x < W + f.r * 2);
      for (const f of figs) {
        f.x += f.vx * dt; f.rot += f.vr * dt;
        cx.save(); cx.translate(f.x, f.y); cx.rotate(f.rot); shapePath(cx, f.kind, f.r);
        cx.globalAlpha = 0.9; cx.fillStyle = f.color; cx.fill(); cx.restore();
      }
      if (star) {
        const k = clamp((now - star.born) / 90, 0, 1);
        let s = 0.5 + 0.5 * k;
        if (star.hitAt) s *= 1 + 0.25 * clamp((now - star.hitAt) / 160, 0, 1);
        else { star.x += star.vx * dt; star.rot += 0.0012 * dt; }
        cx.save(); cx.translate(star.x, star.y); cx.rotate(star.rot);
        cx.shadowColor = 'rgba(25,195,255,.8)'; cx.shadowBlur = 24;
        shapePath(cx, 'star', star.r * s); cx.fillStyle = '#19c3ff'; cx.fill();
        cx.shadowBlur = 0; cx.lineWidth = 3; cx.strokeStyle = '#eef4ff'; cx.stroke(); cx.restore();
        if (star.hitAt) {
          const h = clamp((now - star.hitAt) / 450, 0, 1), rr = Math.max(star.r * (1.4 + h * 0.5), 40);
          cx.lineWidth = 4; cx.strokeStyle = '#3ddc97'; cx.beginPath(); cx.arc(star.x, star.y, rr, 0, Math.PI * 2); cx.stroke();
          const bx = star.x + rr * 0.72, by = star.y - rr * 0.72, br = Math.max(14, star.r * 0.42);
          cx.fillStyle = '#3ddc97'; cx.beginPath(); cx.arc(bx, by, br, 0, Math.PI * 2); cx.fill();
          cx.strokeStyle = '#04160e'; cx.lineWidth = Math.max(3, br * 0.22); cx.lineCap = 'round'; cx.lineJoin = 'round';
          cx.beginPath(); cx.moveTo(bx - br * 0.45, by); cx.lineTo(bx - br * 0.1, by + br * 0.35); cx.lineTo(bx + br * 0.5, by - br * 0.35); cx.stroke();
          const fs = Math.round(clamp(star.r * 0.55, 18, 34));
          cx.textAlign = 'center'; cx.font = `700 ${fs}px Chakra, sans-serif`;
          cx.fillStyle = '#eef4ff'; cx.fillText(star.ms + ' ms', star.x, star.y + rr + fs + 6);
          cx.fillStyle = '#ffc94d'; cx.fillText('+' + star.gain, star.x, star.y + rr + fs * 2 + 12);
        }
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
    drawTries(); setTimeout(arm, 300);
  });
}

/* ----- round 2: aim (shooting gallery that speeds up; golden targets from 6 s) ----- */
function drawTarget(cx, tg, r, flip) {
  // flip: 0 = lying flat (hidden), 1 = upright. Hinged at the rail.
  const postH = r * 0.9;
  cx.save(); cx.translate(tg.x, tg.rail + (tg.dy || 0)); cx.scale(1, flip);
  cx.fillStyle = tg.gold ? '#b8862a' : '#5a6884'; cx.fillRect(-r * 0.09, -postH, r * 0.18, postH);
  cx.translate(0, -postH - r);
  const rings = tg.gold
    ? [['#fff3c4', 1], ['#ffb400', 0.8], ['#fff3c4', 0.6], ['#ffb400', 0.4], ['#ff3b5c', 0.2]]
    : [['#f4f6fb', 1], ['#ff3b5c', 0.8], ['#f4f6fb', 0.6], ['#ff3b5c', 0.4], ['#ffc94d', 0.2]];
  if (tg.gold) { cx.shadowColor = 'rgba(255,201,77,.9)'; cx.shadowBlur = 22; }
  for (const [c, k] of rings) { cx.beginPath(); cx.arc(0, 0, r * k, 0, Math.PI * 2); cx.fillStyle = c; cx.fill(); cx.shadowBlur = 0; }
  cx.lineWidth = 2; cx.strokeStyle = 'rgba(10,17,29,.55)'; cx.beginPath(); cx.arc(0, 0, r, 0, Math.PI * 2); cx.stroke();
  for (const h of tg.holes) { cx.beginPath(); cx.arc(h.x * r, h.y * r, Math.max(3, r * 0.09), 0, Math.PI * 2); cx.fillStyle = '#0a111d'; cx.fill(); }
  cx.restore();
}
function drawPops(cx, pops, now) {
  for (const p of pops) {
    const k = (now - p.at) / 750;
    cx.globalAlpha = 1 - k; cx.fillStyle = p.color || '#eef4ff'; cx.textAlign = 'center';
    cx.font = `700 ${p.big ? 26 : 21}px Chakra, sans-serif`;
    cx.fillText(p.txt, p.x, p.y - k * 30); cx.globalAlpha = 1;
  }
}
function drawPadCursor(cx, W, H) {
  if (!pad.active) return;
  const x = pad.x * W, y = pad.y * H; cx.strokeStyle = '#ffc94d'; cx.lineWidth = 2;
  cx.beginPath(); cx.arc(x, y, 12, 0, Math.PI * 2); cx.moveTo(x - 20, y); cx.lineTo(x + 20, y); cx.moveTo(x, y - 20); cx.lineTo(x, y + 20); cx.stroke();
}
function roundAim() {
  return new Promise((done) => {
    playScreen('aimwrap', 2);
    const cv = $('#aim'), countEl = $('#aim-count');
    const C = canvasFit(cv);
    const R = () => clamp(Math.min(C.W, C.H) * 0.07, 24, 56);
    const rails = () => {
      const r = R(), n = C.H > 9 * r * 1.15 ? 3 : 2, top = r * 3.2, gap = (C.H - top - r * 0.6) / Math.max(1, n - 1);
      return Array.from({ length: n }, (_, i) => (n === 1 ? C.H * 0.7 : top + gap * i));
    };
    let targets = [], marks = [], pops = [], start = performance.now(), nextSpawn = 0, running = true, last = start, said = {};
    pad.x = 0.5; pad.y = 0.5; pad.active = false;
    const label = () => { countEl.textContent = t('hitsLbl', res.aim.hits) + (res.aim.bulls ? ' · ' + t('bull').replace(/[¡!]/g, '') + ' ' + res.aim.bulls : ''); };
    label();
    const spawn = (now) => {
      const rs = rails(), row = Math.floor(Math.random() * rs.length), r = R();
      if (targets.filter((tg) => tg.row === row).length >= 2) return;
      const f = clamp((now - start) / ROUND.aimTime, 0, 1), life = 1500 - f * 500;
      const gold = now - start > 6000 && Math.random() < 0.28;
      if (gold || Math.random() < 0.4 + f * 0.25) {
        const dir = Math.random() < 0.5 ? 1 : -1, rr = gold ? r * 0.78 : r;
        const dur = (gold ? 1500 : 2300 + Math.random() * 900) / (1 + f * 0.7);
        targets.push({ type: 'slide', gold, row, rail: rs[row], r: rr, x: dir > 0 ? -rr : C.W + rr, vx: dir * C.W / dur, born: now, holes: [] });
      } else {
        const m = r * 1.3;
        let x = m + Math.random() * (C.W - 2 * m), tries = 0;
        while (tries++ < 6 && targets.some((tg) => tg.row === row && Math.abs(tg.x - x) < r * 2.6)) x = m + Math.random() * (C.W - 2 * m);
        targets.push({ type: 'pop', row, rail: rs[row], r, x, born: now, life, holes: [] });
      }
    };
    const flipOf = (tg, now) => {
      if (tg.downAt) return clamp(1 - (now - tg.downAt) / 160, 0, 1);
      if (tg.type === 'slide') return 1;
      const a = now - tg.born;
      if (a < 140) return a / 140;
      if (a > tg.life - 160) return clamp((tg.life - a) / 160, 0, 1);
      return 1;
    };
    const center = (tg) => ({ x: tg.x, y: tg.rail + (tg.dy || 0) - tg.r * 0.9 - tg.r });
    const shoot = (x, y) => {
      res.aim.shots++;
      const now = performance.now();
      for (let i = targets.length - 1; i >= 0; i--) {
        const tg = targets[i];
        if (tg.downAt || flipOf(tg, now) < 0.6) continue;
        const c = center(tg), d = Math.hypot(x - c.x, y - c.y);
        if (d <= tg.r + 6) {
          const bull = Math.min(d, tg.r) / tg.r <= 0.22;
          tg.holes.push({ x: (x - c.x) / tg.r, y: (y - c.y) / tg.r }); tg.downAt = now;
          res.aim.hits++; if (bull) res.aim.bulls++; if (tg.gold) res.aim.gold++;
          comboHit();
          const gain = ((tg.gold ? 50 : 20) + (bull ? 15 : 0)) * mult();
          res.aim.pts += gain;
          beep(tg.gold ? 1568 : bull ? 1320 : 990, bull || tg.gold ? 0.07 : 0.04); A().react('hit');
          pops.push({ x: c.x, y: c.y - tg.r - 8, at: now, txt: (bull ? t('bull') + ' ' : '') + '+' + gain, big: bull || tg.gold, color: tg.gold || bull ? '#ffc94d' : '#eef4ff' });
          label(); setPoints(sumPts());
          return;
        }
      }
      comboBreak();
      marks.push({ x, y, at: now }); beep(200, 0.05, 'triangle', 0.05);
    };
    const onDown = (e) => { e.preventDefault(); const r = cv.getBoundingClientRect(); lastInput = performance.now(); shoot(e.clientX - r.left, e.clientY - r.top); };
    cv.addEventListener('pointerdown', onDown);
    handler = (k, d) => { if (k === 'tap' && d && d.pad) shoot(pad.x * C.W, pad.y * C.H); };
    const onResize = () => { C.fit(); const rs = rails(); for (const tg of targets) tg.rail = rs[Math.min(tg.row, rs.length - 1)]; };
    window.addEventListener('resize', onResize);
    window.__ponTargets = () => { const r = cv.getBoundingClientRect(), now = performance.now(); return targets.filter((tg) => !tg.downAt && flipOf(tg, now) >= 0.9 && tg.x > 0 && tg.x < C.W).map((tg) => { const c = center(tg); return { x: r.left + c.x, y: r.top + c.y, gold: !!tg.gold }; }); };
    const frame = (now) => {
      if (!running) return;
      const dt = Math.min(50, now - last); last = now;
      const el = now - start, left = ROUND.aimTime - el, f = clamp(el / ROUND.aimTime, 0, 1);
      setBar(left / ROUND.aimTime);
      if (el > 6000 && !said.gold) { said.gold = 1; toast(t('goldOn'), 'gold'); }
      if (el > 13000 && !said.fast) { said.fast = 1; toast(t('faster')); }
      if (now >= nextSpawn && targets.length < 3 + (f > 0.5 ? 1 : 0)) { spawn(now); nextSpawn = now + (420 + Math.random() * 380) * (1 - f * 0.45); }
      const { cx, W, H } = C;
      targets = targets.filter((tg) => {
        if (tg.downAt) return now - tg.downAt < 260;
        if (tg.type === 'pop') return now - tg.born < tg.life;
        return tg.x > -tg.r * 1.5 && tg.x < W + tg.r * 1.5;
      });
      cx.clearRect(0, 0, W, H);
      const rs = rails();
      for (let row = 0; row < rs.length; row++) {
        const y = rs[row];
        for (const tg of targets) {
          if (tg.row !== row) continue;
          if (tg.type === 'slide' && !tg.downAt) tg.x += tg.vx * dt;
          if (tg.gold && !tg.downAt) tg.dy = -Math.abs(Math.sin((now - tg.born) / 170)) * tg.r * 0.9;
          drawTarget(cx, tg, tg.r, flipOf(tg, now));
        }
        cx.fillStyle = 'rgba(8,12,34,.92)'; cx.fillRect(0, y, W, Math.max(10, R() * 0.32));
        cx.fillStyle = row % 2 ? '#ff3d9a' : '#19c3ff'; cx.fillRect(0, y, W, 3);
        cx.fillStyle = 'rgba(238,244,255,.18)';
        for (let x = (now * 0.04 * (1 + f) * (row % 2 ? -1 : 1)) % 40; x < W; x += 40) cx.fillRect(x < 0 ? x + 40 : x, y + 6, 14, 2);
      }
      marks = marks.filter((p) => now - p.at < 420);
      for (const p of marks) { cx.globalAlpha = 1 - (now - p.at) / 420; cx.fillStyle = '#8a96ad'; cx.beginPath(); cx.arc(p.x, p.y, 4, 0, Math.PI * 2); cx.fill(); cx.globalAlpha = 1; }
      pops = pops.filter((p) => now - p.at < 750); drawPops(cx, pops, now);
      drawPadCursor(cx, W, H);
      if (left <= 0) {
        running = false; cv.removeEventListener('pointerdown', onDown); window.removeEventListener('resize', onResize); handler = null; window.__ponTargets = null;
        res.aim.acc = res.aim.shots ? res.aim.hits / res.aim.shots : 0;
        setTimeout(async () => {
          await roundSummary(t('sumTitle') + ' · ' + t('r2'), String(res.aim.hits), [t('sumHits', res.aim.hits), t('sumBulls', res.aim.bulls, Math.round(res.aim.acc * 100)), t('sumPts', fmt(res.aim.pts))]);
          done();
        }, 600); return;
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
}

/* ----- round 3: call memory (shown faster as calls get longer; the clock pauses while the call is shown) ----- */
function roundMemory() {
  return new Promise((done) => {
    playScreen('memory', 3);
    const DIRS = ['up', 'down', 'left', 'right'], TONE = { up: 523, right: 659, down: 392, left: 784 };
    const box = $('#memory'), status = $('#mem-status'), seqEl = $('#mem-seq');
    const key = (d) => box.querySelector(`.key[data-dir="${d}"]`);
    let L = 3, seq = [], pos = 0, elapsed = 0, lastTick = 0, phase = 'show', over = false, saidFast = false;
    const say = (txt, cls) => { status.textContent = txt; status.className = 'mem-status ' + (cls || ''); };
    const tick = (now) => {
      if (over) return;
      if (phase === 'input') elapsed += now - lastTick; // the clock only runs while it's your turn
      lastTick = now;
      setBar(1 - elapsed / ROUND.memTime);
      if (elapsed >= ROUND.memTime) return finish();
      requestAnimationFrame(tick);
    };
    const finish = () => {
      over = true; handler = null; box.classList.add('locked');
      setTimeout(async () => {
        box.classList.remove('locked');
        await roundSummary(t('sumTitle') + ' · ' + t('r3'), String(res.mem.best || 0), [t('sumMem', res.mem.best || 0), t('sumPts', fmt(res.mem.pts))]);
        done();
      }, 700);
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
      if (L >= 6 && !saidFast) { saidFast = true; toast(t('faster')); }
      seq = Array.from({ length: L }, () => DIRS[Math.floor(Math.random() * 4)]); pos = 0; drawSeq();
      const on = Math.max(380, 650 - (L - 3) * 45), gap = Math.max(150, 260 - (L - 3) * 18);
      await sleep(500);
      for (let i = 0; i < seq.length; i++) {
        if (over) return;
        const d = seq[i]; key(d).classList.add('lit'); drawSeq(i); beep(TONE[d], 0.12);
        await sleep(on); key(d).classList.remove('lit'); drawSeq(); await sleep(gap);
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
          comboHit();
          const gain = L * 30 * mult();
          res.mem.pts += gain; res.mem.best = Math.max(res.mem.best, L);
          setPoints(sumPts());
          say(t('niceP', gain), 'good'); A().react('hit'); L++; phase = 'pause'; setTimeout(playSeq, 650);
        }
      } else {
        drawSeq(-1, pos); beep(160, 0.2, 'sawtooth', 0.08); comboBreak();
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

/* ----- round 4: final — stars, targets and golden targets all at once; pink stars are traps ----- */
function roundFinal() {
  return new Promise((done) => {
    playScreen('finwrap', 4);
    const cv = $('#fin'), countEl = $('#fin-count');
    const C = canvasFit(cv);
    const S = () => clamp(Math.min(C.W, C.H) * 0.065, 22, 50);
    const KINDS = [['star', 0.32], ['target', 0.33], ['gold', 0.12], ['trap', 0.23]];
    const VALUE = { star: 40, target: 30, gold: 80 };
    let objs = [], pops = [], marks = [], start = performance.now(), last = start, nextSpawn = 0, running = true, saidLast = false;
    pad.x = 0.5; pad.y = 0.5; pad.active = false;
    const label = () => { countEl.textContent = t('hitsLbl', res.fin.hits) + (res.fin.traps ? ' · ' + t('trapsLbl', res.fin.traps) : ''); };
    label();
    const pick = () => { let r = Math.random(); for (const [k, p] of KINDS) { if ((r -= p) < 0) return k; } return 'star'; };
    const spawn = (now) => {
      const kind = pick(), r = S() * (kind === 'gold' ? 0.8 : kind === 'target' ? 1.05 : 1.1);
      const dir = Math.random() < 0.5 ? 1 : -1, f = clamp((now - start) / ROUND.finTime, 0, 1);
      const dur = (kind === 'gold' ? 1400 : 2000 + Math.random() * 900) / (1 + f * 0.6);
      objs.push({ kind, r, x: dir > 0 ? -r : C.W + r, y0: C.H * (0.15 + Math.random() * 0.72), y: 0, vx: dir * C.W / dur,
        amp: (kind === 'gold' ? 0.5 : 0.15 + Math.random() * 0.25) * r * 2, ph: Math.random() * 6, rot: Math.random() * 6, born: now });
    };
    const shoot = (x, y) => {
      const now = performance.now();
      for (let i = objs.length - 1; i >= 0; i--) {
        const o = objs[i];
        if (o.hitAt) continue;
        const d = Math.hypot(x - o.x, y - o.y);
        if (d > o.r + 8) continue;
        o.hitAt = now;
        if (o.kind === 'trap') {
          res.fin.traps++; comboBreak();
          res.fin.pts = Math.max(0, res.fin.pts - 60);
          beep(150, 0.2, 'sawtooth', 0.09); A().react('miss');
          pops.push({ x: o.x, y: o.y - o.r - 6, at: now, txt: t('trapHit'), big: true, color: '#ff4d6d' });
        } else {
          const bull = o.kind !== 'star' && Math.min(d, o.r) / o.r <= 0.22;
          res.fin.hits++; comboHit();
          const gain = (VALUE[o.kind] + (bull ? 20 : 0)) * mult();
          res.fin.pts += gain;
          beep(o.kind === 'gold' ? 1568 : 1175, 0.05); A().react('hit');
          pops.push({ x: o.x, y: o.y - o.r - 6, at: now, txt: '+' + gain, big: o.kind === 'gold' || bull, color: o.kind === 'gold' || bull ? '#ffc94d' : '#eef4ff' });
        }
        label(); setPoints(sumPts());
        return;
      }
      comboBreak(); marks.push({ x, y, at: now }); beep(200, 0.05, 'triangle', 0.05);
    };
    const onDown = (e) => { e.preventDefault(); const r = cv.getBoundingClientRect(); lastInput = performance.now(); shoot(e.clientX - r.left, e.clientY - r.top); };
    cv.addEventListener('pointerdown', onDown);
    handler = (k, d) => { if (k === 'tap' && d && d.pad) shoot(pad.x * C.W, pad.y * C.H); };
    window.addEventListener('resize', C.fit);
    window.__ponTargets = () => { const r = cv.getBoundingClientRect(); return objs.filter((o) => !o.hitAt && o.kind !== 'trap' && o.x > 0 && o.x < C.W).map((o) => ({ x: r.left + o.x, y: r.top + o.y })); };
    const drawObj = (cx, o, now) => {
      let s = 1, a = 1;
      if (o.hitAt) { const h = clamp((now - o.hitAt) / 220, 0, 1); s = 1 + h * 0.4; a = 1 - h; }
      cx.save(); cx.globalAlpha = a; cx.translate(o.x, o.y);
      if (o.kind === 'star' || o.kind === 'trap') {
        cx.rotate(o.rot); cx.shadowColor = o.kind === 'star' ? 'rgba(25,195,255,.8)' : 'rgba(255,61,154,.7)'; cx.shadowBlur = 18;
        shapePath(cx, 'star', o.r * s); cx.fillStyle = o.kind === 'star' ? '#19c3ff' : '#ff3d9a'; cx.fill();
        cx.shadowBlur = 0; cx.lineWidth = 2.5; cx.strokeStyle = '#eef4ff'; cx.stroke();
      } else {
        const rings = o.kind === 'gold'
          ? [['#fff3c4', 1], ['#ffb400', 0.8], ['#fff3c4', 0.6], ['#ffb400', 0.4], ['#ff3b5c', 0.2]]
          : [['#f4f6fb', 1], ['#ff3b5c', 0.8], ['#f4f6fb', 0.6], ['#ff3b5c', 0.4], ['#ffc94d', 0.2]];
        if (o.kind === 'gold') { cx.shadowColor = 'rgba(255,201,77,.9)'; cx.shadowBlur = 20; }
        for (const [c, k] of rings) { cx.beginPath(); cx.arc(0, 0, o.r * s * k, 0, Math.PI * 2); cx.fillStyle = c; cx.fill(); cx.shadowBlur = 0; }
      }
      cx.restore();
    };
    const frame = (now) => {
      if (!running) return;
      const dt = Math.min(50, now - last); last = now;
      const el = now - start, left = ROUND.finTime - el, f = clamp(el / ROUND.finTime, 0, 1);
      setBar(left / ROUND.finTime);
      if (left < 3500 && !saidLast) { saidLast = true; toast(t('lastSecs'), 'gold'); }
      if (now >= nextSpawn && objs.length < 6 + Math.round(f * 3)) { spawn(now); nextSpawn = now + (300 + Math.random() * 260) * (1 - f * 0.4); }
      const { cx, W, H } = C;
      objs = objs.filter((o) => (o.hitAt ? now - o.hitAt < 220 : o.x > -o.r * 2 && o.x < W + o.r * 2));
      cx.clearRect(0, 0, W, H);
      for (const o of objs) {
        if (!o.hitAt) { o.x += o.vx * dt; o.rot += 0.002 * dt; }
        o.y = o.y0 + Math.sin((now - o.born) / (o.kind === 'gold' ? 160 : 420) + o.ph) * o.amp;
        drawObj(cx, o, now);
      }
      marks = marks.filter((p) => now - p.at < 420);
      for (const p of marks) { cx.globalAlpha = 1 - (now - p.at) / 420; cx.fillStyle = '#8a96ad'; cx.beginPath(); cx.arc(p.x, p.y, 4, 0, Math.PI * 2); cx.fill(); cx.globalAlpha = 1; }
      pops = pops.filter((p) => now - p.at < 750); drawPops(cx, pops, now);
      drawPadCursor(cx, W, H);
      if (left <= 0) {
        running = false; cv.removeEventListener('pointerdown', onDown); window.removeEventListener('resize', C.fit); handler = null; window.__ponTargets = null;
        setTimeout(async () => {
          await roundSummary(t('sumTitle') + ' · ' + t('r4'), String(res.fin.hits), [t('sumFin', res.fin.hits, res.fin.traps), t('sumPts', fmt(res.fin.pts))]);
          done();
        }, 500); return;
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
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
const meterPct = (pts, proPts) => clamp((pts / (proPts * 1.4)) * 100, 0, 100);
const STAT_ROWS = (r) => [
  [t('sReflex'), t('vReflex', r.reflex.avg), t('vReflex', PRO.reflexAvg), r.reflex.pts, PRO_PTS.reflex],
  [t('sAim'), t('vAim', r.aim.hits), t('vAim', PRO.aimHits), r.aim.pts, PRO_PTS.aim],
  [t('sMem'), t('vMem', r.mem.best), t('vMem', PRO.memBest), r.mem.pts, PRO_PTS.mem],
  [t('sFin'), t('vFin', r.fin.hits), t('vFin', PRO.finHits), r.fin.pts, PRO_PTS.fin],
];
function statsHTML(r) {
  return STAT_ROWS(r).map(([name, val, proVal, pts, proPts]) =>
    `<div class="stat ${pts >= proPts ? 'win' : ''}"><small>${name}</small><b>${val}</b><em>${fmt(pts)} pts · ${t('proRef')}: <strong>${proVal}</strong></em><div class="meter"><i style="width:${meterPct(pts, proPts)}%"></i><u style="left:${meterPct(proPts, proPts)}%"></u></div></div>`).join('');
}
/* ----- scouting report: the team role that fits the profile + radar vs the pro ----- */
const SKILLS = ['reflex', 'aim', 'mem', 'fin'];
const skillFrac = (r) => SKILLS.map((k) => clamp((r[k].pts || 0) / PRO_PTS[k], 0, 1.4));
function roleOf(r) {
  const f = skillFrac(r), max = Math.max(...f), min = Math.min(...f);
  if (max - min < 0.18) return 'flex';
  return ['entry', 'sniper', 'igl', 'clutch'][f.indexOf(max)];
}
function radarSVG(r) {
  const C = 80, R = 62, ang = [-90, 0, 90, 180].map((a) => a * Math.PI / 180);
  const pt = (v, i) => [C + Math.cos(ang[i]) * R * v, C + Math.sin(ang[i]) * R * v].map((n) => n.toFixed(1)).join(',');
  const poly = (vals) => vals.map(pt).join(' ');
  const you = skillFrac(r).map((v) => Math.max(0.06, v / 1.4)), pro = [1, 1, 1, 1].map(() => 1 / 1.4);
  const lab = [t('sReflex'), t('sAim'), t('sMem'), t('sFin')];
  const lp = [[C, 9, 'middle'], [C + R + 8, C + 4, 'start'], [C, C + R + 17, 'middle'], [C - R - 8, C + 4, 'end']];
  return `<svg class="radar" viewBox="-52 0 264 168" role="img" aria-label="${t('roleLbl')}">`
    + [0.33, 0.66, 1].map((k) => `<polygon class="rg" points="${poly([k, k, k, k])}"/>`).join('')
    + ang.map((_, i) => `<line class="rg" x1="${C}" y1="${C}" x2="${pt(1, i).split(',')[0]}" y2="${pt(1, i).split(',')[1]}"/>`).join('')
    + `<polygon class="rp" points="${poly(pro)}"/><polygon class="ry" points="${poly(you)}"/>`
    + lab.map((l, i) => `<text x="${lp[i][0]}" y="${lp[i][1]}" text-anchor="${lp[i][2]}">${l.toUpperCase()}</text>`).join('')
    + `</svg>`;
}
function roleHTML(r) {
  const k = roleOf(r);
  return `<div class="role-head"><small>${t('roleLbl')}</small><b>${t('role')[k]}</b><p>${t('roleWhy')[k]}</p>`
    + `<div class="role-key"><span class="ky">${t('youLbl')}</span><span class="kp">${t('proLbl')}</span></div></div>${radarSVG(r)}`;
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
  $('#res-of').textContent = t('proOf', fmt(PRO_PTS.total));
  $('#res-role').innerHTML = roleHTML(res);
  $('#res-note').textContent = cfg.pro ? '' : t('proNote');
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
    const b = board(); b.push({ n: savedName, s: res.total, r: res.reflex.avg, h: res.aim.hits, m: res.mem.best, f: res.fin.hits, t: Date.now() });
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
function cardPayload(r, name) { return [name, r.total, r.reflex.avg, r.reflex.pts, r.aim.hits, r.aim.pts, r.mem.best, r.mem.pts, cfg.event, new Date().toISOString().slice(0, 10), cfg.lang, r.fin.hits, r.fin.pts, PRO_PTS.total]; }
function cardURL(p) { return (cfg.url || location.href).split('#')[0] + '#c=' + encodeURIComponent(p.join('|')); }
function renderQR() {
  try {
    const qr = qrcode(0, 'M'); qr.addData(cardURL(cardPayload(res, savedName))); qr.make();
    $('#qr').innerHTML = qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
  } catch { $('#qr').textContent = ''; }
}
function openCard(a) {
  const [n, s, ra, rp, ah, ap, mb, mp, e, d, l, fh, fp, pt] = a;
  if (l && T[l]) cfg.lang = l;
  applyPro(+pt || 0);
  applyI18n();
  const r = { total: +s, reflex: { avg: +ra, pts: +rp }, aim: { hits: +ah, pts: +ap }, mem: { best: +mb, pts: +mp }, fin: { hits: +(fh || 0), pts: +(fp || 0) } };
  $('#card-name').textContent = n;
  $('#card-total').textContent = fmt(r.total); $('#card-of').textContent = t('proOf', fmt(PRO_PTS.total));
  setTier($('#card-tier'), r.total);
  $('#card-stats').innerHTML = statsHTML(r);
  $('#card-role').innerHTML = roleHTML(r);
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
  x.fillStyle = '#8593aa'; x.font = '600 44px Chakra, sans-serif'; x.fillText(t('proOf', fmt(PRO_PTS.total)).toUpperCase() + ' · ' + tierOf(r.total).name.toUpperCase(), 100, 870);
  x.fillStyle = '#ff4fd8'; x.font = '700 40px Chakra, sans-serif'; x.fillText((t('roleLbl') + ': ' + t('role')[roleOf(r)]).toUpperCase(), 100, 940);
  STAT_ROWS(r).forEach(([nm, v, , p, pro], i) => {
    const y = 1020 + i * 66;
    x.fillStyle = '#eef4ff'; x.font = '700 36px Chakra, sans-serif'; x.fillText(nm.toUpperCase(), 100, y);
    x.fillStyle = '#8593aa'; x.font = '600 32px Inter, sans-serif'; x.fillText(v, 100, y + 40);
    x.fillStyle = 'rgba(180,210,255,.18)'; x.fillRect(480, y - 8, 500, 10);
    x.fillStyle = '#19c3ff'; x.fillRect(480, y - 8, 5 * meterPct(p, pro), 10);
    x.fillStyle = '#ffc94d'; x.fillRect(480 + 5 * meterPct(pro, pro) - 2, y - 18, 4, 30);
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
    `<div class="${r.total > players[1 - i].total ? 'w' : ''}"><h3>${t('player', i + 1).toUpperCase()}</h3><div class="score-line"><b>${fmt(r.total)}</b><span>${t('proOf', fmt(PRO_PTS.total))}</span></div><div class="stats">${statsHTML(r)}</div></div>`).join('');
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
  $('#op-event').value = cfg.event; $('#op-lang').value = cfg.lang; $('#op-sound').value = cfg.sound; $('#op-url').value = cfg.url; $('#op-pro').value = cfg.pro || '';
  const b = board();
  $('#op-stats').textContent = `Hoy: ${b.length} puntajes · mejor ${b[0] ? b[0].s : '—'} · pro ${PRO_PTS.total}`;
  show('s-op');
  $('#op-close').onclick = () => {
    cfg.event = $('#op-event').value.trim(); cfg.lang = $('#op-lang').value; cfg.sound = $('#op-sound').value; cfg.url = $('#op-url').value.trim();
    cfg.pro = String(Math.max(0, parseInt($('#op-pro').value, 10) || 0) || ''); applyPro(+cfg.pro || 0);
    save(CFG_KEY, cfg); applyI18n();
    if (opReturn === 's-attract' || !prevHandler) attract(); else { show(opReturn); handler = prevHandler; }
  };
}
$('#op-reset').onclick = () => { if (confirm('¿Borrar el ranking de hoy? / Delete today\'s ranking?')) { save(dayKey(), []); $('#op-stats').textContent = 'OK.'; } };
$('#op-full').onclick = () => { const d = document.documentElement; (d.requestFullscreen || d.webkitRequestFullscreen || (() => {})).call(d); };
$('#op-export').onclick = () => {
  const rows = [['initials', 'score', 'reflex_avg_ms', 'aim_hits', 'memory_best', 'final_hits', 'time']].concat(board().map((e) => [e.n, e.s, e.r, e.h, e.m, e.f ?? '', new Date(e.t).toISOString()]));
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
$('#reflex-pad').addEventListener('pointerdown', (e) => { e.preventDefault(); act('tap', { x: e.clientX, y: e.clientY }); });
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
window.__pon = { PRO_PTS, act, get current() { return current; }, get res() { return res; },
  debugResults(total) { lastInput = performance.now() + 600000; mode = 'solo'; res = newResult(); res.reflex = { times: [], avg: 205, ok: 6, pts: Math.round(total * .3) }; res.aim = { hits: 23, shots: 25, acc: .92, bulls: 9, gold: 3, pts: Math.round(total * .3) }; res.mem = { best: 7, pts: Math.round(total * .2) }; res.fin = { hits: 15, traps: 1, pts: total - Math.round(total * .3) * 2 - Math.round(total * .2) }; res.total = total; results(); } };
})();
