'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const src = fs.readFileSync('src/game.js', 'utf8');
const clock = src.slice(src.indexOf('const realPerformance'), src.indexOf('/* ---------- config'));
let now = 0, next = 0;
const timers = new Map(), frames = new Map();
const window = {
  performance: {now: () => now},
  setTimeout(fn, delay) { const id = ++next; timers.set(id, {fn, at: now + delay}); return id; },
  clearTimeout(id) { timers.delete(id); },
  requestAnimationFrame(fn) { const id = ++next; frames.set(id, fn); return id; },
  cancelAnimationFrame(id) { frames.delete(id); },
};
const sandbox = {window};
vm.runInNewContext(`${clock}
  function loop() {}
  globalThis.clock = {setTimeout, clearTimeout, requestAnimationFrame, cancelAnimationFrame, pauseGame, resumeGame, now: () => performance.now()};
`, sandbox);
const c = sandbox.clock;
let fired = 0, frameTime = null;
c.setTimeout(() => fired++, 750);
c.requestAnimationFrame(t => { frameTime = t; });
now = 200; c.pauseGame();
for (const [id, fn] of frames) { frames.delete(id); fn(); }
now = 10200; assert.equal(c.now(), 200); assert.equal(fired, 0); assert.equal(frameTime, null);
c.resumeGame(); assert.equal(c.now(), 200);
for (const [id, fn] of frames) { frames.delete(id); fn(); }
assert.equal(frameTime, 200);
now = 10749; for (const [id, task] of timers) if (task.at <= now) { timers.delete(id); task.fn(); }
assert.equal(fired, 0);
now = 10750; for (const [id, task] of timers) if (task.at <= now) { timers.delete(id); task.fn(); }
assert.equal(fired, 1);
const cancelled = c.requestAnimationFrame(() => { throw Error('cancelled frame ran'); });
c.pauseGame(); for (const [id, fn] of frames) { frames.delete(id); fn(); }
c.cancelAnimationFrame(cancelled); c.resumeGame(); assert.equal(frames.size, 0);
const operator = src.slice(src.indexOf('let opReturn = null;'), src.indexOf("$('#op-reset').onclick"));
const panel = {};
vm.runInNewContext(`
  let current = 's-intro', handler = null, lastInput = 0, paused = false;
  const performance = {now: () => 123}, cfg = {event: '', lang: 'en', sound: '1', url: '', motion: 'auto'}, PRO_PTS = {total: 0};
  const elements = new Map();
  function $(id) { if (!elements.has(id)) elements.set(id, {value: '', textContent: '', innerHTML: ''}); return elements.get(id); }
  function pauseGame() { paused = true; } function resumeGame() { paused = false; }
  function board() { return []; } function reportHTML() { return ''; }
  function show(id) { current = id; } function attract() { current = 's-attract'; }
  function syncMotion() {} function applyPro() {} function save() {} function applyI18n() {}
  const cleanName = (v) => String(v || '').trim().slice(0, 18);
  const CFG_KEY = 'cfg', FX = {musicOff() {}, stopVoice() {}, preloadVoice() {}};
  ${operator}
  globalThis.test = {openOp, close: () => $('#op-close').onclick(), state: () => ({current, handler, paused, lastInput})};
`, panel);
panel.test.openOp(); assert.equal(panel.test.state().current, 's-op'); assert.equal(panel.test.state().paused, true);
panel.test.close(); assert.equal(panel.test.state().current, 's-intro'); assert.equal(panel.test.state().handler, null);
assert.equal(panel.test.state().paused, false); assert.equal(panel.test.state().lastInput, 123);
console.log('Operator pause clock, timers and frames passed');