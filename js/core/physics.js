'use strict';

// ==========================================================
// PHYSICS.JS - BẢN ĐỒ, MẶT SÀN, VA CHẠM VÀ TÍCH PHÂN VERLET
// ==========================================================
const W = 1200;
const H = 680;
let WALL_L = 44;
let WALL_R = W - 44;
let CEIL = 34;
let FLOOR = H - 32;

let platforms = [];
let fans = [];
let windmill = null;
let isLavaMap = false;
let isGravityRoom = false;
let isVoidMap = false;
let isDestructibleMap = false;
let isWindmillMap = false;
let isWideMap = false;
let isBossMap = false;
let wideProps = { trees: [], rocks: [], grasses: [] };

let simSpeed = 0.75;
let softness = 1.0;
let lowGfx = false;
let gfxLevel = 2; // 0: Siêu nhẹ, 1: Nhẹ, 2: Cao, 3: Siêu nét
let showPopups = true;
let showDamage = true;
let chaosMode = false;
let lowGravity = false;
let paused = false;
let soundOn = false;

function buildMap(id) {
  fans = [];
  windmill = null;
  isLavaMap = false;
  isGravityRoom = false;
  isVoidMap = false;
  isDestructibleMap = false;
  isWindmillMap = false;
  isWideMap = false;
  isBossMap = false;
  wideProps = { trees: [], rocks: [], grasses: [] };
  WALL_L = 44;
  WALL_R = W - 44;
  CEIL = 34;
  FLOOR = H - 32;

  const base = () => {
    const wallTop = Math.min(0, CEIL - 60);
    const wallH = (FLOOR + 60) - wallTop;
    const ceilY = CEIL < 34 ? CEIL - 60 : 0;
    const ceilH = CEIL - ceilY;
    return [
      { x: WALL_L, y: FLOOR, w: WALL_R - WALL_L, h: 60, floor: true, lava: isLavaMap },
      { x: isWideMap ? WALL_L - 60 : 0, y: wallTop, w: isWideMap ? 60 : WALL_L, h: wallH, wall: true },
      { x: WALL_R, y: wallTop, w: isWideMap ? 60 : W - WALL_R, h: wallH, wall: true },
      { x: isWideMap ? WALL_L - 60 : 0, y: ceilY, w: isWideMap ? WALL_R - WALL_L + 120 : W, h: ceilH, ceil: true },
    ];
  };

  if (id === 'empty') {
    platforms = base();
  } else if (id === 'gravityRoom') {
    isGravityRoom = true;
    platforms = [
      { x: 0, y: 0, w: WALL_L, h: H, wall: true },
      { x: WALL_R, y: 0, w: W - WALL_R, h: H, wall: true },
      { x: 0, y: 0, w: W, h: CEIL, ceil: true },
      { x: 180, y: 310, w: 120, h: 18, floatPad: true },
      { x: 900, y: 310, w: 120, h: 18, floatPad: true },
    ];
  } else if (id === 'destructible') {
    isVoidMap = true;
    isDestructibleMap = true;
    platforms = [
      { x: 0, y: 0, w: WALL_L, h: H, wall: true },
      { x: WALL_R, y: 0, w: W - WALL_R, h: H, wall: true },
      { x: 0, y: 0, w: W, h: CEIL, ceil: true },
    ];
    // Sàn chính chia thành 14 tấm (chừa 2 tấm biên & 2 tấm trụ giữa bất hoại)
    const tileCount = 14;
    const tw = (WALL_R - WALL_L) / tileCount;
    for (let i = 0; i < tileCount; i++) {
      const indestructible = (i === 0 || i === tileCount - 1 || i === 6 || i === 7);
      platforms.push({
        x: WALL_L + i * tw + 1,
        y: FLOOR - 18,
        w: tw - 2,
        h: 34,
        floor: true,
        destructible: !indestructible,
        indestructible,
        hp: 7000,
        maxHp: 7000,
        destroyed: false,
      });
    }
    // Tầng giữa phá hủy được
    for (let i = 0; i < 6; i++) {
      platforms.push({
        x: 210 + i * 130 + 2,
        y: 445,
        w: 126,
        h: 22,
        destructible: true,
        hp: 7000,
        maxHp: 7000,
        destroyed: false,
      });
    }
    // Bục cao nhỏ
    for (let i = 0; i < 2; i++) {
      platforms.push({
        x: i === 0 ? 185 : 855,
        y: 295,
        w: 160,
        h: 22,
        destructible: true,
        hp: 7000,
        maxHp: 7000,
        destroyed: false,
      });
    }
  } else if (id === 'wide15') {
    isWideMap = true;
    WALL_L = -234;
    WALL_R = 1434;
    platforms = [...base()];
  } else if (id === 'bossArena') {
    isWideMap = true;
    isBossMap = true;
    WALL_L = -660;
    WALL_R = 1860;
    CEIL = -240;
    FLOOR = H - 32;
    platforms = [...base()];
  } else if (id === 'wide') {
    isWideMap = true;
    WALL_L = -1068;
    WALL_R = 2268;
    platforms = [...base()];
    wideProps = { lamps: [], buildings: [] };
    for (let x = WALL_L + 150; x <= WALL_R - 150; x += 280) {
      wideProps.lamps.push({
        x, h: rand(235, 265),
        col: Math.random() < 0.28 ? '#7dd3fc' : '#fde68a',
        flicker: Math.random() < 0.18,
      });
    }
    for (let x = WALL_L; x < WALL_R; x += rand(130, 210)) {
      wideProps.buildings.push({ x, w: rand(95, 165), h: rand(120, 280) });
    }
  } else if (id === 'windmill') {
    isVoidMap = true;
    isWindmillMap = true;
    platforms = [
      { x: 0, y: 0, w: W, h: CEIL, ceil: true },
      { x: 265, y: FLOOR - 16, w: 670, h: 28, floor: true },
      { x: 110, y: 450, w: 130, h: 20 },
      { x: W - 240, y: 450, w: 130, h: 20 },
    ];
    windmill = {
      cx: W / 2,
      cy: 345,
      angle: 0,
      speed: 0.72,
      bladeLen: 265,
      bladeW: 26,
      count: 4,
    };
  } else if (id === 'fan') {
    platforms = [
      ...base(),
      { x: 180, y: 440, w: 180, h: 22 },
      { x: 840, y: 440, w: 180, h: 22 },
    ];
    fans = [
      { x: W / 2 - 90, y: FLOOR - 18, w: 180, h: 18, fx: 0, fy: -1.15 },
      { x: WALL_L, y: 240, w: 22, h: 160, fx: 0.72, fy: -0.15 },
      { x: WALL_R - 22, y: 240, w: 22, h: 160, fx: -0.72, fy: -0.15 },
    ];
  } else if (id === 'lava') {
    isLavaMap = true;
    platforms = [
      ...base(),
      { x: 120, y: 500, w: 250, h: 28 },
      { x: 465, y: 420, w: 270, h: 28 },
      { x: 830, y: 500, w: 250, h: 28 },
      { x: 260, y: 295, w: 190, h: 24 },
      { x: 750, y: 295, w: 190, h: 24 },
    ];
  } else if (id === 'narrow') {
    WALL_L = 220;
    WALL_R = W - 220;
    platforms = [
      ...base(),
      { x: WALL_L + 40, y: 465, w: 185, h: 24 },
      { x: WALL_R - 225, y: 345, w: 185, h: 24 },
    ];
  } else if (id === 'ultraNarrow') {
    WALL_L = 395;
    WALL_R = W - 395;
    platforms = base();
  } else if (id === 'pillars') {
    platforms = [
      ...base(),
      { x: 300, y: 330, w: 34, h: 318, pillar: true },
      { x: W - 334, y: 330, w: 34, h: 318, pillar: true },
      { x: 520, y: 245, w: 160, h: 22 },
      { x: 110, y: 470, w: 130, h: 22 },
      { x: W - 240, y: 470, w: 130, h: 22 },
    ];
  } else {
    platforms = [
      ...base(),
      { x: 190, y: 465, w: 210, h: 24 },
      { x: 800, y: 465, w: 210, h: 24 },
      { x: 485, y: 320, w: 230, h: 24 },
    ];
  }
}

function damageTilesAt(x, y, r, dmg) {
  if (!isDestructibleMap) return;
  for (const p of platforms) {
    if (!p.destructible || p.destroyed) continue;
    const cx = clamp(x, p.x, p.x + p.w);
    const cy = clamp(y, p.y, p.y + p.h);
    if (dist(x, y, cx, cy) <= r) {
      p.hp = Math.max(0, p.hp - dmg);
      if (p.hp <= 0) {
        p.destroyed = true;
        spawnArmorShards(p.x + p.w / 2, p.y + p.h / 2, '#475569', 18);
        spawnRing(p.x + p.w / 2, p.y + p.h / 2, '#fb923c', 95, 6);
        spawnPopup(p.x + p.w / 2, p.y - 12, 'VỠ SÀN!', '#fca5a5', 14);
        playSFX('armorBreak');
        shake = Math.max(shake, 12);
      }
    }
  }
}

function getSurf(x, y) {
  let b = isVoidMap ? H + 260 : (isGravityRoom ? H + 260 : FLOOR);
  for (const p of platforms) {
    if (p.destroyed) continue;
    if (!p.wall && !p.ceil && !p.lava && x >= p.x - 4 && x <= p.x + p.w + 4 && p.y >= y - 6 && p.y < b) {
      b = p.y;
    }
  }
  return b;
}

function hasSolidFloorAt(x) {
  if (!isVoidMap) return true;
  for (const p of platforms) {
    if (p.destroyed || p.wall || p.ceil || p.lava) continue;
    if (x >= p.x - 2 && x <= p.x + p.w + 2) return true;
  }
  return false;
}

function mkN(x, y, r = 5, invM = 1) { return { x, y, ox: x, oy: y, r, invM, onGround: false, wallDir: 0 }; }
function addV(n, vx, vy) { n.ox -= vx; n.oy -= vy; }

function pullY(n, ty, k, d = 0.3) {
  const kk = Math.min(0.46, k), dd = Math.max(d, kk * 0.62);
  let fy = (ty - n.y) * kk - (n.y - n.oy) * dd;
  n.y += clamp(fy, -18, 18);
}

function pullW(n, tx, ty, k, d = 0.24) {
  const kk = Math.min(0.52, k), dd = Math.max(d, kk * 0.56);
  let fx = (tx - n.x) * kk - (n.x - n.ox) * dd;
  let fy = (ty - n.y) * kk - (n.y - n.oy) * dd;
  const fm = Math.hypot(fx, fy);
  if (fm > 26) { fx = (fx / fm) * 26; fy = (fy / fm) * 26; }
  n.x += fx; n.y += fy;
}

function pullRel(n, anc, tx, ty, k, d = 0.22, rc = 0.45) {
  const kk = Math.min(0.44, k), dd = Math.max(d, kk * 0.66);
  let fx = (tx - n.x) * kk - ((n.x - n.ox) - (anc.x - anc.ox)) * dd;
  let fy = (ty - n.y) * kk - ((n.y - n.oy) - (anc.y - anc.oy)) * dd;
  const fm = Math.hypot(fx, fy);
  if (fm > 18) { fx = (fx / fm) * 18; fy = (fy / fm) * 18; }
  n.x += fx; n.y += fy; anc.x -= fx * rc; anc.y -= fy * rc;
}

function solveLink(a, b, len, st = 0.92) {
  const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1e-4;
  const df = ((d - len) / d) * st, tw = a.invM + b.invM;
  if (!tw) return;
  a.x += dx * df * (a.invM / tw); a.y += dy * df * (a.invM / tw);
  b.x -= dx * df * (b.invM / tw); b.y -= dy * df * (b.invM / tw);
}

function kneeFwd(hip, knee, foot, f) {
  const mx = (hip.x + foot.x) * 0.5;
  const s = Math.hypot(knee.x - hip.x, knee.y - hip.y) / 28 || 1;
  const targetX = mx + f * Math.max(0.3, 0.9 * s);
  if ((f === 1 && knee.x < targetX) || (f === -1 && knee.x > targetX)) {
    knee.x += (targetX - knee.x) * 0.12;
  }
}

function resolveBox(n) {
  const pvx = n.x - n.ox, pvy = n.y - n.oy;
  n.onGround = false; n.wallDir = 0;
  let imp = 0, ax = null, lava = false;
  const r = n.r;

  const checkRect = (px, py, pw, ph, isLava = false) => {
    const lx = px - r, rx = px + pw + r, ty = py - r, by = py + ph + r;
    if (n.x > lx && n.x < rx && n.y > ty && n.y < by) {
      const dl = n.x - lx, dr = rx - n.x, dt = n.y - ty, db = by - n.y;
      const m = Math.min(dl, dr, dt, db);
      const vx = n.x - n.ox, vy = n.y - n.oy;
      if (m === dt) {
        n.y = ty; n.onGround = true; n.ox = n.x - vx * 0.76;
        if (isLava) lava = true;
        if (vy > 3.5) { n.oy = n.y + vy * 0.14; imp = Math.max(imp, Math.abs(pvy)); ax = 'floor'; }
        else n.oy = n.y;
      } else if (m === db) {
        n.y = by; n.oy = n.y + vy * 0.2; imp = Math.max(imp, Math.abs(pvy)); ax = 'ceil';
      } else if (m === dl) {
        n.x = lx; n.wallDir = 1; n.ox = n.x + vx * 0.24; n.oy = n.y - vy * 0.85;
        imp = Math.max(imp, Math.abs(pvx)); ax = 'wall';
      } else {
        n.x = rx; n.wallDir = -1; n.ox = n.x + vx * 0.24; n.oy = n.y - vy * 0.85;
        imp = Math.max(imp, Math.abs(pvx)); ax = 'wall';
      }
    }
  };

  for (const p of platforms) {
    if (p.destroyed) continue;
    checkRect(p.x, p.y, p.w, p.h, !!p.lava);
  }
  for (const dw of drawnWalls) {
    if (n.x > dw.x - r && n.x < dw.x + dw.w + r && n.y > dw.y - r && n.y < dw.y + dw.h + r) {
      const dl = n.x - (dw.x - r), dr = (dw.x + dw.w + r) - n.x;
      n.x = dl < dr ? dw.x - r : dw.x + dw.w + r;
    }
  }

  if (!isWindmillMap) {
    n.x = clamp(n.x, WALL_L + r - 1, WALL_R - r + 1);
  }
  if (!isVoidMap && !isGravityRoom) {
    n.y = clamp(n.y, CEIL + r - 1, FLOOR - r + 1);
  } else {
    n.y = Math.max(CEIL + r - 1, n.y);
    if (isGravityRoom) n.y = Math.min(FLOOR - r + 1, n.y);
  }
  return { imp, ax, lava };
}

function findWallAnchorPoint(fx, fy, idx) {
  const spread = (idx - 2.5);
  const nearLeft = Math.abs(fx - WALL_L) < Math.abs(WALL_R - fx);
  const sideX = nearLeft ? WALL_L + 3 : WALL_R - 3;
  const sideDist = Math.min(Math.abs(fx - WALL_L), Math.abs(WALL_R - fx));
  if (idx === 0) return { x: clamp(fx - 95, WALL_L + 24, WALL_R - 24), y: CEIL + 3 };
  if (idx === 1) return { x: clamp(fx + 95, WALL_L + 24, WALL_R - 24), y: CEIL + 3 };
  if (idx === 3) return { x: clamp(fx - 105, WALL_L + 24, WALL_R - 24), y: FLOOR - 2 };
  if (idx === 4) return { x: clamp(fx + 105, WALL_L + 24, WALL_R - 24), y: FLOOR - 2 };
  if (sideDist < 380) return { x: sideX, y: clamp(fy + (idx === 2 ? -65 : 65), CEIL + 45, FLOOR - 45) };
  return { x: clamp(fx + spread * 85, WALL_L + 30, WALL_R - 30), y: idx === 2 ? CEIL + 3 : FLOOR - 2 };
}
