#!/usr/bin/env node
// Stamps a fresh cache-busting version onto every local css/js reference in index.html.
// GitHub Pages caches js/css aggressively, so without this a redeploy can keep serving
// stale code to returning players. Run it right before committing a release.
const fs = require('fs');
const path = require('path');

const file = path.join(__dirname, '..', 'index.html');
const version = Date.now().toString(36);

const html = fs.readFileSync(file, 'utf8');
const next = html.replace(/\?v=[A-Za-z0-9_.]+/g, '?v=' + version);

if (next === html) {
  console.log('no ?v= markers found in index.html - nothing to do');
  process.exit(0);
}

fs.writeFileSync(file, next);
const count = (next.match(/\?v=/g) || []).length;
console.log(`asset version -> ${version} (${count} references updated)`);
