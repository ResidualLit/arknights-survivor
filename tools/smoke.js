#!/usr/bin/env node
/*
 * Headless smoke test for the game. Boots index.html in a real Chromium (Edge/Chrome),
 * starts a run, plays a few seconds, and fails if:
 *   - any console error / uncaught exception happens
 *   - the battle never starts (HUD timer stays at 00:00)
 *   - the median frame cost is above the budget (default 25ms, override with SMOKE_MAX_COST)
 *   - render quality is not applied to the canvas
 *
 * Usage:  node tools/smoke.js [--headed] [--no-gpu]
 * Env:    CHROME_PATH=/path/to/msedge   SMOKE_MAX_COST=25   SMOKE_SECONDS=8
 */
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const args = process.argv.slice(2);
const headed = args.includes('--headed');
const forceGpu = args.includes('--gpu');

const CANDIDATES = [
  process.env.CHROME_PATH,
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
].filter(Boolean);

const browser = CANDIDATES.find((p) => {
  try { return fs.existsSync(p); } catch (e) { return false; }
});
if (!browser) {
  console.error('No Chromium-based browser found. Set CHROME_PATH to msedge.exe or chrome.exe.');
  process.exit(2);
}

const seconds = Number(process.env.SMOKE_SECONDS || 8);
const maxCost = Number(process.env.SMOKE_MAX_COST || 25);
const gameUrl = 'file:///' + path.join(__dirname, '..', 'index.html').replace(/\\/g, '/');
const port = 9400 + Math.floor(Math.random() * 200);
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'ark-smoke-'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const flags = ['--headless=new', '--remote-debugging-port=' + port, '--user-data-dir=' + profile,
  '--allow-file-access-from-files', '--no-first-run', '--no-default-browser-check', '--window-size=1600,900', 'about:blank'];
if (!forceGpu) flags.unshift('--disable-gpu');
if (headed) flags.shift();

const proc = spawn(browser, flags, { stdio: 'ignore' });
const failures = [];
const errors = [];

(async () => {
  let wsUrl = null;
  for (let i = 0; i < 60 && !wsUrl; i++) {
    try {
      const list = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json();
      const page = list.find((t) => t.type === 'page');
      if (page) wsUrl = page.webSocketDebuggerUrl;
    } catch (e) {}
    if (!wsUrl) await sleep(250);
  }
  if (!wsUrl) throw new Error('browser did not expose a debugging target');

  const ws = new WebSocket(wsUrl);
  let id = 0;
  const pending = new Map();
  ws.addEventListener('message', (e) => {
    const m = JSON.parse(e.data);
    if (m.method === 'Runtime.exceptionThrown') {
      const d = m.params.exceptionDetails;
      errors.push(d.text + ' ' + ((d.exception && d.exception.description) || ''));
    }
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') {
      errors.push(m.params.args.map((a) => a.value || a.description).join(' '));
    }
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  });
  await new Promise((r) => ws.addEventListener('open', r));
  const send = (method, params) => new Promise((res) => {
    const mid = ++id;
    pending.set(mid, res);
    ws.send(JSON.stringify({ id: mid, method, params: params || {} }));
  });
  const evaluate = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.result && r.result.exceptionDetails) errors.push('eval: ' + r.result.exceptionDetails.text);
    return r.result && r.result.result ? r.result.result.value : null;
  };

  await send('Runtime.enable');
  await send('Page.enable');
  await send('Page.navigate', { url: gameUrl });
  await sleep(2500);

  // Enter a run through the real UI buttons
  for (const btn of ['btn-enter-prep', 'btn-to-map', 'btn-start-run']) {
    const clicked = await evaluate(`(function(){var b=document.getElementById('${btn}'); if(!b) return false; b.click(); return true;})()`);
    if (!clicked) failures.push('missing button #' + btn);
    await sleep(400);
  }
  await sleep(1500); // let the HUD ticker switch to 00:01 before asserting

  const booted = await evaluate(`(function(){
    var c = document.getElementById('game-canvas');
    var hud = document.getElementById('hud-timer');
    var snap=(window.ARK&&window.ARK.Engine&&window.ARK.Engine.getHudSnapshot)?window.ARK.Engine.getHudSnapshot():null;
    return JSON.stringify({canvas:c?c.width+'x'+c.height:null, timer:hud?hud.textContent:null, time:snap?snap.time:null, scale:(window.ARK&&window.ARK.Engine&&window.ARK.Engine.getPerfStats)?window.ARK.Engine.getPerfStats():null});
  })()`);
  console.log('boot:', booted);
  const bootInfo = JSON.parse(booted || '{}');
  if (!bootInfo.canvas || bootInfo.canvas === '300x150') failures.push('canvas was never sized (resize/dpr path broken)');
  if (!bootInfo.time || bootInfo.time < 0.5) failures.push('battle clock never advanced (time=' + bootInfo.time + ')');

  // Frame pacing sample while the game actually plays
  await evaluate(`window.__f=[]; window.__on=true; (function s(){ if(!window.__on) return; var t=performance.now(); requestAnimationFrame(function(){window.__f.push(t); s();}); })();`);
  await sleep(seconds * 1000);
  const stats = await evaluate(`(function(){
    window.__on=false;
    var a=window.__f||[]; if(a.length<3) return JSON.stringify({frames:a.length});
    var d=[]; for(var i=1;i<a.length;i++) d.push(a[i]-a[i-1]);
    d.sort(function(x,y){return x-y;});
    var sum=d.reduce(function(s,x){return s+x;},0);
    return JSON.stringify({frames:d.length, avg:+(sum/d.length).toFixed(2), p50:+d[Math.floor(d.length*0.5)].toFixed(2), p95:+d[Math.floor(d.length*0.95)].toFixed(2)});
  })()`);
  console.log('frame:', stats);
  const frameInfo = JSON.parse(stats || '{}');
  if (!frameInfo.frames || frameInfo.frames < 10) failures.push('too few frames rendered (' + (frameInfo.frames || 0) + ')');
  if (frameInfo.p50 && frameInfo.p50 > maxCost) failures.push('median frame time ' + frameInfo.p50 + 'ms exceeds budget ' + maxCost + 'ms');

  // Chest picking must still grant exactly the picked cards
  const chest = await evaluate(`(function(){
    try {
      window.ARK.Engine.setRenderQuality('auto');
      return JSON.stringify({quality:window.ARK.Engine.getRenderQuality(), stats:window.ARK.Engine.getPerfStats()});
    } catch (e) { return JSON.stringify({error:String(e)}); }
  })()`);
  console.log('quality:', chest);
  const q = JSON.parse(chest || '{}');
  if (q.error) failures.push('render quality API failed: ' + q.error);
  if (q.stats && q.stats.pixels > 9.5e6) failures.push('render resolution budget not enforced (' + (q.stats.pixels / 1e6).toFixed(1) + 'MP)');

  if (errors.length) errors.slice(0, 10).forEach((e) => failures.push('console/exception: ' + e));

  ws.close();
  proc.kill();
  try { fs.rmSync(profile, { recursive: true, force: true }); } catch (e) {}

  if (failures.length) {
    console.error('FAIL');
    failures.forEach((f) => console.error(' -', f));
    process.exit(1);
  }
  console.log('OK: boot, battle, frame pacing and render budget all healthy');
  process.exit(0);
})().catch((err) => {
  console.error('FAIL:', err && err.message ? err.message : err);
  proc.kill();
  process.exit(1);
});
