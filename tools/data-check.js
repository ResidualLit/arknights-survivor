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
  BONDS: Object.keys(D.BONDS || {}).length,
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
  // 关底 Boss：支持单 Boss（bossId）或双 Boss 随机池（bossIds，每把开局随机锁定一位）
  const bossPool = Array.isArray(map.bossIds) && map.bossIds.length ? map.bossIds : (map.bossId ? [map.bossId] : []);
  if (!bossPool.length) problems.push(`map ${id}: missing bossId / bossIds`);
  bossPool.forEach((bid) => {
    if (!has(D.BOSSES, bid)) problems.push(`map ${id}: unknown boss "${bid}"`);
  });
  if (Array.isArray(map.bossIds)) {
    if (map.bossIds.length < 2) problems.push(`map ${id}: bossIds pool needs at least 2 bosses`);
    if (new Set(map.bossIds).size !== map.bossIds.length) problems.push(`map ${id}: duplicate bossIds entry`);
  }
  if (map.hiddenBossId || map.hiddenReqRelic) problems.push(`map ${id}: legacy hiddenBossId/hiddenReqRelic is no longer supported (use bossIds pool)`);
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
// 被击倒后分裂（splitOnDeath）：目标必须存在、数量 1~4、目标本身必须是 summonedOnly 且不能再分裂（禁止无限套娃）
Object.entries(D.ENEMIES || {}).forEach(([id, e]) => {
  const sp = e.splitOnDeath;
  if (!sp) return;
  if (!has(D.ENEMIES, sp.id)) {
    problems.push(`enemy ${id}: splitOnDeath target "${sp.id}" does not exist`);
    return;
  }
  if (sp.id === id) problems.push(`enemy ${id}: splitOnDeath cannot point to itself`);
  if (!(Number.isInteger(sp.count) && sp.count >= 1 && sp.count <= 4)) problems.push(`enemy ${id}: splitOnDeath.count must be 1..4, got ${sp.count}`);
  const target = D.ENEMIES[sp.id];
  if (!target.summonedOnly) problems.push(`enemy ${id}: splitOnDeath target "${sp.id}" must be marked summonedOnly`);
  if (target.splitOnDeath) problems.push(`enemy ${id}: splitOnDeath target "${sp.id}" must not split again`);
});
// Boss 完整性：每个 Boss 都要有结局文案，并且仓库里必须有对应的官方 Q 版立绘 PNG
(function checkBosses() {
  Object.entries(D.BOSSES || {}).forEach(([id, b]) => {
    if (b.id !== id) problems.push(`boss ${id}: id field "${b.id}" mismatch`);
    if (!b.name || !b.title) problems.push(`boss ${id}: missing name/title`);
    if (!b.endingTitle || !b.endingDesc) problems.push(`boss ${id}: missing endingTitle/endingDesc`);
    const png = path.join(__dirname, '..', 'assets', 'enemies', `${id}.png`);
    if (!fs.existsSync(png)) problems.push(`boss ${id}: missing sprite assets/enemies/${id}.png`);
    else if (fs.statSync(png).size < 500) problems.push(`boss ${id}: sprite assets/enemies/${id}.png looks empty`);
  });
})();

// 相同立绘 / 相同名字被两只不同敌人复用，说明又走回“换色/换名复用同一张图”的老路
(function checkEnemyUniqueness() {
  const byName = {};
  Object.entries(D.ENEMIES || {}).forEach(([id, e]) => {
    const key = (e.name || '').trim();
    if (!key) problems.push(`enemy ${id}: missing name`);
    if (byName[key]) problems.push(`enemy ${id}: duplicate name "${key}" (also ${byName[key]})`);
    byName[key] = id;
    if (e.sprite) problems.push(`enemy ${id}: sprite reuse "${e.sprite}" is not allowed (一怪一立绘)`);
  });
})();
// 地图常规池不许出现 tier=elite 的兵种（精锐只在 MAPS.elites 里抽）
Object.entries(D.MAPS || {}).forEach(([mid, map]) => {
  (map.enemies || []).forEach((e) => {
    const def = D.ENEMIES && D.ENEMIES[e];
    if (def && def.tier === 'elite') problems.push(`map ${mid}: elite "${e}" must not sit in MAPS.enemies`);
  });
  const elites = map.elites || [];
  if (elites.length && elites.length < 2) problems.push(`map ${mid}: expected at least 2 elites, got ${elites.length}`);
  // 分裂体（summonedOnly）不能出现在直接刷新池里：只能由别的敌人被击倒后分裂产生
  const splitIds = new Set(Object.values(D.ENEMIES || {}).filter((e) => e.splitOnDeath).map((e) => e.splitOnDeath.id));
  (map.enemies || []).forEach((e) => {
    const def = D.ENEMIES[e];
    if (def && def.summonedOnly && !splitIds.has(e)) problems.push(`map ${mid}: summonedOnly enemy "${e}" has no parent enemy splitting into it`);
  });
  (map.phases || []).forEach((ph, i) => {
    (ph.pool || []).forEach((e) => {
      const def = D.ENEMIES[e];
      if (def && def.summonedOnly) problems.push(`map ${mid} phase ${i}: summonedOnly enemy "${e}" must not be directly spawned by a wave pool`);
      if (def && (map.enemies || []).indexOf(e) < 0) problems.push(`map ${mid} phase ${i}: "${e}" is not listed in map.enemies`);
    });
  });
});
// 预留阵营（卡西米尔等）：必须自带前缀、不能和现役敌人 / BOSS 重名，精锐列表必须存在且 tier=elite
(function checkReserved() {
  const reserved = D.RESERVED_FACTIONS || {};
  const activeNames = new Set(Object.values(D.ENEMIES || {}).map((e) => (e.name || '').trim()));
  const activeIds = new Set(Object.keys(D.ENEMIES || {}).concat(Object.keys(D.BOSSES || {})));
  Object.entries(reserved).forEach(([fid, fac]) => {
    const ids = Object.keys(fac.enemies || {});
    if (!ids.length) problems.push(`reserved ${fid}: no enemies`);
    ids.forEach((id) => {
      const e = fac.enemies[id];
      if (activeIds.has(id)) problems.push(`reserved ${fid}: id "${id}" collides with an active enemy/boss`);
      if (!e.tier) problems.push(`reserved ${fid} ${id}: missing tier`);
      if (!e.name) problems.push(`reserved ${fid} ${id}: missing name`);
      else if (activeNames.has(e.name.trim())) problems.push(`reserved ${fid} ${id}: name "${e.name}" already used by an active enemy`);
    });
    (fac.elites || []).forEach((id) => {
      if (!fac.enemies || !fac.enemies[id]) problems.push(`reserved ${fid}: unknown elite "${id}"`);
      else if (fac.enemies[id].tier !== 'elite') problems.push(`reserved ${fid}: elite "${id}" is not tier=elite`);
    });
    if (!fac.boss || !fac.boss.id) problems.push(`reserved ${fid}: missing boss`);
    else if (activeIds.has(fac.boss.id)) problems.push(`reserved ${fid}: boss id "${fac.boss.id}" collides`);
  });
})();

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

// 藏品：名字不得重复、稀有度必须合法、且每一件都要有独立的像素形象（pixelart.js 里的专属 case）
(function checkRelicPixelArt() {
  const pxSrc = fs.readFileSync(path.join(__dirname, '..', 'js', 'pixelart.js'), 'utf8');
  const pxCases = new Set([...pxSrc.matchAll(/case '([a-z0-9_]+)':/g)].map((m) => m[1]));
  const rarities = { N: 1, R: 1, SR: 1, SSR: 1, KEY: 1 };
  const names = {};
  let ssr = 0;
  Object.entries(D.RELICS || {}).forEach(([id, r]) => {
    if (r.id !== id) problems.push(`relic ${id}: id field "${r.id}" mismatch`);
    if (!r.name) problems.push(`relic ${id}: missing name`);
    else if (names[r.name]) problems.push(`relic ${id}: duplicate name "${r.name}" (also ${names[r.name]})`);
    else names[r.name] = id;
    if (!rarities[r.rarity]) problems.push(`relic ${id}: invalid rarity "${r.rarity}"`);
    if (r.rarity === 'SSR') ssr++;
    if (!pxCases.has(id)) problems.push(`relic ${id}: no dedicated pixel-art case in js/pixelart.js (会被通用图标顶替)`);
    if (r.rarity === 'SSR' && !r.mods) problems.push(`relic ${id}: SSR relic without mods`);
  });
  if (!ssr) problems.push('relics: expected at least one SSR relic');
})();

// 阵容羁绊：结构、标签引用与档位可达性校验（1 主控 + 最多支援位）
(function checkBonds() {
  const bonds = D.BONDS || {};
  const members = D.BOND_MEMBERS || {};
  const bondIds = Object.keys(bonds);
  if (bondIds.length < 8) problems.push('bonds: expected at least 8 bonds');
  const allOpIds = [...Object.keys(D.LEADS || {}), ...Object.keys(D.SUPPORTS || {})];
  const memberCount = {};
  bondIds.forEach((id) => { memberCount[id] = 0; });
  // 每名干员（主控 + 支援）都必须有合法标签、不得重复
  allOpIds.forEach((opId) => {
    const tags = members[opId];
    if (!Array.isArray(tags) || !tags.length) {
      problems.push(`bond member ${opId}: missing BOND_MEMBERS tags`);
      return;
    }
    if (new Set(tags).size !== tags.length) problems.push(`bond member ${opId}: duplicate tags`);
    tags.forEach((bid) => {
      if (!has(bonds, bid)) problems.push(`bond member ${opId}: unknown bond "${bid}"`);
      else memberCount[bid]++;
    });
  });
  Object.keys(members).forEach((opId) => {
    if (!has(D.LEADS, opId) && !has(D.SUPPORTS, opId)) problems.push(`BOND_MEMBERS: unknown operator "${opId}"`);
  });
  // 同一时间只能上阵 1 名主控，因此某盟约可达上限 = 支援位成员数 + (主控中有人带该标签 ? 1 : 0)
  const reachMax = {};
  bondIds.forEach((id) => { reachMax[id] = 0; });
  Object.keys(D.SUPPORTS || {}).forEach((sid) => {
    (members[sid] || []).forEach((bid) => { if (bid in reachMax) reachMax[bid]++; });
  });
  Object.keys(D.LEADS || {}).forEach((lid) => {
    const seen = new Set();
    (members[lid] || []).forEach((bid) => { if (bid in reachMax && !seen.has(bid)) { reachMax[bid]++; seen.add(bid); } });
  });
  // 「绝技」按精二/觉醒支援位自动计数，最多等于可拥有支援位上限（基础 3 + 局外扩充 3 + SSR 3 = 9）
  reachMax.elite = 9;
  bondIds.forEach((id) => {
    const b = bonds[id];
    if (b.id !== id) problems.push(`bond ${id}: id field "${b.id}" mismatch`);
    if (!b.name) problems.push(`bond ${id}: missing name`);
    if (b.kind !== 'core' && b.kind !== 'additional') problems.push(`bond ${id}: invalid kind "${b.kind}"`);
    if (!Array.isArray(b.tiers) || !b.tiers.length) { problems.push(`bond ${id}: missing tiers`); return; }
    if (!b.auto && memberCount[id] === 0) problems.push(`bond ${id}: no operator tagged with this bond`);
    let lastNeed = 0;
    b.tiers.forEach((t, i) => {
      if (!(t.need > lastNeed)) problems.push(`bond ${id}: tier ${i} need must strictly increase`);
      lastNeed = t.need;
      if (!t.text) problems.push(`bond ${id}: tier ${i} missing text`);
      if (!t.mods || !Object.keys(t.mods).length) problems.push(`bond ${id}: tier ${i} missing mods`);
    });
    if (b.rule === 'solo') {
      if (b.tiers[0].need !== 1) problems.push(`bond ${id}: solo rule expects need 1`);
    } else if (lastNeed > (reachMax[id] || 0)) {
      problems.push(`bond ${id}: top tier needs ${lastNeed} but squad can reach at most ${reachMax[id] || 0}`);
    }
    if (b.auto && b.auto !== 'elite') problems.push(`bond ${id}: unknown auto rule "${b.auto}"`);
  });
  // 独行干员至少 2 名才有"多带失效"的取舍空间
  if ((members && Object.values(members).filter((tags) => (tags || []).indexOf('solo') !== -1).length) < 2) {
    problems.push('bonds: solo bond needs at least 2 tagged operators');
  }
})();

console.log('counts:', JSON.stringify(counts));
if (problems.length) {
  console.error(`FAIL: ${problems.length} problem(s)`);
  problems.slice(0, 40).forEach((p) => console.error(' -', p));
  process.exit(1);
}
console.log('OK: all data cross-references resolve');
