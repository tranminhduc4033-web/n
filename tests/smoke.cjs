'use strict';
const fs = require('fs'), vm = require('vm'), path = require('path');
const root = path.resolve(__dirname, '..');
const noop = () => {};
const gradient = { addColorStop: noop };
const context = new Proxy({}, {
  get(o, k) {
    if (k in o) return o[k];
    if (String(k).startsWith('create')) return () => gradient;
    if (k === 'measureText') return () => ({ width: 20 });
    return noop;
  },
  set(o, k, v) { o[k] = v; return true; }
});
class Element {
  constructor(tag = 'div') {
    this.tagName = tag.toUpperCase(); this.style = {}; this.dataset = {};
    this.children = []; this.clientWidth = 1280; this.clientHeight = 720;
    this.value = ''; this._classes = new Set();
    this.classList = {
      add: (...xs) => xs.forEach(x => this._classes.add(x)),
      remove: (...xs) => xs.forEach(x => this._classes.delete(x)),
      contains: x => this._classes.has(x),
      toggle: (x, force) => { const on = force === undefined ? !this._classes.has(x) : force; on ? this._classes.add(x) : this._classes.delete(x); return on; }
    };
  }
  appendChild(e) { this.children.push(e); e.parentElement = this; return e; }
  append(...es) { es.forEach(e => this.appendChild(e)); }
  remove() {}
  addEventListener() {}
  removeEventListener() {}
  querySelector() { return new Element(); }
  querySelectorAll() { return []; }
  contains() { return false; }
  getContext() { return context; }
  getBoundingClientRect() { return { left: 0, top: 0, width: 1280, height: 720 }; }
  setAttribute() {}
  click() { if (this.onclick) this.onclick({ target: this, stopPropagation: noop }); }
}
const elements = new Map(), body = new Element('body'), head = new Element('head');
function byId(id) {
  if (!elements.has(id)) { const e = new Element(id === 'c' ? 'canvas' : 'div'); e.id = id; e.parentElement = body; elements.set(id, e); }
  return elements.get(id);
}
const document = { body, head, documentElement: new Element('html'), getElementById: byId,
  createElement: tag => new Element(tag), querySelector: sel => sel.includes('canvas') ? byId('c') : new Element(),
  querySelectorAll: () => [], addEventListener: noop };
const storage = new Map();
const sandbox = { document, console, Math, Date, JSON, Map, Set, Array, Object, Number, String,
  localStorage: { getItem: k => storage.get(k) || null, setItem: (k,v) => storage.set(k,v) },
  navigator: { maxTouchPoints: 0 }, screen: {}, devicePixelRatio: 1,
  requestAnimationFrame: noop, setTimeout: noop, clearTimeout: noop, alert: noop,
  MutationObserver: class { observe() {} }, addEventListener: noop };
sandbox.window = sandbox;
const vmctx = vm.createContext(sandbox);
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script\s+src="([^"]+)"/g)].map(m => m[1]);
for (const file of scripts) {
  try { vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), vmctx, { filename: file }); }
  catch (e) { console.error('Load failed:', file); throw e; }
}
function run(code) { return vm.runInContext(code, vmctx, { timeout: 10000 }); }
run('MenuUI.render(); startMatch(); for(let i=1;i<=35;i++) tick(i*16);');
run("if (typeof VFX !== 'object' || typeof VFX.skill !== 'function' || !Registry.modules['core-vfx']) throw Error('VFX module did not register'); VFX.skill('iceAge'); Registry.runDrawFighter(ctx, fighters[0]); Registry.runDrawWorld(ctx);");
run("matchConfig.count = 1; matchConfig.mapId = 'standard'; for (let i=0;i<2;i++) { fighterConfigs[i].style='free'; fighterConfigs[i].weapon='none'; fighterConfigs[i].skills=[]; fighterConfigs[i].personality='balanced'; } ModeManager.enter('manual'); if (!ManualMode.active || matchConfig.count < 2 || fighters.length < 2 || !ManualMode.isControlling(fighters[0]) || fighters[0].pluginData._manual !== 'p1') throw Error('Manual mode launch failed'); ManualMode.twoPlayer = true; ManualMode.assignFighters(); if (fighters[1].pluginData._manual !== 'p2') throw Error('Manual 2P assignment failed'); ManualMode.p1.l = true; for(let i=36;i<=70;i++) tick(i*16); if (fighters[0].facing !== -1) throw Error('Manual movement input failed'); ModeManager.exit();");
run("ModeManager.enter('tower'); TowerMode.floorBudget = 1000000; fighterConfigs[0].weapon = 'none'; if (!TowerMode.launchFloor()) throw Error('Tower launch failed'); for(let i=71;i<=105;i++) tick(i*16); ModeManager.exit();");
const simulations = run(`(() => {
  const reports = [];
  const originalRandom = Math.random;
  let seed = 0x5eed1234;
  Math.random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 0x100000000;
  };
  const matchups = [['jujutsu', 'wrestling'], ['free', 'free']];
  try {
  for (const styles of matchups) {
    matchConfig.count = 2;
    matchConfig.mapId = 'standard';
    matchConfig.dropWeapons = false;
    for (let i = 0; i < 2; i++) {
      fighterConfigs[i].style = styles[i];
      fighterConfigs[i].weapon = 'none';
      fighterConfigs[i].skills = [];
      fighterConfigs[i].armorSet = 'none';
      fighterConfigs[i].armors = Object.fromEntries(PART_KEYS.map(part => [part, 'none']));
      fighterConfigs[i].personality = 'balanced';
    }
    menuOverlay.classList.add('hidden');
    paused = false;
    simSpeed = 1;
    startMatch();

    let maxHeightAboveFloor = 0, dodgeCount = 0, techRollCount = 0;
    let previous = new Map(fighters.map(f => [f.id, { state: f.state, techRollCd: f.techRollCd }]));
    let ts = lastTs;
    for (let frame = 0; frame < 1200; frame++) {
      ts += 1000 / 60;
      tick(ts);
      for (const f of fighters) {
        const old = previous.get(f.id) || { state: '', techRollCd: 0 };
        if (f.state === 'DODGE' && old.state !== 'DODGE') {
          if (f.techRollCd >= 3.9 && old.techRollCd < 3.9) techRollCount++;
          else dodgeCount++;
        }
        maxHeightAboveFloor = Math.max(maxHeightAboveFloor, FLOOR - f.hip.y);
        previous.set(f.id, { state: f.state, techRollCd: f.techRollCd });
      }
    }
    const report = {
      matchup: styles.join(' vs '),
      maxHeightAboveFloor: Math.round(maxHeightAboveFloor),
      dodgeCount,
      techRollCount,
    };
    if (report.maxHeightAboveFloor >= 250) throw Error('Unarmed fighter exceeded the height limit: ' + JSON.stringify(report));
    if (dodgeCount + techRollCount > 12) throw Error('Evasive actions spammed: ' + JSON.stringify(report));
    reports.push(report);
  }
  return reports;
  } finally {
    Math.random = originalRandom;
  }
})()`);
for (const report of simulations) console.log('1200-frame unarmed simulation:', JSON.stringify(report));
console.log('Smoke test passed:', scripts.length, 'scripts');
