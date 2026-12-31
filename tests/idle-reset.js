'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const src = fs.readFileSync('src/game.js', 'utf8');
const intro = src.slice(src.indexOf('function intro(n)'), src.indexOf('function playScreen('));
const loop = src.slice(src.indexOf('function loop(now)'), src.indexOf('/* ---------- big booth screens'));
const sandbox = { console };
vm.runInNewContext(`
  let current, lastInput = 0, lastFrame = 0, handler, runId = 0, mode = 'solo', playerIdx = 0;
  let players = [{total: 42}], sc = {on: false, lastEnd: 0}, resets = 0;
  const elements = new Map();
  function $(id) { if (!elements.has(id)) elements.set(id, {classList: {add() {}, remove() {}}, style: {}}); return elements.get(id); }
  function show(id) { current = id; } function attract() { runId++; current = 's-attract'; resets++; }
  function t(key) { return key.endsWith('rules') ? [] : key; }
  function demoHTML() { return ''; } function fmt(x) { return x; }
  const ICON = {hand: ''}, FX = {music() {}, say() {}, stopVoice() {}, sfx() {}};
  const A = () => ({screen() {}});
  function sleep() { return new Promise(() => {}); }
  function pollPad() {} function requestAnimationFrame() {} function startShowcase() {}
  ${intro}\n${loop}
  globalThis.test = { intro, handOver, loop, ready: () => $('#btn-ready').onclick(),
    state: () => ({current, resets}), setInput: n => lastInput = n };
`, sandbox);
const t = sandbox.test;
t.intro(1); t.loop(40000); assert.equal(t.state().current, 's-intro');
t.loop(40001); assert.equal(t.state().current, 's-attract');
t.ready(); assert.equal(t.state().current, 's-attract');
t.setInput(50000); t.handOver(); t.loop(90001);
assert.equal(t.state().current, 's-attract'); assert.equal(t.state().resets, 2);
t.ready(); assert.equal(t.state().current, 's-attract');
console.log('Tutorial and handover idle reset passed');