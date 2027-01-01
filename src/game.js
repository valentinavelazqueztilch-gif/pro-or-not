/* Pro or Not? — a 60-second esports skill check for an event booth.
   Three rounds (reflexes, aim, call memory), a pro benchmark, a daily
   leaderboard, a 2-player hot-seat duel and a QR score card.
   Plain JS, no build step, works offline. */
(() => {
'use strict';

// Keep game time and scheduled work still while the operator is using the booth.
const realPerformance = window.performance;
let pausedAt = null, pausedTotal = 0;
const performance = { now: () => (pausedAt === null ? realPerformance.now() : pausedAt) - pausedTotal };
const timers = new Map(), frames = new Map();
let nextTimer = 0, nextFrame = 0;
function setTimeout(fn, delay) {
  const id = ++nextTimer, task = { fn, remaining: delay, started: performance.now(), native: null };
  timers.set(id, task);
  if (pausedAt === null) task.native = window.setTimeout(() => { timers.delete(id); fn(); }, delay);
  return id;
}
function clearTimeout(id) { const task = timers.get(id); if (task) { window.clearTimeout(task.native); timers.delete(id); } }
function requestAnimationFrame(fn) {
  const id = ++nextFrame, frame = { fn, native: null };
  frames.set(id, frame); scheduleFrame(id, frame);
  return id;
}
function scheduleFrame(id, frame) {
  frame.native = window.requestAnimationFrame(() => {
    frame.native = null;
    if (pausedAt !== null && frame.fn !== loop) return;
    frames.delete(id); frame.fn(performance.now());
  });
}
function cancelAnimationFrame(id) { const frame = frames.get(id); if (frame) { window.cancelAnimationFrame(frame.native); frames.delete(id); } }
function pauseGame() {
  if (pausedAt !== null) return;
  pausedAt = realPerformance.now();
  timers.forEach((task) => { window.clearTimeout(task.native); task.remaining = Math.max(0, task.remaining - (performance.now() - task.started)); task.native = null; });
}
function resumeGame() {
  if (pausedAt === null) return;
  pausedTotal += realPerformance.now() - pausedAt; pausedAt = null;
  timers.forEach((task, id) => { task.started = performance.now(); task.native = window.setTimeout(() => { timers.delete(id); task.fn(); }, task.remaining); });
  frames.forEach((frame, id) => { if (frame.native === null) scheduleFrame(id, frame); });
}

/* ---------- config ---------- */
const CFG_KEY = 'pon_cfg';
const cfg = Object.assign({ event: '', lang: 'en', sound: '1', music: '1', voice: '1', motion: 'auto', url: '', proName: '' }, load(CFG_KEY, {}));
if (cfg.lang !== 'es' && cfg.lang !== 'en') cfg.lang = 'en';
if (!['auto', 'on', 'off'].includes(cfg.motion)) cfg.motion = 'auto';
const FX = window.FX;
FX.config({ sound: () => cfg.sound === '1', music: () => cfg.music !== '0', voice: () => cfg.voice !== '0', lang: () => cfg.lang, motion: () => cfg.motion });
function syncMotion() { document.body.dataset.reducedMotion = String(FX.reduce()); }
syncMotion();
try { const mq = matchMedia('(prefers-reduced-motion: reduce)'); if (mq.addEventListener) mq.addEventListener('change', syncMotion); else if (mq.addListener) mq.addListener(syncMotion); } catch {}
const cleanName = (v) => String(v || '').replace(/[<>&"'`=\\/]/g, '').trim().slice(0, 18);
cfg.proName = cleanName(cfg.proName);
const proLabel = () => cfg.proName || 'PRO';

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
    paceLbl: (n) => `vs ${n}`, msgProN: (n, d) => `¡Quedaste en el equipo! Le ganaste a <b>${n}</b> por <b>${d}</b> puntos.`, msgBelowN: (n, d) => `Te faltaron <b>${d}</b> puntos para ganarle a <b>${n}</b>.`,
    signedKicker: 'Nuevo fichaje · Cloud9 Tryouts', signedStamp: 'Fichado', signedNext: 'Ver mi tarjeta', signedMeta: (role, num) => `Puesto: <b>${role}</b> · Camiseta <b>${num}</b>`, signedScore: (s, n, d) => `<b>${s}</b> puntos · le ganó a ${n} por <b>${d}</b>`, signedShort: 'Fichado',
    showRank: 'Los mejores de hoy', rankSub: (n, b) => `${n} ${n === 1 ? 'jugador' : 'jugadores'} · ${b} ${b === 1 ? 'fichado' : 'fichados'}`,
    replayTitle: 'Repetición del récord', replayFinal: 'Ronda final',
    dareTitle: 'Desafío al pro', dareScore: (s) => `${s} puntos`, beatCount: (b, n) => `Hoy le ${b === 1 ? 'ganó' : 'ganaron'} <b>${b}</b> de ${n} ${n === 1 ? 'jugador' : 'jugadores'}`, nobodyYet: 'Nadie le ganó todavía. ¿Vos podés?', dareEst: 'puntaje estimado',
    tapToPlay: 'Tocá la pantalla para jugar', credit: 'Hecho con JetBrains WebStorm + Junie',
    clipBtn: 'Video para redes', clipMaking: (p) => `Armando el video… ${p}%`, clipReady: 'Guardar video', clipFail: 'Este navegador no puede grabar video', highlights: 'Mejores momentos', clipVs: (p) => `Pro: ${p}`,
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
    paceLbl: (n) => `vs ${n}`, msgProN: (n, d) => `You made the team! You beat <b>${n}</b> by <b>${d}</b> points.`, msgBelowN: (n, d) => `You were <b>${d}</b> points short of beating <b>${n}</b>.`,
    signedKicker: 'New signing · Cloud9 Tryouts', signedStamp: 'Signed', signedNext: 'See my card', signedMeta: (role, num) => `Role: <b>${role}</b> · Jersey <b>${num}</b>`, signedScore: (s, n, d) => `<b>${s}</b> points · beat ${n} by <b>${d}</b>`, signedShort: 'Signed',
    showRank: "Today's best", rankSub: (n, b) => `${n} ${n === 1 ? 'player' : 'players'} · ${b} signed`,
    replayTitle: 'Record replay', replayFinal: 'Final round',
    dareTitle: 'Beat the pro', dareScore: (s) => `${s} points`, beatCount: (b, n) => `<b>${b}</b> of ${n} ${n === 1 ? 'player' : 'players'} beat them today`, nobodyYet: 'Nobody has beaten them yet. Can you?', dareEst: 'estimated score',
    tapToPlay: 'Tap the screen to play', credit: 'Built with JetBrains WebStorm + Junie',
    clipBtn: 'Video for social', clipMaking: (p) => `Making the video… ${p}%`, clipReady: 'Save video', clipFail: 'This browser cannot record video', highlights: 'Highlights', clipVs: (p) => `Pro: ${p}`,
  },
};
const requestedLang = new URLSearchParams(location.search).get('lang');
if (requestedLang === 'es' || requestedLang === 'en') cfg.lang = requestedLang;
const t = (k, ...a) => { const v = (T[cfg.lang] || T.en)[k] ?? T.en[k]; return typeof v === 'function' ? v(...a) : v; };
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
function load(k, d) { try { pruneStorage(); const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } }
function save(k, v) { try { pruneStorage(); localStorage.setItem(k, JSON.stringify(v)); } catch {} }
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const dayKey = () => 'pon_board_' + today();
let prunedDay = '';
function pruneStorage() {
  try {
    const day = today();
    if (prunedDay === day) return;
    const cutoff = new Date(); cutoff.setDate(cutoff.getDate() - 6);
    const oldest = `${cutoff.getFullYear()}-${String(cutoff.getMonth() + 1).padStart(2, '0')}-${String(cutoff.getDate()).padStart(2, '0')}`;
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const key = localStorage.key(i), match = /^(?:pon_board_|pon_stats_)(\d{4})-(\d{2})-(\d{2})$/.exec(key);
      if (!match) continue;
      const date = new Date(+match[1], +match[2] - 1, +match[3]);
      if (date.getFullYear() === +match[1] && date.getMonth() === +match[2] - 1 && date.getDate() === +match[3] && key.slice(-10) < oldest) localStorage.removeItem(key);
    }
    prunedDay = day;
  } catch {}
}
pruneStorage();
/* ---------- event report: what the booth did today (stays on the device) ---------- */
const statsKey = () => 'pon_stats_' + today();
const stats = () => Object.assign({ starts: 0, finishes: 0, duels: 0, signed: 0, saved: 0, clips: 0, showcase: 0, durs: [], hours: {} }, load(statsKey(), {}));
function track(k, extra) {
  const st = stats();
  if (k === 'start') { st.starts++; const h = new Date().getHours(); st.hours[h] = (st.hours[h] || 0) + 1; }
  else if (k === 'finish') { st.finishes++; if (extra) st.durs = st.durs.concat([Math.round(extra / 1000)]).slice(-500); }
  else st[k] = (st[k] || 0) + 1;
  save(statsKey(), st);
}
const board = () => load(dayKey(), []);

/* ---------- dom ---------- */
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
let current = null;
const A = () => window.Arena || { mode() {}, screen() {}, bar() {}, react() {}, celebrate() {} };
const SHOT = { 's-attract': 'attract', 's-intro': 'intro', 's-play': 'play', 's-results': 'results', 's-duel': 'results', 's-card': 'card', 's-op': 'attract' };
function show(id) {
  if (id !== 's-attract') stopShowcase();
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
['pointerdown', 'keydown'].forEach((ev) => document.addEventListener(ev, () => { lastInput = performance.now(); FX.unlock(); }, true));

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
  if (edge(0)) { FX.unlock(); act('tap', { pad: true }); act('confirm'); }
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
let mode = 'solo', players = [], playerIdx = 0, res = null, savedName = '', runId = 0;
const newResult = () => ({ reflex: { times: [], avg: 0, ok: 0, pts: 0 }, aim: { hits: 0, shots: 0, acc: 0, bulls: 0, gold: 0, pts: 0 }, mem: { best: 0, pts: 0 }, fin: { hits: 0, traps: 0, pts: 0 }, total: 0 });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function attract() {
  runId++;
  mode = 'solo'; players = []; playerIdx = 0;
  renderBoard(); show('s-attract');
  A().screen({ title: 'PRO OR NOT?', sub: cfg.event || t('chip') });
  FX.music('menu');
  let swallow = 0;
  handler = (k) => {
    if (sc.on) { stopShowcase(); swallow = performance.now() + 400; return; }
    if (k === 'confirm' && performance.now() > swallow) startSolo();
  };
}
let runStart = 0;
function startSolo() { mode = 'solo'; players = [newResult()]; playerIdx = 0; res = players[0]; runStart = performance.now(); track('start'); runRounds(); }
function startDuel() { mode = 'duel'; players = [newResult(), newResult()]; playerIdx = 0; res = players[0]; runStart = performance.now(); track('start'); track('start'); track('duels'); runRounds(); }

async function runRounds() {
  handler = null;
  await intro(1); await roundReflex();
  await intro(2); await roundAim();
  await intro(3); await roundMemory();
  await intro(4); await roundFinal();
  res.total = sumPts();
  track('finish', performance.now() - runStart); runStart = performance.now();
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
    const id = runId;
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
    FX.music('menu'); FX.say('r' + n, { pri: 2, delay: 0.3 });
    let started = false;
    const go = async () => {
      if (started || id !== runId || current !== 's-intro') return; started = true; handler = null;
      const cd = $('#countdown'), num = $('#count-num'); cd.classList.add('on');
      FX.stopVoice();
      for (let c = 3; c > 0; c--) { num.textContent = c; num.style.animation = 'none'; void num.offsetWidth; num.style.animation = ''; FX.sfx('tick'); FX.say('c' + c, { pri: 3 }); await sleep(750); if (id !== runId) return; }
      FX.sfx('horn'); FX.say('go', { pri: 3 });
      cd.classList.remove('on'); done();
    };
    $('#btn-ready').onclick = go;
    handler = (k) => { if (k === 'confirm') go(); };
  });
}
function handOver() {
  return new Promise((done) => {
    const id = runId;
    show('s-intro');
    $('#countdown').classList.remove('on');
    $('#intro-step').textContent = t('player', 2);
    $('#intro-num').textContent = 'P2';
    $('#intro-title').textContent = t('handTitle');
    $('#intro-text').innerHTML = t('handHow', fmt(players[0].total));
    $('#intro-rules').innerHTML = '';
    $('#intro-demo').innerHTML = `<div class="demo-step"><div class="demo-box">${ICON.hand}</div><p><b>${t('player', 2)}</b></p></div>`;
    $('#btn-ready span').textContent = t('go2');
    const go = () => { if (id !== runId || current !== 's-intro') return; handler = null; done(); };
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
  curRound = n; lastPace = null; lastPts = sumPts();
  setPoints(sumPts()); resetCombo();
  setBar(1);
  FX.music(n === 4 ? 'final' : 'play');
}
const setBar = (f) => { $('#hud-time').style.transform = `scaleX(${clamp(f, 0, 1)})`; A().bar(clamp(f, 0, 1)); pace(1 - f); };
let roundName = '', curRound = 0, lastPace = null, lastPts = 0;
const setPoints = (p) => {
  const el = $('#hud-points'); el.textContent = fmt(p);
  if (p > lastPts) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
  lastPts = p; A().screen({ kicker: roundName, big: fmt(p), sub: t('points') });
};
/* live race against the pro: where the pro would be at this point of the tryout */
const ROUND_KEYS = ['reflex', 'aim', 'mem', 'fin'];
function pace(prog) {
  if (!curRound || !res) return;
  const k = curRound - 1; let pro = 0;
  for (let i = 0; i < k; i++) pro += PRO_PTS[ROUND_KEYS[i]];
  pro += PRO_PTS[ROUND_KEYS[k]] * clamp(prog, 0, 1);
  const d = Math.round((sumPts() - pro) / 10) * 10;
  if (d === lastPace) return; lastPace = d;
  const el = $('#hud-pace'); el.className = 'hud-pace ' + (d >= 0 ? 'ahead' : 'behind');
  el.innerHTML = `<small>${t('paceLbl', proLabel())}</small><b>${d >= 0 ? '+' : '−'}${fmt(Math.abs(d))}</b>`;
}
const stageEl = () => $('#stage');
let lastSlow = 0, lastBullSay = 0;
function bullFX() { // slow motion + voice on a bullseye, never more than once every 1.4 s
  const n = performance.now();
  if (!FX.reduce() && n - lastSlow > 1400) { lastSlow = n; FX.slowmo(); const st = stageEl(); st.classList.remove('slow'); void st.offsetWidth; st.classList.add('slow'); }
  if (n - lastBullSay > 4500) { lastBullSay = n; FX.say(Math.random() < 0.5 ? 'bull' : 'bull2'); }
}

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
  if (m > prevMult) { void el.offsetWidth; el.classList.add('pop'); toast(t('multUp', m), m === 3 ? 'gold' : ''); FX.sfx('riser', m === 3 ? 1.5 : 1); FX.say(m === 3 ? 'x3' : 'x2', { pri: 2 }); }
  prevMult = m;
}
function comboHit() { combo++; drawCombo(); }
function comboBreak() { if (combo >= 3) FX.sfx('brk'); combo = 0; drawCombo(); }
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
    $('#stage').appendChild(el); FX.sfx('sum');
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
    const C = canvasFit($('#reflex-fx')), P = FX.particles();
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
      if (tries === 2) { toast(t('faster')); FX.say('faster'); } else if (tries === 4) { toast(t('evenFaster'), 'gold'); FX.say('faster'); }
      const delay = 1500 + Math.random() * 2000;
      // traps: pink stars that look like the target; more of them as it gets harder
      const traps = tries === 0 ? 0 : (Math.random() < 0.4 + lvl() * 0.5 ? 1 : 0) + (lvl() > 0.6 && Math.random() < 0.5 ? 1 : 0);
      trapTimers = Array.from({ length: traps }, (_, i) => setTimeout(() => { if (state === 'wait') fly('star', '#ff3d9a', performance.now(), { big: true, slow: i === 0 }); }, delay * (0.2 + Math.random() * 0.55)));
      timer = setTimeout(() => {
        state = 'go'; goAt = performance.now(); set('go', t('go'), t('goSub')); FX.sfx('go');
        const r = size() * (1.5 - lvl() * 0.45);
        star = { x: C.W * (0.25 + Math.random() * 0.5), y: C.H * (0.45 + Math.random() * 0.35), r, born: goAt, rot: 0, vx: (Math.random() < 0.5 ? -1 : 1) * C.W / (4000 - lvl() * 2400) };
        timer = setTimeout(() => { if (state === 'go') { state = 'pause'; star = null; FX.sfx('brk'); comboBreak(); set('early', t('missed'), t('missedSub')); A().react('miss'); record(600, false); } }, 2000 - lvl() * 500);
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
      if (state === 'wait') { clearTimeout(timer); trapTimers.forEach(clearTimeout); state = 'pause'; FX.sfx('wrong'); FX.shake(stageEl(), 7); FX.buzz(40); comboBreak(); set('early', t('wrong'), t('wrongSub')); A().react('miss'); record(600, false); return; }
      if (state === 'go') {
        clearTimeout(timer); const ms = Math.round(performance.now() - goAt); state = 'pause'; FX.sfx('star'); FX.shake(stageEl(), ms < 260 ? 6 : 3); FX.buzz(15);
        if (ms < 260) FX.say('fast', { pri: 2 });
        comboHit();
        const gain = Math.round(40 + 160 * clamp((550 - ms) / 380, 0, 1)) * mult();
        res.reflex.pts += gain; setPoints(sumPts());
        if (star) { star.hitAt = performance.now(); star.ms = ms; star.gain = gain; P.burst(star.x, star.y, ['#19c3ff', '#8be3ff', '#eef4ff'], ms < 260 ? 26 : 16, 0.42); P.ring(star.x, star.y, star.r, '#8be3ff', 5, 380); }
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
        if (star.hitAt) { if (!FX.reduce()) s *= 1 + 0.25 * clamp((now - star.hitAt) / 160, 0, 1); }
        else { star.x += star.vx * dt; star.rot += 0.0012 * dt; }
        cx.save(); cx.translate(star.x, star.y); cx.rotate(star.rot);
        cx.shadowColor = 'rgba(25,195,255,.8)'; cx.shadowBlur = 24;
        shapePath(cx, 'star', star.r * s); cx.fillStyle = '#19c3ff'; cx.fill();
        cx.shadowBlur = 0; cx.lineWidth = 3; cx.strokeStyle = '#eef4ff'; cx.stroke(); cx.restore();
        if (star.hitAt) {
          const h = clamp((now - star.hitAt) / 450, 0, 1), rr = Math.max(star.r * (1.4 + (FX.reduce() ? 0 : h * 0.5)), 40);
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
      P.draw(cx, dt);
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
function drawPops(cx, pops, now, z = 1) {
  for (const p of pops) {
    const k = (now - p.at) / 750, s = FX.reduce() ? 1 : 1 + 0.7 * Math.pow(1 - clamp(k * 5, 0, 1), 2);
    cx.save(); cx.globalAlpha = 1 - Math.pow(k, 3); cx.translate(p.x, p.y - (FX.reduce() ? 0 : Math.sqrt(k) * 46 * z)); cx.scale(s * z, s * z);
    cx.textAlign = 'center'; cx.font = `700 ${p.big ? 32 : 25}px Chakra, sans-serif`; cx.lineJoin = 'round';
    cx.lineWidth = 6; cx.strokeStyle = 'rgba(4,5,20,.85)'; cx.strokeText(p.txt, 0, 0);
    cx.fillStyle = p.color || '#eef4ff'; cx.fillText(p.txt, 0, 0); cx.restore();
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
    let targets = [], marks = [], pops = [], start = 0, gt = 0, rt = 0, nextSpawn = 0, running = true, last = performance.now(), said = {};
    const P = FX.particles(); res.hlA = { ar: C.W / Math.max(1, C.H), ev: [] };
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
      const now = gt;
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
          FX.sfx(tg.gold ? 'gold' : bull ? 'bull' : 'hit'); A().react('hit'); FX.shake(stageEl(), bull || tg.gold ? 6 : 3); FX.buzz(12);
          P.burst(x, y, tg.gold ? ['#ffc94d', '#fff3c4', '#ffb400'] : ['#eef4ff', '#ff3b5c', '#ffc94d'], bull || tg.gold ? 24 : 12);
          P.ring(c.x, c.y, tg.r, bull || tg.gold ? '#ffc94d' : '#eef4ff', bull ? 6 : 4);
          if (bull || tg.gold) bullFX();
          res.hlA.ev.push({ t: Math.round(gt), x: c.x / C.W, y: c.y / C.H, k: tg.gold ? 'g' : bull ? 'b' : 't', p: gain });
          pops.push({ x: c.x, y: c.y - tg.r - 8, at: now, txt: (bull ? t('bull') + ' ' : '') + '+' + gain, big: bull || tg.gold, color: tg.gold || bull ? '#ffc94d' : '#eef4ff' });
          label(); setPoints(sumPts());
          return;
        }
      }
      comboBreak();
      marks.push({ x, y, at: now }); FX.sfx('miss'); P.ring(x, y, 8, '#8a96ad', 2, 220);
    };
    const onDown = (e) => { e.preventDefault(); const r = cv.getBoundingClientRect(); lastInput = performance.now(); shoot(e.clientX - r.left, e.clientY - r.top); };
    cv.addEventListener('pointerdown', onDown);
    handler = (k, d) => { if (k === 'tap' && d && d.pad) shoot(pad.x * C.W, pad.y * C.H); };
    const onResize = () => { C.fit(); const rs = rails(); for (const tg of targets) tg.rail = rs[Math.min(tg.row, rs.length - 1)]; };
    window.addEventListener('resize', onResize);
    window.__ponTargets = () => { const r = cv.getBoundingClientRect(), now = gt; return targets.filter((tg) => !tg.downAt && flipOf(tg, now) >= 0.9 && tg.x > 0 && tg.x < C.W).map((tg) => { const c = center(tg); return { x: r.left + c.x, y: r.top + c.y, gold: !!tg.gold }; }); };
    const frame = (raw) => {
      if (!running) return;
      const dr = Math.min(50, raw - last), dt = dr * FX.timeScale(realPerformance.now()); last = raw; gt += dt; rt += dr; const now = gt;
      // the round clock runs in real time: slow motion slows the targets, never the countdown
      const el = rt, left = ROUND.aimTime - el, f = clamp(el / ROUND.aimTime, 0, 1);
      setBar(left / ROUND.aimTime);
      if (el > 6000 && !said.gold) { said.gold = 1; toast(t('goldOn'), 'gold'); FX.say('gold', { pri: 2 }); }
      if (el > 13000 && !said.fast) { said.fast = 1; toast(t('faster')); FX.say('faster'); }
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
      P.draw(cx, dt);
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
        const d = seq[i]; key(d).classList.add('lit'); drawSeq(i); FX.sfx('key', TONE[d]);
        await sleep(on); key(d).classList.remove('lit'); drawSeq(); await sleep(gap);
      }
      if (over) return;
      phase = 'input'; box.classList.remove('locked'); say(t('yourTurn')); drawSeq();
    };
    const press = (d) => {
      if (phase !== 'input' || over) return;
      const k = key(d); k.classList.add('press'); setTimeout(() => k.classList.remove('press'), 110);
      if (d === seq[pos]) {
        pos++; drawSeq(); FX.sfx('key', TONE[d]);
        if (pos === seq.length) {
          comboHit();
          const gain = L * 30 * mult();
          res.mem.pts += gain; res.mem.best = Math.max(res.mem.best, L);
          setPoints(sumPts());
          say(t('niceP', gain), 'good'); A().react('hit'); FX.sfx('correct'); FX.shake(stageEl(), 4); if (L >= 6) FX.say('play', { pri: 2 }); L++; phase = 'pause'; setTimeout(playSeq, 650);
        }
      } else {
        drawSeq(-1, pos); FX.sfx('wrong'); FX.shake(stageEl(), 6); FX.buzz(40); comboBreak();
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
    let objs = [], pops = [], marks = [], start = 0, gt = 0, rt = 0, last = performance.now(), nextSpawn = 0, running = true, saidLast = false;
    const P = FX.particles(); res.hl = { ar: C.W / Math.max(1, C.H), ev: [] };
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
      const now = gt;
      for (let i = objs.length - 1; i >= 0; i--) {
        const o = objs[i];
        if (o.hitAt) continue;
        const d = Math.hypot(x - o.x, y - o.y);
        if (d > o.r + 8) continue;
        o.hitAt = now;
        if (o.kind === 'trap') {
          res.fin.traps++; comboBreak();
          res.fin.pts = Math.max(0, res.fin.pts - 60);
          FX.sfx('trap'); A().react('miss'); FX.shake(stageEl(), 11); FX.buzz(70); FX.say('trap', { pri: 2, gap: 4 });
          P.burst(o.x, o.y, ['#ff3d9a', '#ff4d6d'], 16, 0.3); P.ring(o.x, o.y, o.r, '#ff4d6d', 5);
          res.hl.ev.push({ t: Math.round(gt), x: o.x / C.W, y: o.y / C.H, k: 'x', p: 60 });
          pops.push({ x: o.x, y: o.y - o.r - 6, at: now, txt: t('trapHit'), big: true, color: '#ff4d6d' });
        } else {
          const bull = o.kind !== 'star' && Math.min(d, o.r) / o.r <= 0.22;
          res.fin.hits++; comboHit();
          const gain = (VALUE[o.kind] + (bull ? 20 : 0)) * mult();
          res.fin.pts += gain;
          FX.sfx(o.kind === 'gold' ? 'gold' : o.kind === 'star' ? 'star' : bull ? 'bull' : 'hit'); A().react('hit'); FX.shake(stageEl(), o.kind === 'gold' || bull ? 6 : 3); FX.buzz(12);
          const cols = o.kind === 'gold' ? ['#ffc94d', '#fff3c4', '#ffb400'] : o.kind === 'star' ? ['#19c3ff', '#8be3ff', '#eef4ff'] : ['#eef4ff', '#ff3b5c', '#ffc94d'];
          P.burst(o.x, o.y, cols, o.kind === 'gold' || bull ? 24 : 13); P.ring(o.x, o.y, o.r, cols[0], o.kind === 'gold' || bull ? 6 : 4);
          if (o.kind === 'gold' || bull) bullFX();
          res.hl.ev.push({ t: Math.round(gt), x: o.x / C.W, y: o.y / C.H, k: o.kind === 'gold' ? 'g' : o.kind === 'star' ? 's' : bull ? 'b' : 't', p: gain });
          pops.push({ x: o.x, y: o.y - o.r - 6, at: now, txt: '+' + gain, big: o.kind === 'gold' || bull, color: o.kind === 'gold' || bull ? '#ffc94d' : '#eef4ff' });
        }
        label(); setPoints(sumPts());
        return;
      }
      comboBreak(); marks.push({ x, y, at: now }); FX.sfx('miss'); P.ring(x, y, 8, '#8a96ad', 2, 220);
    };
    const onDown = (e) => { e.preventDefault(); const r = cv.getBoundingClientRect(); lastInput = performance.now(); shoot(e.clientX - r.left, e.clientY - r.top); };
    cv.addEventListener('pointerdown', onDown);
    handler = (k, d) => { if (k === 'tap' && d && d.pad) shoot(pad.x * C.W, pad.y * C.H); };
    window.addEventListener('resize', C.fit);
    window.__ponTargets = () => { const r = cv.getBoundingClientRect(); return objs.filter((o) => !o.hitAt && o.kind !== 'trap' && o.x > 0 && o.x < C.W).map((o) => ({ x: r.left + o.x, y: r.top + o.y })); };
    const drawObj = (cx, o, now) => {
      let s = 1, a = 1;
      if (o.hitAt) { const h = clamp((now - o.hitAt) / 220, 0, 1); s = FX.reduce() ? 1 : 1 + h * 0.4; a = 1 - h; }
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
    const frame = (raw) => {
      if (!running) return;
      const dr = Math.min(50, raw - last), dt = dr * FX.timeScale(realPerformance.now()); last = raw; gt += dt; rt += dr; const now = gt;
      const el = rt, left = ROUND.finTime - el, f = clamp(el / ROUND.finTime, 0, 1);
      setBar(left / ROUND.finTime);
      if (left < 3500 && !saidLast) { saidLast = true; toast(t('lastSecs'), 'gold'); FX.say('last', { pri: 3 }); }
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
      P.draw(cx, dt);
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
  $('#res-msg').innerHTML = cfg.proName ? (d >= 0 ? t('msgProN', cfg.proName, fmt(d)) : t('msgBelowN', cfg.proName, fmt(-d))) : (d >= 0 ? t('msgPro', fmt(d)) : t('msgBelow', fmt(-d)));
  const b = board(), pos = b.filter((e) => e.s > res.total).length + 1;
  $('#res-pos').textContent = b.length ? t('pos', pos, b.length + 1) : t('posFirst');
  $('#res-stats').innerHTML = statsHTML(res);
  $('#res-of').textContent = t('proOf', fmt(PRO_PTS.total));
  $('#res-role').innerHTML = roleHTML(res);
  $('#res-note').textContent = cfg.pro ? '' : t('proNote');
  savedName = '';
  $('#entry').style.display = ''; $('#share').style.display = 'none';
  const proWin = res.total >= PRO_PTS.total, frac = res.total / PRO_PTS.total;
  res.win = bestWindow(res); clipBtn($('#btn-clip'), () => ({ r: res, name: savedName || '', win: res.win }));
  FX.musicOff(0.4);
  if (proWin) { FX.sfx('fanfare'); setTimeout(() => FX.sfx('cheer', 3.4), 250); FX.say('beatpro', { pri: 3, delay: 0.7 }); }
  else if (frac >= 0.88) { FX.sfx('outro'); FX.say('close', { pri: 3, delay: 0.5 }); }
  else { FX.sfx('sum'); FX.say('again', { pri: 3, delay: 0.5 }); }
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
    const b = board();
    if ((!b.length || res.total > b[0].s) && res.win) save(hlKey(), { n: savedName, s: res.total, w: res.win });
    b.push({ n: savedName, s: res.total, r: res.reflex.avg, h: res.aim.hits, m: res.mem.best, f: res.fin.hits, t: Date.now() });
    b.sort((x, y) => y.s - x.s); save(dayKey(), b.slice(0, 500));
    FX.sfx('save'); track('saved');
    $('#entry').style.display = 'none'; $('#share').style.display = '';
    renderQR();
    if (res.total >= PRO_PTS.total) showSigned();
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
function cardPayload(r, name) { return [name, r.total, r.reflex.avg, r.reflex.pts, r.aim.hits, r.aim.pts, r.mem.best, r.mem.pts, cfg.event, today(), cfg.lang, r.fin.hits, r.fin.pts, PRO_PTS.total, encodeWin(r.win), cfg.proName || '']; }
function cardURL(p) { return (cfg.url || location.href).split('#')[0] + '#c=' + encodeURIComponent(p.join('|')); }
function renderQR() {
  try {
    const qr = qrcode(0, 'M'); qr.addData(cardURL(cardPayload(res, savedName))); qr.make();
    $('#qr').innerHTML = qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
  } catch { $('#qr').textContent = ''; }
}
function openCard(a) {
  const [n, s, ra, rp, ah, ap, mb, mp, e, d, l, fh, fp, pt, hw, pn] = a;
  if (pn) cfg.proName = cleanName(pn);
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
  r.win = decodeWin(hw);
  show('s-card'); handler = null;
  clipBtn($('#btn-card-clip'), () => ({ r, name: n, win: r.win, event: e, date: d }));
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
  FX.musicOff(0.4); FX.sfx('fanfare'); setTimeout(() => FX.sfx('cheer', 3), 250); FX.say('winner', { pri: 3, delay: 0.7 });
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
  renderDare();
}

/* ---------- operator panel ---------- */
let opReturn = null;
function openOp() {
  if (current === 's-op') return;
  pauseGame();
  opReturn = current; const prevHandler = handler; handler = null;
  $('#op-event').value = cfg.event; $('#op-lang').value = cfg.lang; $('#op-sound').value = cfg.sound; $('#op-url').value = cfg.url; $('#op-pro').value = cfg.pro || ''; $('#op-proname').value = cfg.proName || ''; $('#op-music').value = cfg.music || '1'; $('#op-voice').value = cfg.voice || '1'; $('#op-motion').value = cfg.motion;
  const b = board();
  $('#op-stats').textContent = `Hoy: ${b.length} puntajes · mejor ${b[0] ? b[0].s : '—'} · pro ${PRO_PTS.total}`;
  $('#op-report').innerHTML = reportHTML();
  show('s-op');
  $('#op-close').onclick = () => {
    cfg.event = $('#op-event').value.trim(); cfg.lang = $('#op-lang').value; cfg.sound = $('#op-sound').value; cfg.url = $('#op-url').value.trim();
    cfg.proName = cleanName($('#op-proname').value); cfg.music = $('#op-music').value; cfg.voice = $('#op-voice').value; cfg.motion = $('#op-motion').value; syncMotion();
    if (cfg.sound !== '1' || cfg.music === '0') FX.musicOff(0.2); if (cfg.sound !== '1' || cfg.voice === '0') FX.stopVoice(); FX.preloadVoice();
    cfg.pro = String(Math.max(0, parseInt($('#op-pro').value, 10) || 0) || ''); applyPro(+cfg.pro || 0);
    save(CFG_KEY, cfg); applyI18n();
    if (opReturn === 's-attract') attract(); else { show(opReturn); handler = prevHandler; }
    lastInput = performance.now(); resumeGame();
  };
}
$('#op-reset').onclick = () => { if (confirm('¿Borrar el ranking de hoy? / Delete today\'s ranking?')) { save(dayKey(), []); save(statsKey(), {}); try { localStorage.removeItem(hlKey()); } catch {} $('#op-stats').textContent = 'OK.'; $('#op-report').innerHTML = reportHTML(); } };
$('#op-full').onclick = () => { const d = document.documentElement; (d.requestFullscreen || d.webkitRequestFullscreen || (() => {})).call(d); };
$('#op-export').onclick = () => {
  const rows = [['initials', 'score', 'reflex_avg_ms', 'aim_hits', 'memory_best', 'final_hits', 'time']].concat(board().map((e) => [e.n, e.s, e.r, e.h, e.m, e.f ?? '', new Date(e.t).toISOString()]));
  const a = document.createElement('a'); a.download = dayKey().replace('pon_board_', 'pro-or-not-') + '.csv';
  a.href = 'data:text/csv;charset=utf-8,' + encodeURIComponent(rows.map((r) => r.join(',')).join('\n')); a.click();
};

function reportData() {
  const st = stats(), b = board(), n = b.length;
  const beat = b.filter((e) => e.s >= PRO_PTS.total).length;
  const avg = n ? Math.round(b.reduce((a, e) => a + e.s, 0) / n) : 0;
  const durs = st.durs.filter((d) => d > 20 && d < 600), dur = durs.length ? Math.round(durs.reduce((a, d) => a + d, 0) / durs.length) : 0;
  const hours = Object.keys(st.hours).map(Number).sort((a, c) => a - c);
  const peak = hours.reduce((m, h) => (st.hours[h] > (st.hours[m] || 0) ? h : m), hours[0]);
  return { st, n, beat, avg, best: b[0], dur, perHour: dur ? Math.floor(3600 / (dur + 20)) : 0, hours, peak,
    done: st.starts ? Math.round((st.finishes / st.starts) * 100) : 0, beatPct: n ? Math.round((beat / n) * 100) : 0 };
}
const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
function reportHTML() {
  const r = reportData(), max = Math.max(1, ...r.hours.map((h) => r.st.hours[h]));
  const row = (k, v) => `<div><span>${k}</span><b>${v}</b></div>`;
  return `<h3>Informe del evento · Event report <em>${today()}</em></h3><div class="rep-grid">`
    + row('Partidas / Runs started', fmt(r.st.starts))
    + row('Terminadas / Finished', `${fmt(r.st.finishes)} (${r.done}%)`)
    + row('En el ranking / Saved to ranking', fmt(r.n))
    + row('Le ganaron al pro / Beat the pro', `${fmt(r.beat)} (${r.beatPct}%)`)
    + row('Puntaje promedio / Average score', fmt(r.avg))
    + row('Récord / Best', r.best ? `${r.best.n} · ${fmt(r.best.s)}` : '—')
    + row('Duración media / Avg run', r.dur ? mmss(r.dur) : '—')
    + row('Capacidad / Players per hour', r.perHour ? '~' + r.perHour : '—')
    + row('Duelos / Duels', fmt(r.st.duels || 0))
    + row('Videos creados aquí / Clips made here', fmt(r.st.clips || 0))
    + row('Pantalla de espera / Showcase loops', fmt(r.st.showcase || 0))
    + row('Hora pico / Peak hour', r.hours.length ? `${r.peak}:00` : '—')
    + `</div>` + (r.hours.length ? `<div class="rep-hours">${r.hours.map((h) => `<i style="--v:${r.st.hours[h] / max}"><u>${r.st.hours[h]}</u><small>${h}h</small></i>`).join('')}</div>` : '');
}
function reportCSV() {
  const r = reportData();
  const rows = [['metric', 'value'], ['date', today()], ['event', cfg.event], ['runs_started', r.st.starts], ['runs_finished', r.st.finishes], ['saved_to_ranking', r.n],
    ['beat_the_pro', r.beat], ['beat_the_pro_pct', r.beatPct], ['pro_score', PRO_PTS.total], ['average_score', r.avg], ['best_score', r.best ? r.best.s : ''],
    ['avg_run_seconds', r.dur], ['players_per_hour_capacity', r.perHour], ['duels', r.st.duels || 0], ['clips_made_on_booth', r.st.clips || 0], ['showcase_loops', r.st.showcase || 0]]
    .concat(r.hours.map((h) => ['runs_at_' + String(h).padStart(2, '0') + 'h', r.st.hours[h]]));
  const a = document.createElement('a'); a.download = 'pro-or-not-report-' + today() + '.csv';
  a.href = 'data:text/csv;charset=utf-8,' + encodeURIComponent(rows.map((x) => x.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n')); a.click();
}
$('#op-report-dl').onclick = reportCSV;
let holdT = 0;
$('#corner').addEventListener('pointerdown', () => { holdT = setTimeout(openOp, 3000); });
['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => $('#corner').addEventListener(ev, () => clearTimeout(holdT)));

/* ---------- buttons ---------- */
$('#btn-play').onclick = () => { lastInput = performance.now(); startSolo(); };
$('#btn-duel').onclick = () => { lastInput = performance.now(); startDuel(); };
$('#btn-again').onclick = () => attract();
$('#btn-duel-again').onclick = () => attract();
$$('.lang button').forEach((b) => { b.onclick = () => { cfg.lang = b.dataset.lang; save(CFG_KEY, cfg); applyI18n(); renderBoard(); FX.preloadVoice(); }; });
$('#reflex-pad').addEventListener('pointerdown', (e) => { e.preventDefault(); act('tap', { x: e.clientX, y: e.clientY }); });
document.addEventListener('contextmenu', (e) => e.preventDefault());

/* ---------- main loop: gamepad + idle reset ---------- */
let lastFrame = performance.now();
function loop(now) {
  pollPad(now - lastFrame); lastFrame = now;
  if ((current === 's-intro' || current === 's-results' || current === 's-duel' || current === 's-signed') && now - lastInput > 40000) attract();
  if (current === 's-attract' && !sc.on && now - lastInput > 15000 && now - sc.lastEnd > 15000) startShowcase();
  requestAnimationFrame(loop);
}

/* ---------- big booth screens: scale the whole UI up ---------- */
function fitScreen() { const z = clamp(Math.min(innerWidth / 1440, innerHeight / 860), 1, 1.8); document.body.style.zoom = z > 1.02 ? z.toFixed(3) : ''; }
addEventListener('resize', fitScreen); fitScreen();


/* ---------- highlights: the best few seconds of a run, replayable anywhere ---------- */
const hlKey = () => 'pon_hl_' + today();
// pick the 6-second stretch with the most points (final round first, aim round if the final was quiet)
function pickWindow(hl, len = 5000) {
  if (!hl || !hl.ev || hl.ev.length < 2) return null;
  const ev = hl.ev, val = (e) => (e.k === 'x' ? -30 : e.p);
  let best = -1e9, bi = 0;
  for (let i = 0; i < ev.length; i++) { let v = 0; for (let j = i; j < ev.length && ev[j].t - ev[i].t <= len; j++) v += val(ev[j]); if (v > best) { best = v; bi = i; } }
  const t0 = Math.max(0, ev[bi].t - 700);
  const w = ev.filter((e) => e.t >= t0 && e.t <= t0 + len + 700).slice(0, 16).map((e) => ({ ...e, t: e.t - t0 }));
  if (!w.length) return null;
  return { ar: clamp(hl.ar || 1.6, 0.4, 3), ev: w, dur: w[w.length - 1].t + 700 };
}
function bestWindow(r) {
  const fin = r.hl && r.hl.ev.length >= 3 ? r.hl : null;
  return pickWindow(fin || r.hlA) || pickWindow(r.hl);
}
// compact text form for the QR: aspect~ then 9 base36 chars per shot
const b36 = (n, w) => clamp(Math.round(n), 0, Math.pow(36, w) - 1).toString(36).padStart(w, '0');
function encodeWin(w) {
  if (!w || !w.ev.length) return '';
  return b36(w.ar * 100, 2) + '~' + w.ev.map((e) => b36(e.t / 10, 2) + b36(e.x * 1295, 2) + b36(e.y * 1295, 2) + e.k + b36(e.p, 2)).join('');
}
function decodeWin(str) {
  try {
    if (!str || str.indexOf('~') < 0) return null;
    const [a, body] = str.split('~'), ev = [];
    for (let i = 0; i + 9 <= body.length; i += 9) {
      const c = body.slice(i, i + 9);
      ev.push({ t: parseInt(c.slice(0, 2), 36) * 10, x: parseInt(c.slice(2, 4), 36) / 1295, y: parseInt(c.slice(4, 6), 36) / 1295, k: c[6], p: parseInt(c.slice(7, 9), 36) });
    }
    if (!ev.length) return null;
    return { ar: clamp(parseInt(a, 36) / 100, 0.4, 3), ev, dur: ev[ev.length - 1].t + 700 };
  } catch { return null; }
}
function fitBox(W, H, ar) {
  let w = W, h = W / ar; if (h > H) { h = H; w = H * ar; }
  return { x: (W - w) / 2, y: (H - h) / 2, w, h };
}
function drawThing(cx, k, x, y, r, s, a, rot) {
  cx.save(); cx.globalAlpha = a; cx.translate(x, y);
  if (k === 's' || k === 'x') {
    cx.rotate(rot); shapePath(cx, 'star', r * s); cx.fillStyle = k === 's' ? '#19c3ff' : '#ff3d9a'; cx.fill();
    cx.lineWidth = 2.5; cx.strokeStyle = '#eef4ff'; cx.stroke();
  } else {
    const rings = k === 'g'
      ? [['#fff3c4', 1], ['#ffb400', 0.8], ['#fff3c4', 0.6], ['#ffb400', 0.4], ['#ff3b5c', 0.2]]
      : [['#f4f6fb', 1], ['#ff3b5c', 0.8], ['#f4f6fb', 0.6], ['#ff3b5c', 0.4], ['#ffc94d', 0.2]];
    for (const [c, q] of rings) { cx.beginPath(); cx.arc(0, 0, r * s * q, 0, Math.PI * 2); cx.fillStyle = c; cx.fill(); }
  }
  cx.restore();
}
const replayState = () => ({ P: FX.particles(), pops: [], idx: 0, score: 0 });
// Draws a highlight window at time tt (ms) inside box b. onShot(e) fires when each shot lands.
function drawReplay(cx, win, tt, st, b, dt, onShot) {
  const z = clamp(b.w / 760, 1, 1.9), ev = win.ev, r = Math.max(16, Math.min(b.w, b.h) * 0.075 * (z > 1.2 ? 1.25 : 1)), X = (e) => b.x + e.x * b.w, Y = (e) => b.y + e.y * b.h;
  cx.save(); cx.beginPath(); cx.rect(b.x, b.y, b.w, b.h); cx.clip();
  cx.fillStyle = 'rgba(6,8,28,.78)'; cx.fillRect(b.x, b.y, b.w, b.h);
  cx.strokeStyle = 'rgba(25,195,255,.09)'; cx.lineWidth = 1;
  for (let gx = b.x + 40; gx < b.x + b.w; gx += 60) { cx.beginPath(); cx.moveTo(gx, b.y); cx.lineTo(gx, b.y + b.h); cx.stroke(); }
  for (let gy = b.y + 40; gy < b.y + b.h; gy += 60) { cx.beginPath(); cx.moveTo(b.x, gy); cx.lineTo(b.x + b.w, gy); cx.stroke(); }
  while (st.idx < ev.length && ev[st.idx].t <= tt) {
    const e = ev[st.idx++], x = X(e), y = Y(e), gold = e.k === 'g' || e.k === 'b';
    st.score += e.k === 'x' ? -e.p : e.p;
    const cols = e.k === 'x' ? ['#ff3d9a', '#ff4d6d'] : e.k === 'g' ? ['#ffc94d', '#fff3c4', '#ffb400'] : e.k === 's' ? ['#19c3ff', '#8be3ff', '#eef4ff'] : ['#eef4ff', '#ff3b5c', '#ffc94d'];
    st.P.burst(x, y, cols, gold ? 24 : 14); st.P.ring(x, y, r, cols[0], gold ? 6 : 4);
    st.pops.push({ x, y: y - r - 8, at: tt, txt: e.k === 'x' ? '−' + e.p : (e.k === 'b' ? t('bull') + ' ' : '') + '+' + e.p, big: gold || e.k === 'x', color: e.k === 'x' ? '#ff4d6d' : gold ? '#ffc94d' : '#eef4ff' });
    if (onShot) onShot(e);
  }
  ev.forEach((e, i) => {
    const d = tt - e.t; if (d < -700 || d > 240) return;
    const dir = i % 2 ? 1 : -1, x = X(e) + (d < 0 ? dir * d * 0.09 * (b.w / 900) : 0), y = Y(e) + (d < 0 ? Math.sin(d / 160) * r * 0.25 : 0);
    let s = 1, a = clamp((d + 700) / 160, 0, 1);
    if (d >= 0) { const h = clamp(d / 240, 0, 1); s = 1 + h * 0.4; a = 1 - h; }
    drawThing(cx, e.k, x, y, r * (e.k === 'g' ? 0.8 : 1), s, a, (e.t + d) / 500);
  });
  // crosshair glides from shot to shot
  const prev = ev[st.idx - 1], next = ev[st.idx];
  let cxp, cyp;
  if (next) {
    const from = prev ? { x: X(prev), y: Y(prev) } : { x: b.x + b.w / 2, y: b.y + b.h / 2 };
    const k = clamp((tt - (next.t - 280)) / 280, 0, 1), e2 = k * k * (3 - 2 * k);
    cxp = from.x + (X(next) - from.x) * e2; cyp = from.y + (Y(next) - from.y) * e2;
  } else if (prev) { cxp = X(prev); cyp = Y(prev); }
  if (cxp != null) {
    cx.strokeStyle = '#ffc94d'; cx.lineWidth = 3 * z; cx.beginPath(); cx.arc(cxp, cyp, r * 0.55, 0, Math.PI * 2);
    const q = r * 0.95, g = r * 0.3;
    cx.moveTo(cxp - q, cyp); cx.lineTo(cxp - g, cyp); cx.moveTo(cxp + g, cyp); cx.lineTo(cxp + q, cyp);
    cx.moveTo(cxp, cyp - q); cx.lineTo(cxp, cyp - g); cx.moveTo(cxp, cyp + g); cx.lineTo(cxp, cyp + q); cx.stroke();
  }
  st.P.draw(cx, dt);
  st.pops = st.pops.filter((p) => tt - p.at < 750); drawPops(cx, st.pops, tt, z);
  cx.restore();
}

/* ---------- booth showcase: big ranking, record replay and the pro challenge while nobody plays ---------- */
const sc = { on: false, slides: [], i: 0, timer: 0, raf: 0, lastEnd: 0 };
function startShowcase() {
  track('showcase');
  const all = board(), hl = load(hlKey(), null);
  sc.slides = [all.length ? 'rank' : null, hl && hl.w && hl.w.ev && hl.w.ev.length ? 'replay' : null, 'dare'].filter(Boolean);
  sc.on = true; sc.i = -1; $('#showcase').classList.add('on'); $('#s-attract').classList.add('sc-on'); nextSlide();
}
function nextSlide() {
  clearTimeout(sc.timer); cancelAnimationFrame(sc.raf);
  if (!sc.on) return;
  sc.i++;
  if (sc.i >= sc.slides.length) return stopShowcase();
  const id = sc.slides[sc.i];
  $$('.sc-slide').forEach((el) => el.classList.toggle('on', el.id === 'sc-' + id));
  let dur = 9000;
  if (id === 'rank') renderBigBoard();
  if (id === 'replay') dur = startReplay();
  if (id === 'dare') { renderDare(); FX.say('dare', { gap: 240 }); }
  sc.timer = setTimeout(nextSlide, dur);
}
function stopShowcase() {
  if (!sc.on) return;
  sc.on = false; clearTimeout(sc.timer); cancelAnimationFrame(sc.raf);
  $('#showcase').classList.remove('on'); $('#s-attract').classList.remove('sc-on'); sc.lastEnd = performance.now(); lastInput = performance.now();
}
function renderBigBoard() {
  const all = board(), top = all.slice(0, 10), beaten = all.filter((e) => e.s >= PRO_PTS.total).length;
  $('#sc-rank-sub').textContent = t('rankSub', all.length, beaten);
  const max = Math.max(PRO_PTS.total * 1.25, top[0] ? top[0].s : 0);
  $('#big-board').classList.toggle('one', top.length <= 5);
  $('#big-board').innerHTML = top.map((e, i) => `<li class="${e.s >= PRO_PTS.total ? 'pro' : ''}" style="animation-delay:${i * 70}ms"><span class="bb-pos">${String(i + 1).padStart(2, '0')}</span><span class="bb-n">${e.n}</span><span class="bb-bar"><i style="width:${(e.s / max) * 100}%"></i><u style="left:${(PRO_PTS.total / max) * 100}%"></u></span><b>${fmt(e.s)}</b><em>${e.s >= PRO_PTS.total ? t('signedShort') : ''}</em></li>`).join('');
}
function startReplay() {
  const hl = load(hlKey(), null), w = hl.w;
  $('#sc-replay-name').innerHTML = `${hl.n} <span>${fmt(hl.s)}</span>`;
  const cv = $('#replay-cv'), C = canvasFit(cv), loopLen = w.dur + 900;
  let st = replayState(), t0 = performance.now(), last = t0;
  const f = (now) => {
    if (!sc.on) return;
    const dt = Math.min(50, now - last); last = now;
    let tt = now - t0; if (tt > loopLen) { t0 = now; tt = 0; st = replayState(); }
    if (cv.clientWidth !== Math.round(C.W)) C.fit();
    C.cx.clearRect(0, 0, C.W, C.H);
    drawReplay(C.cx, w, tt, st, fitBox(C.W, C.H, w.ar), dt);
    $('#replay-score').textContent = '+' + fmt(Math.max(0, st.score));
    sc.raf = requestAnimationFrame(f);
  };
  sc.raf = requestAnimationFrame(f);
  return Math.max(9000, loopLen * 2);
}
function renderDare() {
  const all = board(), beaten = all.filter((e) => e.s >= PRO_PTS.total).length;
  const line = beaten ? t('beatCount', beaten, all.length) : t('nobodyYet');
  const est = cfg.pro ? '' : ` <small>(${t('dareEst')})</small>`;
  const d = $('#dare');
  if (d) d.innerHTML = `<span class="dare-k">${ICON.trophy}${t('dareTitle')}</span><span class="dare-p"><b>${proLabel()}</b><strong>${fmt(PRO_PTS.total)}</strong>${est}</span><em>${line}</em>`;
  if ($('#sc-dare-name')) {
    $('#sc-dare-name').textContent = proLabel();
    $('#sc-dare-score').innerHTML = t('dareScore', fmt(PRO_PTS.total)) + est;
    $('#sc-dare-sub').innerHTML = line;
  }
}
$('#showcase').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); stopShowcase(); });

/* ---------- signing announcement when the player beats the pro ---------- */
function jerseySVG(name, num) {
  return `<svg viewBox="0 0 300 320" role="img" aria-label="${name} ${num}"><defs><linearGradient id="jg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#14305a"/><stop offset="1" stop-color="#071226"/></linearGradient></defs>`
    + '<path d="M70 30 L115 14 Q150 34 185 14 L230 30 L292 78 L258 132 L232 116 L232 300 Q150 312 68 300 L68 116 L42 132 L8 78 Z" fill="url(#jg)" stroke="#19c3ff" stroke-width="3" stroke-linejoin="round"/>'
    + '<path d="M68 122 L80 122 L80 302 L68 300 Z M232 122 L220 122 L220 302 L232 300 Z" fill="#19c3ff"/>'
    + '<path d="M17 71 L46 129 M283 71 L254 129" stroke="#ff2e88" stroke-width="7"/>'
    + '<path d="M115 14 Q150 40 185 14" fill="none" stroke="#19c3ff" stroke-width="6"/>'
    + `<text x="150" y="98" text-anchor="middle" font-family="Chakra, sans-serif" font-weight="700" font-size="36" letter-spacing="6" fill="#eef4ff">${name}</text>`
    + `<text x="150" y="246" text-anchor="middle" font-family="Chakra, sans-serif" font-weight="700" font-size="138" fill="#eef4ff" stroke="#19c3ff" stroke-width="3" paint-order="stroke">${num}</text>`
    + '<text x="150" y="284" text-anchor="middle" font-family="Chakra, sans-serif" font-weight="700" font-size="14" letter-spacing="5" fill="#8be3ff">TRYOUTS</text></svg>';
}
const jerseyNum = (total) => 1 + (total % 99);
function showSigned() {
  track('signed');
  const name = savedName, num = jerseyNum(res.total), role = t('role')[roleOf(res)], d = res.total - PRO_PTS.total;
  $('#jersey').innerHTML = jerseySVG(name, num);
  $('#signed-name').textContent = name;
  $('#signed-meta').innerHTML = t('signedMeta', role, num);
  $('#signed-score').innerHTML = t('signedScore', fmt(res.total), proLabel(), fmt(d));
  const box = $('#signed'); box.classList.remove('go'); show('s-signed'); void box.offsetWidth; box.classList.add('go');
  FX.sfx('whoosh');
  setTimeout(() => { // the stamp lands
    if (current !== 's-signed') return;
    FX.sfx('stamp'); FX.shake(box, 12); FX.buzz(90);
    FX.confetti($('#confetti')); FX.sfx('cheer', 4); setTimeout(() => FX.sfx('fanfare'), 200);
    FX.say('signed', { pri: 3, delay: 0.5 });
  }, 1150);
  const back = () => { FX.confettiStop(); show('s-results'); handler = (k) => { if (k === 'confirm') attract(); }; };
  $('#btn-signed').onclick = back;
  const shown = performance.now();
  handler = (k) => { if (k === 'confirm' && performance.now() - shown > 1500) back(); };
}

/* ---------- 9-second video for social media (recorded in the browser) ---------- */
let arenaImg = null;
function arenaImage() {
  if (arenaImg) return arenaImg;
  arenaImg = new Promise((ok) => {
    const m = (getComputedStyle($('.photo')).backgroundImage || '').match(/url\(["']?(.*?)["']?\)/);
    if (!m) return ok(null);
    const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = m[1];
  });
  return arenaImg;
}
function clipMime() {
  if (!window.MediaRecorder) return null;
  return ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].find((m) => { try { return MediaRecorder.isTypeSupported(m); } catch { return false; } }) || null;
}
function corners(x, W, H, pad, len, w) {
  x.lineWidth = w; x.strokeStyle = '#19c3ff'; x.beginPath(); x.moveTo(pad, pad + len); x.lineTo(pad, pad); x.lineTo(pad + len, pad); x.stroke();
  x.strokeStyle = '#ff2e88'; x.beginPath(); x.moveTo(W - pad, H - pad - len); x.lineTo(W - pad, H - pad); x.lineTo(W - pad - len, H - pad); x.stroke();
}
const easeOut = (k) => 1 - Math.pow(1 - clamp(k, 0, 1), 3);
function slam(x, txt, X, Y, size, color, k, align = 'center') { // big text that lands from 1.7x
  if (k <= 0) return;
  const s = 1 + 0.7 * (1 - easeOut(k / 0.25 > 1 ? 1 : k / 0.25));
  x.save(); x.globalAlpha = clamp(k * 6, 0, 1); x.translate(X, Y); x.scale(s, s);
  x.textAlign = align; x.font = `700 ${size}px Chakra, sans-serif`; x.fillStyle = color; x.fillText(txt, 0, 0); x.restore();
}
async function makeClip(o, onProg) {
  const mime = clipMime(), W = 1080, H = 1350;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  if (!mime || !c.captureStream) throw new Error('nosupport');
  await Promise.all([document.fonts && document.fonts.load('700 100px Chakra'), document.fonts && document.fonts.load('600 40px Inter')].filter(Boolean)).catch(() => {});
  const bg = await arenaImage(), x = c.getContext('2d'), r = o.r, win = o.win;
  const pro = r.total >= PRO_PTS.total, T1 = 1300, T2 = T1 + (win ? win.dur + 500 : 0), TOTAL = T2 + 4200;
  const vs = c.captureStream(30), tap = FX.recordAudio();
  const ms = new MediaStream([...vs.getVideoTracks(), ...(tap ? tap.stream.getAudioTracks() : [])]);
  const rec = new MediaRecorder(ms, { mimeType: mime, videoBitsPerSecond: 6000000 });
  const chunks = []; rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
  const stopped = new Promise((ok) => { rec.onstop = ok; });
  const cues = new Set(), cue = (id, at, tt, fn) => { if (tt >= at && !cues.has(id)) { cues.add(id); fn(); } };
  const st = replayState(), name = o.name || '';
  const box = win ? fitBox(960, 760, win.ar) : null; if (box) { box.x += 60; box.y += 270 + (760 - box.h) / 2 * 0.5; }
  const draw = (tt, dt) => {
    x.fillStyle = '#05061a'; x.fillRect(0, 0, W, H);
    if (bg) { const s = Math.max(W / bg.width, H / bg.height) * (1.08 + 0.06 * tt / TOTAL), iw = bg.width * s, ih = bg.height * s; x.globalAlpha = 0.6; x.drawImage(bg, (W - iw) * 0.62, (H - ih) * 0.45, iw, ih); x.globalAlpha = 1; }
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(4,5,20,.55)'); g.addColorStop(0.6, 'rgba(4,5,20,.82)'); g.addColorStop(1, 'rgba(4,5,20,.95)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    corners(x, W, H, 50, 70, 6);
    x.textAlign = 'left'; x.fillStyle = '#8be3ff'; x.font = '700 30px Chakra, sans-serif'; x.fillText(t('chip').toUpperCase(), 100, 130);
    if (tt < T1) { // title
      slam(x, 'PRO', W / 2, 610, 250, '#eef4ff', tt / 1000);
      slam(x, 'OR NOT?', W / 2, 820, 170, '#19c3ff', (tt - 180) / 1000);
      if (name) slam(x, name, W / 2, 980, 90, '#ffc94d', (tt - 450) / 1000);
      cue('t1', 0, tt, () => FX.sfx('boom', 0.8)); cue('t2', 180, tt, () => FX.sfx('boom', 0.6));
    } else if (tt < T2) { // highlight replay
      const k = tt - T1;
      x.textAlign = 'left'; x.fillStyle = '#eef4ff'; x.font = '700 64px Chakra, sans-serif'; x.fillText(t('highlights').toUpperCase(), 100, 225);
      x.textAlign = 'right'; x.fillStyle = '#ffc94d'; x.fillText(name, W - 100, 225);
      x.strokeStyle = 'rgba(130,160,255,.35)'; x.lineWidth = 2; x.strokeRect(box.x, box.y, box.w, box.h);
      drawReplay(x, win, k - 250, st, box, dt, (e) => FX.sfx(e.k === 'x' ? 'trap' : e.k === 'g' ? 'gold' : e.k === 'b' ? 'bull' : e.k === 's' ? 'star' : 'hit'));
      x.textAlign = 'center'; x.fillStyle = '#eef4ff'; x.font = '700 120px Chakra, sans-serif'; x.fillText('+' + fmt(Math.max(0, st.score)), W / 2, box.y + box.h + 150);
      cue('m', T1, tt, () => { FX.music('final'); FX.sfx('whoosh'); });
    } else { // final score
      const k = tt - T2;
      cue('e0', T2, tt, () => { FX.musicOff(0.3); FX.sfx('whoosh'); });
      slam(x, name, W / 2, 330, 96, '#ffc94d', k / 1000);
      x.textAlign = 'center'; x.fillStyle = '#eef4ff'; x.font = '700 250px Chakra, sans-serif';
      x.fillText(fmt(Math.round(r.total * easeOut(k / 900))), W / 2, 600);
      x.fillStyle = '#8593aa'; x.font = '600 44px Chakra, sans-serif'; x.fillText(t('clipVs', fmt(PRO_PTS.total)).toUpperCase(), W / 2, 680);
      x.fillStyle = '#ff4fd8'; x.font = '700 44px Chakra, sans-serif'; x.fillText((t('roleLbl') + ': ' + t('role')[roleOf(r)]).toUpperCase(), W / 2, 1100);
      if (pro) {
        if (k > 1000) {
          const s = 1 + 1.2 * (1 - easeOut((k - 1000) / 260));
          x.save(); x.translate(W / 2, 880); x.rotate(-0.12); x.scale(s, s); x.globalAlpha = clamp((k - 1000) / 120, 0, 1);
          x.strokeStyle = '#ffc94d'; x.lineWidth = 10; x.strokeRect(-330, -105, 660, 170);
          x.fillStyle = '#ffc94d'; x.font = '700 140px Chakra, sans-serif'; x.textAlign = 'center'; x.fillText(t('signedStamp').toUpperCase(), 0, 20); x.restore();
        }
        cue('stamp', T2 + 1000, tt, () => { FX.sfx('stamp'); FX.sfx('cheer', 3); FX.say('beatpro', { pri: 3, delay: 0.3 }); });
      } else {
        slam(x, tierOf(r.total).name.toUpperCase(), W / 2, 880, 80, '#8be3ff', (k - 900) / 1000);
        cue('tier', T2 + 900, tt, () => FX.sfx('sum'));
      }
      x.fillStyle = '#8593aa'; x.font = '600 30px Chakra, sans-serif'; x.textAlign = 'center';
      x.fillText([o.event || cfg.event, o.date || today()].filter(Boolean).join(' · ').toUpperCase(), W / 2, 1240);
    }
  };
  draw(0, 0); rec.start(200);
  await new Promise((fin) => {
    const t0 = performance.now(); let last = t0;
    const f = (now) => {
      const tt = now - t0, dt = Math.min(50, now - last); last = now;
      draw(Math.min(tt, TOTAL), dt); if (onProg) onProg(Math.min(1, tt / TOTAL));
      if (tt < TOTAL + 150) requestAnimationFrame(f); else fin();
    };
    requestAnimationFrame(f);
  });
  rec.stop(); await stopped; if (tap) tap.stop(); vs.getTracks().forEach((tr) => tr.stop()); FX.musicOff(0.2);
  return new Blob(chunks, { type: mime.split(';')[0] });
}
async function saveClip(blob, name) {
  const ext = blob.type.indexOf('mp4') >= 0 ? 'mp4' : 'webm', fname = `pro-or-not-${name || 'clip'}.${ext}`;
  try {
    const file = new File([blob], fname, { type: blob.type });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'Pro or Not?' }); return; }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = fname;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 5000);
}
// button with three states: make the video → progress → save/share it (a second tap keeps the share sheet allowed)
function clipBtn(btn, get) {
  if (!btn) return;
  const lab = btn.querySelector('span'); let blob = null, busy = false;
  lab.textContent = t('clipBtn'); btn.disabled = false; btn.classList.remove('ready');
  if (!clipMime()) { btn.style.display = 'none'; return; }
  btn.style.display = '';
  btn.onclick = async () => {
    if (busy) return;
    const o = get();
    if (blob) { saveClip(blob, o.name); return; }
    busy = true; btn.disabled = true; lastInput = performance.now() + 15000;
    try {
      blob = await makeClip(o, (k) => { lab.textContent = t('clipMaking', Math.round(k * 100)); }); track('clips');
      lab.textContent = t('clipReady'); btn.classList.add('ready');
    } catch { lab.textContent = t('clipFail'); }
    busy = false; btn.disabled = false; lastInput = performance.now();
  };
}

/* ---------- boot ---------- */
applyI18n();
const m = location.hash.match(/^#c=(.+)$/);
if (m) { try { openCard(decodeURIComponent(m[1]).split('|')); } catch { attract(); } } else attract();
requestAnimationFrame(loop);

// test hook (used by tests/playthrough.py)
window.__pon = { PRO_PTS, act, reportData, get current() { return current; }, get res() { return res; }, showcase() { startShowcase(); }, get sc() { return sc.on ? sc.slides[sc.i] : null; }, makeClip, bestWindow, encodeWin, decodeWin,
  debugResults(total) { lastInput = performance.now() + 600000; mode = 'solo'; res = newResult(); res.reflex = { times: [], avg: 205, ok: 6, pts: Math.round(total * .3) }; res.aim = { hits: 23, shots: 25, acc: .92, bulls: 9, gold: 3, pts: Math.round(total * .3) }; res.mem = { best: 7, pts: Math.round(total * .2) }; res.fin = { hits: 15, traps: 1, pts: total - Math.round(total * .3) * 2 - Math.round(total * .2) }; res.total = total; results(); } };
})();
