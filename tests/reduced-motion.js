'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const media = { matches: false }, frames = [];
let mode = 'auto', now = 1000, vibrations = 0;
const sandbox = { window: {}, matchMedia: () => media, performance: { now: () => now }, navigator: { vibrate: () => vibrations++ }, requestAnimationFrame: (f) => frames.push(f) };
vm.runInNewContext(fs.readFileSync('src/fx.js', 'utf8'), sandbox);
const FX = sandbox.window.FX;
FX.config({ motion: () => mode });
assert.equal(FX.reduce(), false);
media.matches = true;
assert.equal(FX.reduce(), true);
mode = 'off'; assert.equal(FX.reduce(), false);
mode = 'on'; media.matches = false; assert.equal(FX.reduce(), true);

const el = { style: {} };
FX.shake(el); FX.slowmo(); FX.buzz(10);
assert.equal(frames.length, 0);
assert.equal(FX.timeScale(), 1);
assert.equal(vibrations, 0);
FX.confetti({ getBoundingClientRect() { throw Error('confetti must not start'); } });
const arcs = [], lines = [];
const cx = { beginPath() {}, arc(x, y, r) { arcs.push(r); }, stroke() {}, moveTo() { lines.push(1); }, lineTo() {} };
const particles = FX.particles();
particles.burst(0, 0, ['red']); particles.ring(0, 0, 10, 'red'); particles.draw(cx, 50);
assert.deepEqual(arcs, [10]); assert.equal(lines.length, 0);

mode = 'off';
FX.slowmo(); assert.equal(FX.timeScale(), 0.28);
FX.shake(el); assert.equal(frames.length, 1);
frames.shift()(); assert.notEqual(el.style.translate, '');
mode = 'on'; frames.shift()(); assert.equal(el.style.translate, '');
assert.equal(FX.timeScale(), 1);
mode = 'off'; assert.equal(FX.timeScale(), 1);
console.log('Reduced-motion effects passed');