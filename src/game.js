/* Pro or Not? — a 60-second esports skill check for an event booth.
   Three rounds (reflexes, aim, call memory), a pro benchmark, a daily
   leaderboard, a 2-player hot-seat duel and a QR score card.
   Plain JS, no build step, works offline. */
(() => {
'use strict';

/* ---------- config & i18n ---------- */
const CFG_KEY = 'pon_cfg';
const cfg = Object.assign({ event: '', lang: 'en', sound: '1', url: '' }, load(CFG_KEY, {}));

const T = {
  en: {
    eyebrow: '60-second esports skill check', step1: 'Reflexes', step2: 'Aim', step3: 'Call memory',
    play: 'TAP TO PLAY', duel: '2-PLAYER DUEL', today: "TODAY'S TOP 10", proline: 'Pro benchmark',
    initials: 'Enter your initials', save: 'SAVE', scan: 'Scan to keep your score card', again: 'PLAY AGAIN',
    duelres: 'DUEL RESULT', download: 'SAVE IMAGE', tryit: 'TRY IT YOURSELF',
    empty: 'Be the first one today', round: 'ROUND', of: 'OF',
    r1: 'REFLEXES', r1t: 'Wait for blue, then tap as fast as you can. 5 tries.',
    r2: 'AIM', r2t: 'Hit the targets before they vanish. 20 seconds.',
    r3: 'CALL MEMORY', r3t: 'Watch the calls, then repeat them. 25 seconds.',
    wait: 'WAIT…', go: 'TAP!', early: 'TOO SOON', earlySub: '+penalty', ms: 'ms', tapStart: 'Tap anywhere to start',
    watch: 'Watch the calls…', yourTurn: 'Your turn!', nice: 'Nice! Longer one…', oops: 'Missed — shorter one',
    pro: 'PRO!', notYet: 'NOT YET', close: 'SO CLOSE',
    rankRookie: 'Rookie', rankContender: 'Contender', rankSemi: 'Semi-pro', rankPro: 'Pro level',
    better: (p) => `Better than ${p}% of today's players`, firstToday: "First score of the day — set the bar!",
    vsPro: (d) => d >= 0 ? `${d} points above the pro benchmark` : `${-d} points below the pro benchmark`,
    bReflex: 'Reflexes', bAim: 'Aim', bMem: 'Call memory',
    avg: 'avg', hits: 'hits', seq: 'longest',
    player: (n) => `PLAYER ${n}`, wins: (n) => `${n} WINS!`, tie: "IT'S A TIE!", handTo: (n) => `Hand over to player ${n}`,
    saved: 'Saved!',
  },
  es: {
    eyebrow: 'Prueba de habilidad esports en 60 segundos', step1: 'Reflejos', step2: 'Puntería', step3: 'Memoria de jugadas',
    play: 'TOCÁ PARA JUGAR', duel: 'DUELO DE A 2', today: 'TOP 10 DE HOY', proline: 'Referencia pro',
    initials: 'Poné tus iniciales', save: 'GUARDAR', scan: 'Escaneá para llevarte tu puntaje', again: 'JUGAR DE NUEVO',
    duelres: 'RESULTADO DEL DUELO', download: 'GUARDAR IMAGEN', tryit: 'PROBALO VOS',
    empty: 'Sé el primero de hoy', round: 'RONDA', of: 'DE',
    r1: 'REFLEJOS', r1t: 'Esperá el azul y tocá lo más rápido que puedas. 5 intentos.',
    r2: 'PUNTERÍA', r2t: 'Acertá a los blancos antes de que desaparezcan. 20 segundos.',
    r3: 'MEMORIA DE JUGADAS', r3t: 'Mirá las jugadas y repetilas. 25 segundos.',
    wait: 'ESPERÁ…', go: '¡YA!', early: 'MUY PRONTO', earlySub: '+penalidad', ms: 'ms', tapStart: 'Tocá para empezar',
    watch: 'Mirá las jugadas…', yourTurn: '¡Te toca!', nice: '¡Bien! Va una más larga…', oops: 'Fallaste — va una más corta',
    pro: '¡PRO!', notYet: 'TODAVÍA NO', close: 'CASI',
    rankRookie: 'Novato', rankContender: 'Competidor', rankSemi: 'Semi-pro', rankPro: 'Nivel pro',
    better: (p) => `Mejor que el ${p}% de los jugadores de hoy`, firstToday: '¡Primer puntaje del día!',
    vsPro: (d) => d >= 0 ? `${d} puntos arriba de la referencia pro` : `${-d} puntos abajo de la referencia pro`,
    bReflex: 'Reflejos', bAim: 'Puntería', bMem: 'Memoria',
    avg: 'prom.', hits: 'aciertos', seq: 'máx.',
    player: (n) => `JUGADOR ${n}`, wins: (n) => `¡GANA ${n}!`, tie: '¡EMPATE!', handTo: (n) => `Pasale al jugador ${n}`,
    saved: '¡Guardado!',
  },
};
const t = (k, ...a) => { const v = (T[cfg.lang] || T.en)[k] ?? T.en[k]; return typeof v === 'function' ? v(...a) : v; };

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

/* ---------- dom helpers ---------- */
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
let current = null;
function show(id) {
  $$('.screen').forEach((s) => s.classList.toggle('on', s.id === id));
  current = id;
}
function applyI18n() {
  document.documentElement.lang = cfg.lang;
  $$('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  $('#event-name').textContent = cfg.event;
  $('#pro-score').textContent = PRO_PTS.total;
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
// Every input source funnels into act(kind, data): 'tap', 'dir', 'confirm', 'back'.
let handler = null;
let lastInput = performance.now();
function act(kind, data) { lastInput = performance.now(); if (handler) handler(kind, data); }

window.addEventListener('keydown', (e) => {
  if (current === 's-op' && e.target.matches('input,select')) return;
  const k = e.key;
  if (k === 'o' || k === 'O') { if (current !== 's-op') openOp(); return; }
  if (k === ' ' || k === 'Enter') { e.preventDefault(); act('tap'); act('confirm'); return; }
  const dir = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }[k];
  if (dir) { e.preventDefault(); act('dir', dir); return; }
  if (/^[a-zA-Z]$/.test(k)) act('letter', k.toUpperCase());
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

/* ---------- game flow ---------- */
let mode = 'solo';         // 'solo' | 'duel'
let players = [];          // results per player
let playerIdx = 0;
let res = null;            // current player's result

function newResult() { return { reflex: { times: [], avg: 0, pts: 0 }, aim: { hits: 0, shots: 0, pts: 0 }, mem: { best: 0, pts: 0 }, total: 0 }; }

function attract() {
  mode = 'solo'; players = []; playerIdx = 0;
  renderBoard();
  show('s-attract');
  handler = (k) => { if (k === 'tap' || k === 'confirm') startSolo(); };
}
function startSolo() { mode = 'solo'; players = [newResult()]; playerIdx = 0; res = players[0]; runRounds(); }
function startDuel() { mode = 'duel'; players = [newResult(), newResult()]; playerIdx = 0; res = players[0]; runRounds(); }

async function runRounds() {
  handler = null;
  await intro(1, 'r1', 'r1t'); await roundReflex();
  await intro(2, 'r2', 'r2t'); await roundAim();
  await intro(3, 'r3', 'r3t'); await roundMemory();
  res.total = res.reflex.pts + res.aim.pts + res.mem.pts;
  if (mode === 'duel' && playerIdx === 0) {
    playerIdx = 1; res = players[1];
    await handOver();
    return runRounds();
  }
  if (mode === 'duel') return duelResults();
  results();
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function intro(n, title, text) {
  show('s-intro');
  $('#intro-step').textContent = `${mode === 'duel' ? t('player', playerIdx + 1) + ' · ' : ''}${t('round')} ${n} ${t('of')} 3`;
  $('#intro-title').textContent = t(title);
  $('#intro-text').textContent = t(text);
  for (let c = 3; c > 0; c--) { $('#intro-count').textContent = c; beep(440, 0.06); await sleep(800); }
}
async function handOver() {
  show('s-intro');
  $('#intro-step').textContent = t('player', 1) + ': ' + players[0].total;
  $('#intro-title').textContent = t('player', 2);
  $('#intro-text').textContent = t('handTo', 2);
  $('#intro-count').textContent = '▶';
  await new Promise((r) => { handler = (k) => { if (k === 'tap' || k === 'confirm') { handler = null; r(); } }; });
}

function playScreen(which, label) {
  show('s-play');
  $$('.stage>*').forEach((el) => el.classList.toggle('on', el.id === which));
  $('#hud-round').textContent = label;
  $('#hud-player').textContent = mode === 'duel' ? 'P' + (playerIdx + 1) : '';
  setPoints(res.reflex.pts + res.aim.pts + res.mem.pts);
  setBar(1);
}
const setBar = (f) => { $('#hud-time').style.transform = `scaleX(${clamp(f, 0, 1)})`; };
const setPoints = (p) => { $('#hud-points').textContent = p; };

/* ----- round 1: reflexes ----- */
function roundReflex() {
  return new Promise((done) => {
    playScreen('reflex', t('r1'));
    const padEl = $('#reflex-pad'), lab = $('#reflex-label'), sub = $('#reflex-sub');
    let state = 'idle', goAt = 0, timer = 0, tries = 0;
    const set = (cls, a, b) => { padEl.className = 'reflex-pad ' + cls; lab.textContent = a; sub.textContent = b || ''; };
    const arm = () => {
      state = 'wait'; set('', t('wait'), `${tries + 1} / ${ROUND.reflexTries}`);
      timer = setTimeout(() => { state = 'go'; goAt = performance.now(); set('go', t('go'), ''); beep(880, 0.05, 'square', 0.08); }, 1100 + Math.random() * 1900);
    };
    const record = (ms) => {
      res.reflex.times.push(ms); tries++;
      setBar(1 - tries / ROUND.reflexTries);
      if (tries >= ROUND.reflexTries) {
        const avg = res.reflex.times.reduce((a, b) => a + b, 0) / tries;
        res.reflex.avg = Math.round(avg); res.reflex.pts = score.reflex(avg);
        setPoints(res.reflex.pts);
        handler = null; setTimeout(done, 900);
      } else setTimeout(arm, 900);
    };
    handler = (k) => {
      if (k !== 'tap') return;
      if (state === 'idle') { arm(); return; }
      if (state === 'wait') {
        clearTimeout(timer); state = 'pause'; beep(180, 0.15, 'sawtooth', 0.08);
        set('early', t('early'), t('earlySub')); record(600); return;
      }
      if (state === 'go') {
        const ms = Math.round(performance.now() - goAt); state = 'pause';
        beep(1200, 0.05); set('', ms + ' ' + t('ms'), `${tries + 1} / ${ROUND.reflexTries}`); record(ms);
      }
    };
    set('', t('r1'), t('tapStart'));
  });
}

/* ----- round 2: aim ----- */
function roundAim() {
  return new Promise((done) => {
    playScreen('aim', t('r2'));
    const cv = $('#aim'), cx = cv.getContext('2d');
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let W = 0, H = 0;
    const fit = () => { const r = cv.getBoundingClientRect(); W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    fit();
    const R = () => clamp(Math.min(W, H) * 0.075, 26, 60);
    let targets = [], pops = [], start = performance.now(), nextSpawn = 0, running = true;
    pad.x = 0.5; pad.y = 0.5; pad.active = false;
    const spawn = (now) => {
      const r = R();
      targets.push({ x: r + Math.random() * (W - 2 * r), y: r + Math.random() * (H - 2 * r), born: now, life: 1500, r });
    };
    const shoot = (x, y) => {
      res.aim.shots++;
      const now = performance.now();
      for (let i = targets.length - 1; i >= 0; i--) {
        const tg = targets[i], k = 1 - (now - tg.born) / tg.life, rr = tg.r * (0.45 + 0.55 * k);
        if (Math.hypot(x - tg.x, y - tg.y) <= rr + 6) {
          targets.splice(i, 1); res.aim.hits++; beep(990, 0.04);
          pops.push({ x: tg.x, y: tg.y, at: now, ok: true });
          setPoints(res.reflex.pts + score.aim(res.aim.hits, res.aim.hits / res.aim.shots));
          return;
        }
      }
      pops.push({ x, y, at: now, ok: false }); beep(200, 0.05, 'triangle', 0.06);
    };
    const onDown = (e) => { e.preventDefault(); const r = cv.getBoundingClientRect(); lastInput = performance.now(); shoot(e.clientX - r.left, e.clientY - r.top); };
    cv.addEventListener('pointerdown', onDown);
    handler = (k, d) => { if (k === 'tap' && d && d.pad) shoot(pad.x * W, pad.y * H); };
    window.addEventListener('resize', fit);
    const frame = (now) => {
      if (!running) return;
      const el = now - start, left = ROUND.aimTime - el;
      setBar(left / ROUND.aimTime);
      if (now >= nextSpawn && targets.length < 2) { spawn(now); nextSpawn = now + 380 + Math.random() * 380; }
      targets = targets.filter((tg) => now - tg.born < tg.life);
      cx.clearRect(0, 0, W, H);
      for (const tg of targets) {
        const k = 1 - (now - tg.born) / tg.life, rr = tg.r * (0.45 + 0.55 * k);
        cx.beginPath(); cx.arc(tg.x, tg.y, rr, 0, Math.PI * 2); cx.fillStyle = '#38b6ff'; cx.fill();
        cx.beginPath(); cx.arc(tg.x, tg.y, rr * 0.62, 0, Math.PI * 2); cx.fillStyle = '#0d1d33'; cx.fill();
        cx.beginPath(); cx.arc(tg.x, tg.y, rr * 0.28, 0, Math.PI * 2); cx.fillStyle = '#f4f8fc'; cx.fill();
      }
      pops = pops.filter((p) => now - p.at < 450);
      for (const p of pops) {
        const a = 1 - (now - p.at) / 450;
        cx.globalAlpha = a; cx.strokeStyle = p.ok ? '#3ddc97' : '#ff6b6b'; cx.lineWidth = 3;
        cx.beginPath(); cx.arc(p.x, p.y, 14 + (1 - a) * 22, 0, Math.PI * 2); cx.stroke(); cx.globalAlpha = 1;
      }
      if (pad.active) {
        const x = pad.x * W, y = pad.y * H; cx.strokeStyle = '#ffd166'; cx.lineWidth = 2;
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
    playScreen('memory', t('r3'));
    const DIRS = ['up', 'down', 'left', 'right'], ICON = { up: '▲', down: '▼', left: '◀', right: '▶' };
    const box = $('#memory'), status = $('#mem-status'), seqEl = $('#mem-seq');
    const btn = (d) => box.querySelector(`.dir[data-dir="${d}"]`);
    let L = 3, seq = [], pos = 0, inputMs = 0, lastTick = 0, phase = 'show', over = false, pts = 0;

    const tick = (now) => {
      if (over) return;
      inputMs += now - lastTick; setBar(1 - inputMs / ROUND.memTime); if (inputMs >= ROUND.memTime) return finish();
      lastTick = now; requestAnimationFrame(tick);
    };
    const finish = () => {
      over = true; handler = null; box.classList.add('locked');
      res.mem.pts = score.mem(pts); setPoints(res.reflex.pts + res.aim.pts + res.mem.pts);
      setTimeout(() => { box.classList.remove('locked'); done(); }, 700);
    };
    const drawSeq = () => { seqEl.innerHTML = seq.map((d, i) => `<i class="${i < pos ? 'ok' : ''}">${i < pos ? ICON[d] : ''}</i>`).join(''); };
    const playSeq = async () => {
      phase = 'show'; box.classList.add('locked'); status.textContent = t('watch');
      seq = Array.from({ length: L }, () => DIRS[Math.floor(Math.random() * 4)]); pos = 0; drawSeq();
      await sleep(450);
      for (const d of seq) {
        if (over) return;
        btn(d).classList.add('lit'); beep({ up: 523, right: 659, down: 392, left: 784 }[d], 0.12);
        await sleep(420); btn(d).classList.remove('lit'); await sleep(150);
      }
      if (over) return;
      box.classList.remove('locked'); status.textContent = t('yourTurn'); phase = 'input';
    };
    const press = (d) => {
      if (phase !== 'input' || over) return;
      const b = btn(d); b.classList.add('press'); setTimeout(() => b.classList.remove('press'), 120);
      if (d === seq[pos]) {
        pos++; drawSeq(); beep({ up: 523, right: 659, down: 392, left: 784 }[d], 0.08);
        if (pos === seq.length) {
          pts += L * 30; res.mem.best = Math.max(res.mem.best, L);
          setPoints(res.reflex.pts + res.aim.pts + score.mem(pts));
          status.textContent = t('nice'); L++; phase = 'pause'; setTimeout(playSeq, 500);
        }
      } else {
        const cells = seqEl.querySelectorAll('i'); if (cells[pos]) cells[pos].className = 'bad';
        beep(160, 0.2, 'sawtooth', 0.08);
        status.textContent = t('oops'); L = Math.max(3, L - 1); phase = 'pause'; setTimeout(playSeq, 700);
      }
    };
    box.querySelectorAll('.dir').forEach((b) => { b.onpointerdown = (e) => { e.preventDefault(); lastInput = performance.now(); press(b.dataset.dir); }; });
    // swipe support on the whole stage
    let sx = 0, sy = 0;
    box.onpointerdown = (e) => { if (!e.target.closest('.dir')) { sx = e.clientX; sy = e.clientY; } };
    box.onpointerup = (e) => {
      if (e.target.closest('.dir')) return;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.hypot(dx, dy) > 40) press(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
    };
    handler = (k, d) => { if (k === 'dir') press(d); };
    requestAnimationFrame((n) => { lastTick = n; tick(n); });
    playSeq();
  });
}

/* ---------- results ---------- */
function rankOf(total) {
  const f = total / PRO_PTS.total;
  if (f >= 1) return t('rankPro');
  if (f >= 0.85) return t('rankSemi');
  if (f >= 0.6) return t('rankContender');
  return t('rankRookie');
}
function verdictOf(total) {
  const f = total / PRO_PTS.total;
  return f >= 1 ? t('pro') : f >= 0.85 ? t('close') : t('notYet');
}
function breakdownHTML(r) {
  const row = (name, pts, pro, extra) =>
    `<li><span>${name}</span><span class="bar"><i style="width:${pts / 10}%"></i><u style="left:${pro / 10}%"></u></span><em>${pts} · ${extra}</em></li>`;
  return row(t('bReflex'), r.reflex.pts, PRO_PTS.reflex, `${t('avg')} ${r.reflex.avg}${t('ms')}`) +
    row(t('bAim'), r.aim.pts, PRO_PTS.aim, `${r.aim.hits} ${t('hits')}`) +
    row(t('bMem'), r.mem.pts, PRO_PTS.mem, `${t('seq')} ${r.mem.best}`);
}

let savedName = '';
function results() {
  show('s-results');
  const b = board();
  const lower = b.filter((e) => e.s < res.total).length;
  $('#res-player').textContent = rankOf(res.total);
  const v = $('#res-verdict'); v.textContent = verdictOf(res.total); v.classList.toggle('pro', res.total >= PRO_PTS.total);
  countUp($('#res-total'), res.total);
  $('#res-rank').textContent = (b.length ? t('better', Math.round((lower / b.length) * 100)) : t('firstToday')) + ' · ' + t('vsPro', res.total - PRO_PTS.total);
  $('#res-break').innerHTML = breakdownHTML(res);
  savedName = '';
  $('#entry').style.display = ''; $('#share').style.display = 'none';
  beep(res.total >= PRO_PTS.total ? 1047 : 523, 0.25, 'triangle', 0.12);
  initialsEntry();
}
function countUp(el, to) {
  const start = performance.now(), d = 900;
  const step = (n) => { const k = clamp((n - start) / d, 0, 1); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}

const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
function initialsEntry() {
  const letters = [0, 0, 0]; let cur = 0;
  const slots = $('#slots');
  const draw = () => {
    slots.innerHTML = letters.map((l, i) =>
      `<div class="slot ${i === cur ? 'cur' : ''}" data-i="${i}"><button data-d="1" aria-label="next letter">▲</button><b>${ABC[l]}</b><button data-d="-1" aria-label="previous letter">▼</button></div>`).join('');
  };
  draw();
  slots.onpointerdown = (e) => {
    const s = e.target.closest('.slot'); if (!s) return; e.preventDefault();
    cur = +s.dataset.i; const d = e.target.dataset.d;
    if (d) letters[cur] = (letters[cur] + (d === '1' ? 1 : ABC.length - 1)) % ABC.length;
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
function cardPayload(r, name) {
  return { n: name, s: r.total, ra: r.reflex.avg, rp: r.reflex.pts, ah: r.aim.hits, ap: r.aim.pts, mb: r.mem.best, mp: r.mem.pts, e: cfg.event, d: new Date().toISOString().slice(0, 10), l: cfg.lang };
}
function cardURL(p) {
  const base = (cfg.url || location.href).split('#')[0];
  return base + '#c=' + btoa(unescape(encodeURIComponent(JSON.stringify(p))));
}
function renderQR() {
  try {
    const qr = qrcode(0, 'M'); qr.addData(cardURL(cardPayload(res, savedName))); qr.make();
    $('#qr').innerHTML = qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
  } catch { $('#qr').textContent = ''; }
}
function openCard(p) {
  if (p.l && T[p.l]) cfg.lang = p.l;
  applyI18n();
  const r = { total: p.s, reflex: { avg: p.ra, pts: p.rp }, aim: { hits: p.ah, pts: p.ap }, mem: { best: p.mb, pts: p.mp } };
  $('#card-name').textContent = p.n;
  $('#card-total').textContent = p.s;
  $('#card-rank').textContent = rankOf(p.s) + ' · ' + t('vsPro', p.s - PRO_PTS.total);
  $('#card-break').innerHTML = breakdownHTML(r);
  $('#card-event').textContent = [p.e, p.d].filter(Boolean).join(' · ');
  show('s-card');
  handler = null;
  $('#btn-card-dl').onclick = () => downloadCard(p, r);
  $('#btn-card-play').onclick = () => { history.replaceState(null, '', location.pathname); attract(); };
}
function downloadCard(p, r) {
  const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#12345a'); g.addColorStop(0.7, '#07111f'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.fillStyle = '#8fd6ff'; x.font = '600 34px Segoe UI, Arial'; x.fillText(t('eyebrow').toUpperCase(), 80, 140);
  x.fillStyle = '#f4f8fc'; x.font = '900 150px Segoe UI, Arial'; x.fillText('PRO', 80, 300);
  x.fillStyle = '#38b6ff'; x.fillText('OR NOT?', 80, 440);
  x.fillStyle = '#ffd166'; x.font = '900 70px Segoe UI, Arial'; x.fillText(p.n, 80, 580);
  x.fillStyle = '#38b6ff'; x.font = '900 200px Segoe UI, Arial'; x.fillText(String(p.s), 80, 790);
  x.fillStyle = '#8ea6c2'; x.font = '400 44px Segoe UI, Arial'; x.fillText('/ 3000 · ' + rankOf(p.s), 80, 860);
  const rows = [[t('bReflex'), r.reflex.pts, PRO_PTS.reflex], [t('bAim'), r.aim.pts, PRO_PTS.aim], [t('bMem'), r.mem.pts, PRO_PTS.mem]];
  rows.forEach(([n, v, pro], i) => {
    const y = 960 + i * 90;
    x.fillStyle = '#f4f8fc'; x.font = '600 38px Segoe UI, Arial'; x.fillText(n, 80, y);
    x.fillStyle = '#11253f'; x.fillRect(420, y - 26, 520, 20);
    x.fillStyle = '#38b6ff'; x.fillRect(420, y - 26, 520 * v / 1000, 20);
    x.fillStyle = '#ffd166'; x.fillRect(420 + 520 * pro / 1000 - 3, y - 34, 6, 36);
  });
  x.fillStyle = '#8ea6c2'; x.font = '400 34px Segoe UI, Arial'; x.fillText([p.e, p.d].filter(Boolean).join(' · '), 80, 1270);
  const a = document.createElement('a'); a.download = `pro-or-not-${p.n}-${p.s}.png`; a.href = c.toDataURL('image/png'); a.click();
}

/* ---------- duel ---------- */
function duelResults() {
  show('s-duel');
  const [a, b] = players;
  $('#duel-winner').textContent = a.total === b.total ? t('tie') : t('wins', t('player', a.total > b.total ? 1 : 2));
  $('#duel-cols').innerHTML = players.map((r, i) =>
    `<div class="${r.total > players[1 - i].total ? 'w' : ''}"><h3>${t('player', i + 1)}</h3><div class="total"><b>${r.total}</b><span>/ 3000</span></div><ul class="breakdown">${breakdownHTML(r)}</ul></div>`).join('');
  beep(880, 0.2, 'triangle', 0.12);
  handler = (k) => { if (k === 'confirm') attract(); };
}

/* ---------- leaderboard ---------- */
function renderBoard() {
  const b = board().slice(0, 10);
  $('#board').innerHTML = b.length
    ? b.map((e) => `<li class="${e.n === savedName ? 'me' : ''}"><span>${e.n}</span><b>${e.s}</b></li>`).join('')
    : `<li class="empty">${t('empty')}</li>`;
}

/* ---------- operator panel ---------- */
let opReturn = null;
function openOp() {
  opReturn = current; const prevHandler = handler; handler = null;
  $('#op-event').value = cfg.event; $('#op-lang').value = cfg.lang; $('#op-sound').value = cfg.sound; $('#op-url').value = cfg.url;
  const b = board();
  $('#op-stats').textContent = `Today: ${b.length} saved scores · best ${b[0] ? b[0].s : '—'} · pro benchmark ${PRO_PTS.total}`;
  show('s-op');
  $('#op-close').onclick = () => {
    cfg.event = $('#op-event').value.trim(); cfg.lang = $('#op-lang').value; cfg.sound = $('#op-sound').value; cfg.url = $('#op-url').value.trim();
    save(CFG_KEY, cfg); applyI18n();
    if (opReturn === 's-attract' || !prevHandler) attract(); else { show(opReturn); handler = prevHandler; }
  };
}
$('#op-reset').onclick = () => { if (confirm("Delete today's leaderboard?")) { save(dayKey(), []); $('#op-stats').textContent = 'Board cleared.'; } };
$('#op-full').onclick = () => { const d = document.documentElement; (d.requestFullscreen || d.webkitRequestFullscreen || (() => {})).call(d); };
$('#op-export').onclick = () => {
  const rows = [['initials', 'score', 'reflex_avg_ms', 'aim_hits', 'memory_best', 'time']].concat(board().map((e) => [e.n, e.s, e.r, e.h, e.m, new Date(e.t).toISOString()]));
  const a = document.createElement('a'); a.download = dayKey().replace('pon_board_', 'pro-or-not-') + '.csv';
  a.href = 'data:text/csv;charset=utf-8,' + encodeURIComponent(rows.map((r) => r.join(',')).join('\n')); a.click();
};
// hidden corner: hold 3 s to open the panel (for touch-only kiosks)
let holdT = 0;
$('#corner').addEventListener('pointerdown', () => { holdT = setTimeout(openOp, 3000); });
['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => $('#corner').addEventListener(ev, () => clearTimeout(holdT)));

/* ---------- global taps ---------- */
$('#btn-play').onclick = (e) => { e.stopPropagation(); lastInput = performance.now(); startSolo(); };
$('#btn-duel').onclick = (e) => { e.stopPropagation(); lastInput = performance.now(); startDuel(); };
$('#btn-again').onclick = () => attract();
$('#btn-duel-again').onclick = () => attract();
$('#s-intro').addEventListener('pointerdown', () => act('tap'));
$('#reflex').addEventListener('pointerdown', (e) => { e.preventDefault(); act('tap'); });
document.addEventListener('contextmenu', (e) => e.preventDefault());

/* ---------- main loop: gamepad + idle reset ---------- */
let lastFrame = performance.now();
function loop(now) {
  pollPad(now - lastFrame); lastFrame = now;
  const idle = now - lastInput;
  if ((current === 's-results' || current === 's-duel') && idle > 30000) attract();
  requestAnimationFrame(loop);
}

/* ---------- boot ---------- */
applyI18n();
const m = location.hash.match(/^#c=(.+)$/);
if (m) {
  try { openCard(JSON.parse(decodeURIComponent(escape(atob(m[1]))))); } catch { attract(); }
} else attract();
requestAnimationFrame(loop);

// test hook (used by the automated checks in tests/)
window.__pon = { score, PRO_PTS, act, get current() { return current; }, get res() { return res; } };
})();
