'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync('src/game.js', 'utf8').split('/* ---------- storage ---------- */')[1].split('/* ---------- event report:')[0];
let now = new Date(2026, 11, 31, 12);
class Clock extends Date { constructor(...args) { super(...(args.length ? args : [now.getTime()])); } }
function storage(entries) {
  const data = new Map(Object.entries(entries));
  return { data, get length() { return data.size; }, key(i) { return [...data.keys()][i]; }, getItem(k) { return data.get(k) ?? null; }, setItem(k, v) { data.set(k, v); }, removeItem(k) { data.delete(k); } };
}
const store = storage({
  'pon_board_2026-12-24': 'old', 'pon_stats_2026-12-24': 'old',
  'pon_board_2026-12-25': 'keep', 'pon_stats_2026-12-31': 'keep',
  'pon_board_2027-01-01': 'future', 'pon_board_2026-02-30': 'invalid',
  'pon_hl_2026-12-24': 'highlight', 'other': 'unrelated', 'pon_cfg': '{"lang":"es"}'
});
const context = vm.createContext({ localStorage: store, Date: Clock });
vm.runInContext('var earlyConfig = load("pon_cfg", {});\n' + source, context);
assert.equal(context.earlyConfig.lang, 'es');
assert.equal(store.data.has('pon_board_2026-12-24'), false);
assert.equal(store.data.has('pon_stats_2026-12-24'), false);
for (const key of ['pon_board_2026-12-25', 'pon_stats_2026-12-31', 'pon_board_2027-01-01', 'pon_board_2026-02-30', 'pon_hl_2026-12-24', 'other']) assert.equal(store.data.has(key), true, key);
now = new Date(2027, 0, 1, 12);
vm.runInContext('load(dayKey(), [])', context);
assert.equal(store.data.has('pon_board_2026-12-25'), false);
for (const method of ['length', 'key', 'removeItem', 'getItem', 'setItem']) {
  const broken = storage({ 'pon_board_2026-12-01': 'old' });
  Object.defineProperty(broken, method, { get() { throw Error('storage unavailable'); } });
  const ctx = vm.createContext({ localStorage: broken, Date: Clock });
  assert.doesNotThrow(() => vm.runInContext(source + '\nload("x", []); save("x", 1);', ctx));
}
const denied = vm.createContext({ Date: Clock });
Object.defineProperty(denied, 'localStorage', { get() { throw Error('storage denied'); } });
assert.doesNotThrow(() => vm.runInContext(source + '\nload("x", []); save("x", 1);', denied));
console.log('Storage pruning passed');