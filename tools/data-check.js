#!/usr/bin/env node
// Cross-reference integrity check for js/data.js.
// Loads the real data module (no regex guessing) and verifies that every id referenced by
// maps, evolutions, encounters and the level-up pool actually exists. Run: node tools/data-check.js
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const dataPath = path.join(__dirname, '..', 'js', 'data.js');
const code = fs.readFileSync(dataPath, 'utf8');
const sandbox = { window: {} };
vm.createContext(sandbox);
vm.runInContext(code, sandbox, { filename: 'data.js' });
const D = sandbox.window.ARK && sandbox.window.ARK.DATA;
if (!D) {
  console.error('FAIL: data.js did not expose window.ARK.DATA');
  process.exit(1);
}

const problems = [];
const counts = {
  MAPS: Object.keys(D.MAPS || {}).length,
  ENEMIES: Object.keys(D.ENEMIES || {}).length,
  BOSSES: Object.keys(D.BOSSES || {}).length,
  LEADS: Object.keys(D.LEADS || {}).length,
  SUPPORTS: Object.keys(D.SUPPORTS || {}).length,
  RELICS: Object.keys(D.RELICS || {}).length,
  EVOLUTIONS: Object.keys(D.EVOLUTIONS || {}).length,
  META_UPGRADES: list(D.META_UPGRADES).length,
  ENCOUNTERS: list(D.ENCOUNTERS).length
};

function list(x) {
  return Array.isArray(x) ? x : Object.values(x || {});
}
const has = (map, id) => !!(map && Object.prototype.hasOwnProperty.call(map, id));

// Enemies / bosses / maps
Object.entries(D.MAPS || {}).forEach(([id, map]) => {
  (map.enemies || []).forEach((e) => {
    if (!has(D.ENEMIES, e)) problems.push(`map ${id}: unknown enemy "${e}"`);
  });
  (map.elites || []).forEach((e) => {
    if (!has(D.ENEMIES, e)) problems.push(`map ${id}: unknown elite "${e}"`);
    else if (D.ENEMIES[e].tier !== 'elite') problems.push(`map ${id}: elite "${e}" is not tier=elite`);
  });
  if (map.boss && !has(D.BOSSES, map.boss)) problems.push(`map ${id}: unknown boss "${map.boss}"`);
  if (map.hiddenBoss && !has(D.BOSSES, map.hiddenBoss)) problems.push(`map ${id}: unknown hiddenBoss "${map.hiddenBoss}"`);
  if (!map.bg) problems.push(`map ${id}: missing bg colour`);
  // 分阶段波次：时间必须递增、池子里的兵种必须存在、且不能包含精锐
  let lastAt = -1;
  (map.phases || []).forEach((ph, i) => {
    if (typeof ph.at !== 'number') problems.push(`map ${id} phase ${i}: missing numeric at`);
    else if (ph.at <= lastAt) problems.push(`map ${id} phase ${i}: at ${ph.at} not increasing`);
    else lastAt = ph.at;
    if (!ph.name) problems.push(`map ${id} phase ${i}: missing name`);
    if (!Array.isArray(ph.pool) || !ph.pool.length) problems.push(`map ${id} phase ${i}: empty pool`);
    (ph.pool || []).forEach((e) => {
      if (!has(D.ENEMIES, e)) problems.push(`map ${id} phase ${i}: unknown enemy "${e}"`);
      else if (D.ENEMIES[e].tier === 'elite') problems.push(`map ${id} phase ${i}: elite "${e}" must not appear in pool`);
    });
  });
});
Object.entries(D.ENEMIES || {}).forEach(([id, e]) => {
  if (e.sprite && !has(D.ENEMIES, e.sprite)) problems.push(`enemy ${id}: unknown sprite base "${e.sprite}"`);
  if (!e.tier) problems.push(`enemy ${id}: missing tier`);
});

// Support level tables + evolution recipes
Object.entries(D.SUPPORTS || {}).forEach(([id, sup]) => {
  if (!Array.isArray(sup.levels) || sup.levels.length !== 5) {
    problems.push(`support ${id}: expected 5 level entries, got ${sup.levels ? sup.levels.length : 0}`);
  }
  if (!sup.name) problems.push(`support ${id}: missing name`);
});
Object.entries(D.EVOLUTIONS || {}).forEach(([key, evo]) => {
  if (!has(D.SUPPORTS, evo.supportId)) problems.push(`evolution ${key}: unknown supportId "${evo.supportId}"`);
  if (!has(D.RELICS, evo.relicId)) problems.push(`evolution ${key}: unknown relicId "${evo.relicId}"`);
  if (!evo.name) problems.push(`evolution ${key}: missing name`);
});

// Encounter choices
list(D.ENCOUNTERS).forEach((enc) => {
  if (!enc.id) problems.push('encounter: entry without id');
  if (!Array.isArray(enc.choices) || enc.choices.length === 0) {
    problems.push(`encounter ${enc.id}: no choices`);
  }
  (enc.choices || []).forEach((ch, i) => {
    const eff = ch.effect || {};
    if (eff.relic && !has(D.RELICS, eff.relic)) problems.push(`encounter ${enc.id} choice ${i}: unknown relic "${eff.relic}"`);
    if (eff.support && !has(D.SUPPORTS, eff.support)) problems.push(`encounter ${enc.id} choice ${i}: unknown support "${eff.support}"`);
    if (!ch.label) problems.push(`encounter ${enc.id} choice ${i}: missing label`);
  });
});

// Meta upgrades
list(D.META_UPGRADES).forEach((up, i) => {
  if (!up.id) problems.push(`meta upgrade ${i}: missing id`);
});

// Medals referencing relics
list(D.MEDALS).forEach((m) => {
  if (m.relic && !has(D.RELICS, m.relic)) problems.push(`medal ${m.id}: unknown relic "${m.relic}"`);
});

console.log('counts:', JSON.stringify(counts));
if (problems.length) {
  console.error(`FAIL: ${problems.length} problem(s)`);
  problems.slice(0, 40).forEach((p) => console.error(' -', p));
  process.exit(1);
}
console.log('OK: all data cross-references resolve');
