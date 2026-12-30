'use strict';

// ==========================================================
// RENDER.JS - ĐỒ HỌA, VẼ NHÂN VẬT, RỒNG, HIỆU ỨNG VÀ GIAO DIỆN (v13)
// ==========================================================

const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');

function makeCacheCanvas(w, h) {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  const c = document.createElement('canvas'); c.width = w; c.height = h; return c;
}

const _glowSprites = Object.create(null);
function drawGlowBlob(ctx, x, y, r, color, alpha = 0.45) {
  if (lowGfx) return;
  let sp = _glowSprites[color];
  if (!sp) {
    sp = makeCacheCanvas(64, 64);
    const sctx = sp.getContext('2d');
    const g = sctx.createRadialGradient(32, 32, 2, 32, 32, 32);
    g.addColorStop(0, color);
    g.addColorStop(0.4, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    sctx.fillStyle = g;
    sctx.fillRect(0, 0, 64, 64);
    _glowSprites[color] = sp;
  }
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.drawImage(sp, x - r, y - r, r * 2, r * 2);
  ctx.restore();
}

let _arenaBgCache = null, _arenaBgGradient = null, _wideBgGradient = null;
let _arenaPlatCache = null;
function invalidateArenaCache() { _wideBgGradient = null; _arenaBgCache = null; _arenaPlatCache = null; }

function drawSpringCoil(ctx, x1, y1, x2, y2, w, coils, s) {
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy);
  if (len < 4) return;
  ctx.save(); ctx.translate(x1, y1); ctx.rotate(Math.atan2(dy, dx));
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const step = (len - 4) / coils;
  ctx.strokeStyle = '#14532d'; ctx.lineWidth = 3.6 * s; ctx.beginPath();
  for (let i = 0; i < coils; i++) { const sx = 2 + i * step; ctx.moveTo(sx + step * 0.5, -w * s); ctx.lineTo(sx + step, w * s); }
  ctx.stroke();
  ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 2.6 * s; ctx.beginPath();
  for (let i = 0; i < coils; i++) { const sx = 2 + i * step; ctx.moveTo(sx, w * s); ctx.lineTo(sx + step * 0.5, -w * s); }
  ctx.stroke();
  ctx.strokeStyle = '#fde047'; ctx.lineWidth = 1.2 * s; ctx.beginPath();
  for (let i = 0; i < coils; i++) { const sx = 2 + i * step; ctx.moveTo(sx + step * 0.1, w * 0.4 * s); ctx.lineTo(sx + step * 0.45, -w * 0.7 * s); }
  ctx.stroke();
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, -w * 1.1 * s, 3 * s, w * 2.2 * s);
  ctx.fillRect(len - 3 * s, -w * 1.1 * s, 3 * s, w * 2.2 * s);
  ctx.restore();
}

function drawShurikenShape(ctx, r, glow = false) {
  if (glow) setGlow(ctx, '#fde047', 16);
  ctx.fillStyle = glow ? '#fef08a' : '#cbd5e1'; ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, rr = i % 2 === 0 ? r : r * 0.34;
    if (!i) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = glow ? '#f59e0b' : '#64748b';
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.95); ctx.lineTo(Math.cos(a + 0.38) * r * 0.35, Math.sin(a + 0.38) * r * 0.35); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(0, 0, r * 0.18, 0, 6.283); ctx.fill();
}

function drawFallingWeaponShape(ctx, kind, s = 1) {
  ctx.save(); setGlow(ctx, '#fde047', 12);
  if (kind === 'scythe') {
    ctx.strokeStyle = '#78350f'; ctx.lineWidth = 3.5 * s; ctx.beginPath(); ctx.moveTo(-22 * s, 0); ctx.lineTo(20 * s, 0); ctx.stroke();
    ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.moveTo(18 * s, 0); ctx.quadraticCurveTo(26 * s, 16 * s, 0, 22 * s); ctx.quadraticCurveTo(10 * s, 10 * s, 12 * s, 0); ctx.closePath(); ctx.fill();
  } else if (kind === 'spear') {
    ctx.strokeStyle = '#a16207'; ctx.lineWidth = 3 * s; ctx.beginPath(); ctx.moveTo(-24 * s, 0); ctx.lineTo(14 * s, 0); ctx.stroke();
    ctx.fillStyle = '#fef9c3'; ctx.beginPath(); ctx.moveTo(26 * s, 0); ctx.lineTo(12 * s, -6 * s); ctx.lineTo(12 * s, 6 * s); ctx.closePath(); ctx.fill();
  } else if (kind === 'shuriken') {
    drawShurikenShape(ctx, 16 * s, true);
  } else if (kind === 'hammer') {
    ctx.strokeStyle = '#78350f'; ctx.lineWidth = 4 * s; ctx.beginPath(); ctx.moveTo(-18 * s, 0); ctx.lineTo(12 * s, 0); ctx.stroke();
    ctx.fillStyle = '#fbbf24'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5;
    ctx.fillRect(8 * s, -11 * s, 12 * s, 22 * s); ctx.strokeRect(8 * s, -11 * s, 12 * s, 22 * s);
  } else {
    ctx.fillStyle = '#fef08a'; ctx.fillRect(-20 * s, -2.5 * s, 34 * s, 5 * s);
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(14 * s, -4 * s); ctx.lineTo(26 * s, 0); ctx.lineTo(14 * s, 4 * s); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f59e0b'; ctx.fillRect(-8 * s, -8 * s, 3.5 * s, 16 * s);
  }
  ctx.restore();
}

function drawRoyalCrown(ctx, x, y, s) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = '#991b1b'; ctx.beginPath(); ctx.ellipse(0, -3 * s, 9.5 * s, 6 * s, 0, Math.PI, 0); ctx.fill();
  const cg = ctx.createLinearGradient(0, -18 * s, 0, 3 * s);
  cg.addColorStop(0, '#fef08a'); cg.addColorStop(0.5, '#f59e0b'); cg.addColorStop(1, '#b45309');
  ctx.fillStyle = cg; ctx.strokeStyle = '#78350f'; ctx.lineWidth = 1.4 * s;
  ctx.beginPath(); ctx.moveTo(-11 * s, 2 * s); ctx.lineTo(-13.5 * s, -13 * s); ctx.lineTo(-5.5 * s, -5 * s); ctx.lineTo(0, -18.5 * s); ctx.lineTo(5.5 * s, -5 * s); ctx.lineTo(13.5 * s, -13 * s); ctx.lineTo(11 * s, 2 * s); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fef9c3'; [[-13.5, -13.5], [0, -19], [13.5, -13.5]].forEach(([px, py]) => { ctx.beginPath(); ctx.arc(px * s, py * s, 2 * s, 0, 6.283); ctx.fill(); });
  ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(0, -2.5 * s, 2.6 * s, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(-6.5 * s, -1.5 * s, 1.7 * s, 0, 6.283); ctx.arc(6.5 * s, -1.5 * s, 1.7 * s, 0, 6.283); ctx.fill();
  ctx.restore();
}

function drawRoyalThrone(ctx, x, sy) {
  ctx.save();
  const sp = ctx.createLinearGradient(x, CEIL, x, sy);
  sp.addColorStop(0, 'rgba(254,240,138,.28)'); sp.addColorStop(1, 'rgba(254,240,138,.02)');
  ctx.fillStyle = sp; ctx.beginPath(); ctx.moveTo(x - 40, CEIL); ctx.lineTo(x + 40, CEIL); ctx.lineTo(x + 145, sy); ctx.lineTo(x - 145, sy); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#991b1b'; ctx.fillRect(x - 130, sy - 6, 260, 8);
  ctx.fillStyle = '#fbbf24'; ctx.fillRect(x - 130, sy - 6, 260, 2);
  ctx.fillStyle = '#7f1d1d'; ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.roundRect(x - 40, sy - 102, 80, 102, [18, 18, 0, 0]); ctx.fill(); ctx.stroke();
  const vg = ctx.createRadialGradient(x, sy - 68, 6, x, sy - 68, 46);
  vg.addColorStop(0, '#ef4444'); vg.addColorStop(1, '#7f1d1d');
  ctx.fillStyle = vg; ctx.beginPath(); ctx.roundRect(x - 31, sy - 92, 62, 62, [14, 14, 4, 4]); ctx.fill();
  for (let dy = -80; dy <= -44; dy += 18) for (let dx = -18; dx <= 18; dx += 18) { ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(x + dx, sy + dy, 2.2, 0, 6.283); ctx.fill(); }
  drawRoyalCrown(ctx, x, sy - 102, 1.15);
  ctx.fillStyle = '#dc2626'; ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 3;
  ctx.fillRect(x - 44, sy - 34, 88, 20); ctx.strokeRect(x - 44, sy - 34, 88, 20);
  ctx.fillStyle = '#b45309'; ctx.fillRect(x - 48, sy - 48, 14, 34); ctx.strokeRect(x - 48, sy - 48, 14, 34);
  ctx.fillRect(x + 34, sy - 48, 14, 34); ctx.strokeRect(x + 34, sy - 48, 14, 34);
  ctx.fillStyle = '#450a0a'; ctx.fillRect(x - 54, sy - 14, 108, 14);
  ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 2; ctx.strokeRect(x - 54, sy - 14, 108, 14);
  ctx.restore();
}

function drawWings(ctx, cx, cy, s, evil = false) {
  const flap = Math.sin(simTime * (evil ? 7 : 5)) * 10 * s;
  for (const dir of [-1, 1]) {
    ctx.save(); ctx.translate(cx + dir * 8 * s, cy - 8 * s);
    if (evil) {
      ctx.fillStyle = '#09090b'; ctx.strokeStyle = '#9333ea'; ctx.lineWidth = 2.5 * s;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(dir * 48 * s, -44 * s + flap, dir * 98 * s, -14 * s + flap);
      ctx.quadraticCurveTo(dir * 66 * s, 8 * s, dir * 72 * s, 28 * s); ctx.quadraticCurveTo(dir * 36 * s, 6 * s, dir * 28 * s, 24 * s);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    } else {
      for (let k = 0; k < 4; k++) {
        ctx.save(); ctx.rotate(dir * (-0.35 - k * 0.26));
        const wg = ctx.createLinearGradient(0, 0, dir * (76 - k * 10) * s, 0);
        wg.addColorStop(0, 'rgba(255,255,255,.95)'); wg.addColorStop(0.6, 'rgba(254,240,138,.78)'); wg.addColorStop(1, 'rgba(251,191,36,0)');
        ctx.fillStyle = wg; ctx.beginPath();
        ctx.ellipse(dir * (36 - k * 5) * s, (-4 + k * 6) * s + flap * 0.3, (42 - k * 6) * s, (13 - k * 1.5) * s, dir * -0.15, 0, 6.283); ctx.fill();
         ctx.restore();
      }
    }
    ctx.restore();
  }
}

Fighter.prototype.drawEvilTentacles = function(ctx) {
  const s = this.scale;
  const baseX = this.chest.x;
  const baseY = this.chest.y + 6 * s;
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';

  const grabTargets = [];
  for (const g of this.evilGrabs) {
    if (g.isDragon) { grabTargets.push({ x: g.target.x, y: g.target.y }); grabTargets.push({ x: g.target.headX, y: g.target.headY }); }
    else grabTargets.push({ x: g.target.hip.x, y: g.target.hip.y });
  }
  const grabbedCount = Math.min(4, grabTargets.length);
  const wantBlockCount = this.evilBlockTimer > 0 ? Math.min(2, 6 - grabbedCount) : 0;

  for (let k = 0; k < 6; k++) {
    let tx, ty, mode = 'anchor';
    if (focusCam && focusCam.type === 'evilAbyss' && focusCam.fighter === this) {
      tx = clamp(this.chest.x + (k - 2.5) * 42 * s, WALL_L + 16, WALL_R - 16);
      ty = CEIL + 12 + Math.sin(simTime * 12 + k) * 10;
      mode = 'grab';
    } else if (k < grabbedCount) {
      tx = grabTargets[k].x; ty = grabTargets[k].y; mode = 'grab';
    } else if (k < grabbedCount + wantBlockCount) {
      const oi = k - grabbedCount, sa = (oi === 0 ? -1 : 1) * 22 * s;
      const dx = this.evilBlockPos.x - baseX, dy = this.evilBlockPos.y - baseY, l = Math.hypot(dx, dy) || 1;
      tx = this.evilBlockPos.x + (-dy / l) * sa; ty = this.evilBlockPos.y + (dx / l) * sa; mode = 'block';
    } else {
      tx = this.evilAnchors[k].x; ty = this.evilAnchors[k].y;
    }

    const midX = (baseX + tx) * 0.5 + Math.sin(simTime * (mode === 'anchor' ? 3.5 : 8) + k * 1.4) * (mode === 'anchor' ? 28 : 22);
    const midY = (baseY + ty) * 0.5 + Math.cos(simTime * (mode === 'anchor' ? 3.0 : 7) + k * 1.2) * (mode === 'anchor' ? 22 : 18) - 18;
    const ts = Math.min(1.25, s);
    setGlow(ctx, '#9333ea', mode === 'block' ? 18 : 12);
    ctx.strokeStyle = '#09090b'; ctx.lineWidth = (mode === 'block' ? 15 : 13) * ts;
    ctx.beginPath(); ctx.moveTo(baseX, baseY); ctx.quadraticCurveTo(midX, midY, tx, ty); ctx.stroke();
    ctx.strokeStyle = mode === 'block' ? '#e879f9' : (mode === 'grab' ? '#c084fc' : '#7e22ce');
    ctx.lineWidth = (mode === 'block' ? 5 : 4) * ts; ctx.stroke();
    ctx.shadowBlur = 0; ctx.fillStyle = mode === 'block' ? '#fef08a' : '#d8b4fe';
    for (let t = 0.25; t <= 0.82; t += 0.19) {
      const it = 1 - t;
      ctx.beginPath(); ctx.arc(it * it * baseX + 2 * it * t * midX + t * t * tx, it * it * baseY + 2 * it * t * midY + t * t * ty, 3.2 * s, 0, 6.283); ctx.fill();
    }
    if (mode === 'block') {
      ctx.fillStyle = 'rgba(232,121,249,.72)'; ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(tx, ty, 14 * s, 0, 6.283); ctx.fill(); ctx.stroke();
    } else if (mode === 'grab') {
      ctx.fillStyle = '#e879f9'; ctx.beginPath(); ctx.arc(tx, ty, 9 * s, 0, 6.283); ctx.fill();
      ctx.strokeStyle = '#09090b'; ctx.lineWidth = 3 * s; ctx.beginPath(); ctx.arc(tx, ty, 14 * s, 0, 6.283); ctx.stroke();
    } else {
      ctx.fillStyle = '#581c87'; ctx.strokeStyle = '#c084fc'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(tx, ty, 8.5 * s, 0, 6.283); ctx.fill(); ctx.stroke();
    }
  }
  ctx.restore();
};

Fighter.prototype.draw = function(ctx) {
  if (this.corpseEaten || this.voidDead) return;
  const s = this.scale, fat = this.obeseActive ? 1.9 : 1, P = this.parts, eaten = this.eatenParts || {};

  if (this.pixelTimer > 0) {
    const px = this.hip.x, py = this.hip.y - 10 * s, u = 6.2 * s;
    const pal = { '1': '#090d16', '2': this.color, '3': '#ffffff', '4': this.accent, '5': '#0f172a' };
    ctx.save(); ctx.translate(px, py); if (this.facing === -1) ctx.scale(-1, 1);
    for (let r = 0; r < 16; r++) for (let c = 0; c < 16; c++) {
      const ch = PIX16[r][c]; if (ch === '0') continue;
      ctx.fillStyle = pal[ch]; ctx.fillRect((c - 8) * u, (r - 8) * u, u + 0.3, u + 0.3);
    }
    ctx.restore(); return;
  }

  ctx.save();
  if (this.corpseDrained) ctx.globalAlpha = 0.38;
  else if (this.hasCloak() && !this.dead) ctx.globalAlpha = 0.14;
  else if (this.assassinStealth && !this.dead) ctx.globalAlpha = 0.10;

  if (this.portalGodActive) {
    ctx.save();
    const pg = ctx.createRadialGradient(this.chest.x, this.chest.y + 8 * s, 8, this.chest.x, this.chest.y + 8 * s, 96 * s);
    pg.addColorStop(0, 'rgba(56,189,248,.62)'); pg.addColorStop(0.55, 'rgba(139,92,246,.32)'); pg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(this.chest.x, this.chest.y + 8 * s, 96 * s, 0, 6.283); ctx.fill();
    ctx.translate(this.chest.x, this.chest.y + 8 * s); ctx.rotate(this.portalShieldAngle);
    ctx.strokeStyle = '#7dd3fc'; setGlow(ctx, '#38bdf8', 18); ctx.lineWidth = 3.5 * s;
    ctx.setLineDash([14 * s, 10 * s]);
    ctx.beginPath(); ctx.arc(0, 0, 56 * s, 0, 6.283); ctx.stroke();
    ctx.strokeStyle = '#c084fc'; ctx.rotate(-this.portalShieldAngle * 1.8);
    ctx.beginPath(); ctx.arc(0, 0, 42 * s, 0, 6.283); ctx.stroke();
    ctx.setLineDash([]); ctx.restore();
  }

  if (this.bloodGodActive) {
    ctx.save();
    const rg = ctx.createRadialGradient(this.hip.x, this.hip.y - 16 * s, 8, this.hip.x, this.hip.y - 16 * s, 118 * s);
    rg.addColorStop(0, 'rgba(220,38,38,.52)'); rg.addColorStop(0.5, 'rgba(127,29,29,.34)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(this.hip.x, this.hip.y - 16 * s, 118 * s, 0, 6.283); ctx.fill();
    if (this.blackBlood > 0) {
      setGlow(ctx, '#ef4444', 18);
      ctx.strokeStyle = '#991b1b'; ctx.lineWidth = 5 * s; ctx.beginPath(); ctx.arc(this.chest.x, this.chest.y + 8 * s, 54 * s, 0, 6.283); ctx.stroke();
      ctx.strokeStyle = '#09090b'; ctx.lineWidth = 2.8 * s; ctx.beginPath(); ctx.arc(this.chest.x, this.chest.y + 8 * s, 49 * s, simTime * 4, simTime * 4 + 4.4); ctx.stroke();
    }
    if (this.bloodNeedleChargeTimer > 0) {
      setGlow(ctx, '#ef4444', 24);
      const r = 24 + (0.85 - this.bloodNeedleChargeTimer) * 42;
      ctx.strokeStyle = this.bloodNeedleMode === 1 ? '#fef2f2' : '#f87171'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(this.chest.x, this.chest.y, r, simTime * 9, simTime * 9 + 4.5); ctx.stroke();
    }
    if (this.bloodGodSiphonTimer > 0) {
      setGlow(ctx, '#ef4444', 14);
      ctx.strokeStyle = 'rgba(220,38,38,.82)'; ctx.lineWidth = 4.5;
      ctx.beginPath(); ctx.arc(this.chest.x, this.chest.y, 36 + Math.sin(simTime * 12) * 5, 0, 6.283); ctx.stroke();
    }
    ctx.restore();
  }

  // v13: Cánh cho cả Thần Nhập Xác & Chân Thần
  if (this.godActive || this.trueGodActive) {
    drawWings(ctx, this.chest.x, this.chest.y + 8 * s, s * (this.trueGodActive ? 1.25 : 1), false);
    ctx.save(); ctx.strokeStyle = '#fff'; setGlow(ctx, '#fde047', this.trueGodActive ? 24 : 16); ctx.lineWidth = 3.5 * s;
    ctx.beginPath(); ctx.ellipse(this.head.x, this.head.y - 22 * s, 20 * s, 5.5 * s, 0, 0, 6.283); ctx.stroke();
    ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2 * s;
    ctx.beginPath(); ctx.ellipse(this.head.x, this.head.y - 26 * s, 13 * s, 3.5 * s, 0, 0, 6.283); ctx.stroke();
    if (this.trueGodActive && this.trueGodInvulnPhase) {
      ctx.strokeStyle = 'rgba(254,240,138,.72)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(this.chest.x, this.chest.y + 8 * s, 58 * s, 0, 6.283); ctx.stroke();
    }
    ctx.restore();
  }
  if (this.demonKingActive) {
    drawWings(ctx, this.chest.x, this.chest.y + 8 * s, s, true);
    ctx.save(); const dg = ctx.createRadialGradient(this.hip.x, this.hip.y - 16 * s, 8, this.hip.x, this.hip.y - 16 * s, 108 * s);
    dg.addColorStop(0, 'rgba(88,28,135,.58)'); dg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = dg; ctx.beginPath(); ctx.arc(this.hip.x, this.hip.y - 16 * s, 108 * s, 0, 6.283); ctx.fill(); ctx.restore();
  }

  if (this.evilActive && !this.dead) {
    if (this.evilThreatTimer > 0 && !this.dead) {
      ctx.save(); ctx.strokeStyle = 'rgba(192,132,252,.55)'; setGlow(ctx, '#9333ea', 16);
      ctx.lineWidth = 3; ctx.setLineDash([12, 8]);
      ctx.beginPath(); ctx.arc(this.chest.x, this.chest.y + 8 * s, 68 * s, simTime * 2, simTime * 2 + 6.283); ctx.stroke();
      ctx.setLineDash([]); ctx.restore();
    }
    this.drawEvilTentacles(ctx);
  }
  if (focusCam && focusCam.type === 'kingIntro' && focusCam.fighter === this) drawRoyalThrone(ctx, this.hip.x, getSurf(this.hip.x, this.hip.y));
  if (focusCam && focusCam.type === 'chair' && focusCam.fighter === this) {
    const sy = getSurf(this.hip.x, this.hip.y);
    ctx.save(); ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(this.hip.x - 18, sy); ctx.lineTo(this.hip.x - 14, sy - 26); ctx.lineTo(this.hip.x + 14, sy - 26); ctx.lineTo(this.hip.x + 18, sy);
    ctx.moveTo(this.hip.x - this.facing * 14, sy - 26); ctx.lineTo(this.hip.x - this.facing * 18, sy - 60); ctx.stroke();
    ctx.fillStyle = '#38bdf8'; ctx.fillRect(this.rHand.x - 4, this.rHand.y - 6, 8, 12); ctx.restore();
  }

  if (this.isekaiActive) {
    ctx.save(); ctx.fillStyle = '#dc2626'; ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2 * s;
    ctx.beginPath(); ctx.moveTo(this.chest.x, this.chest.y - 4 * s);
    ctx.lineTo(this.chest.x - this.facing * (38 + Math.sin(simTime * 10) * 5) * s, this.chest.y + 48 * s);
    ctx.lineTo(this.chest.x - this.facing * 10 * s, this.chest.y + 52 * s); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  }
  if (this.unyieldingActive) {
    ctx.save(); ctx.strokeStyle = 'rgba(239,68,68,.9)'; ctx.lineWidth = 4.5; setGlow(ctx, '#ef4444', 16);
    ctx.beginPath(); ctx.arc(this.chest.x, this.chest.y + 10 * s, 46 * s, 0, 6.283); ctx.stroke(); ctx.restore();
  }

  if (this.skills.has('manSpider') && !this.werewolfActive && !this.dead && !eaten.torso) {
    ctx.save(); ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      for (let k = 0; k < 2; k++) {
        const wv = Math.sin(simTime * 9 + k * 2 + side) * 6 * s;
        const kx = this.chest.x + side * (22 + k * 8) * s, ky = this.chest.y - (20 - k * 14) * s + wv;
        const tx = this.chest.x + side * (38 + k * 10) * s, ty = this.chest.y + (8 + k * 14) * s - wv * 0.6;
        ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 5 * s;
        ctx.beginPath(); ctx.moveTo(this.chest.x, this.chest.y + 4 * s); ctx.lineTo(kx, ky); ctx.lineTo(tx, ty); ctx.stroke();
        ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 2 * s; ctx.stroke();
      }
    }
    ctx.restore();
  }

  if (this.chargeTimer > 0) {
    const p = 1 - this.chargeTimer / this.chargeMax;
    ctx.save(); setGlow(ctx, '#fde047', 18);
    const g = ctx.createRadialGradient(this.rHand.x, this.rHand.y, 4, this.rHand.x, this.rHand.y, 18 + p * 38);
    g.addColorStop(0, '#fff'); g.addColorStop(0.5, 'rgba(254,240,138,.75)'); g.addColorStop(1, 'rgba(251,191,36,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(this.rHand.x, this.rHand.y, 18 + p * 38, 0, 6.283); ctx.fill();
    ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(this.rHand.x, this.rHand.y, 14 + p * 30, simTime * 8, simTime * 8 + 4.8); ctx.stroke(); ctx.restore();
  }

  if (this.shadowTimer > 0 && !this.dead) {
    const f = this.facing, sx = this.chest.x - f * 48 * s, sy = this.chest.y - 34 * s;
    const slash = this.shadowSlashTimer > 0;
    ctx.save();
    setGlow(ctx, '#a855f7', 18);
    ctx.fillStyle = '#070312'; ctx.strokeStyle = '#9333ea'; ctx.lineWidth = 2.4 * s;
    ctx.beginPath();
    ctx.moveTo(sx - 30 * s, sy + 42 * s);
    ctx.lineTo(sx - 38 * s, sy + 4 * s);
    ctx.lineTo(sx - 26 * s, sy - 26 * s);
    ctx.lineTo(sx - 34 * s, sy - 64 * s);
    ctx.lineTo(sx - 10 * s, sy - 38 * s);
    ctx.lineTo(sx, sy - 54 * s);
    ctx.lineTo(sx + 10 * s, sy - 38 * s);
    ctx.lineTo(sx + 34 * s, sy - 64 * s);
    ctx.lineTo(sx + 26 * s, sy - 26 * s);
    ctx.lineTo(sx + 38 * s, sy + 4 * s);
    ctx.lineTo(sx + 30 * s, sy + 42 * s);
    ctx.quadraticCurveTo(sx, sy + 28 * s, sx - 30 * s, sy + 42 * s);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath();
    ctx.ellipse(sx + f * 4 * s, sy - 16 * s, 6 * s, 2.8 * s, f * -0.3, 0, 6.283);
    ctx.ellipse(sx + f * 17 * s, sy - 16 * s, 6 * s, 2.8 * s, f * 0.3, 0, 6.283);
    ctx.arc(sx + f * 10 * s, sy - 25 * s, 3.2 * s, 0, 6.283);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    for (let tx = -10; tx <= 14; tx += 6) {
      ctx.beginPath(); ctx.moveTo(sx + (tx - 2) * s, sy - 4 * s); ctx.lineTo(sx + tx * s, sy + 3 * s); ctx.lineTo(sx + (tx + 2) * s, sy - 4 * s); ctx.fill();
    }
    const reach = slash ? 96 * s : (this.shadowPinTarget ? 110 * s : 48 * s);
    ctx.strokeStyle = '#c084fc'; ctx.lineWidth = 3 * s; ctx.lineCap = 'round';
    for (let c = -1.5; c <= 1.5; c += 1) {
      ctx.beginPath();
      ctx.moveTo(sx + f * 16 * s, sy + c * 8 * s);
      ctx.quadraticCurveTo(sx + f * (reach * 0.55), sy + c * 13 * s - 8 * s, sx + f * reach, sy + c * 5 * s + (slash ? 12 * s : 0));
      ctx.stroke();
    }
    ctx.restore();
  }

  if ((this.animeActive || this.demonActive || this.werewolfActive || this.auraFarmTimer > 0) && !this.dead) {
    ctx.save();
    const c = this.werewolfActive ? 'rgba(220,38,38,.32)' : (this.demonActive ? 'rgba(239,68,68,.34)' : (this.animeActive ? 'rgba(254,240,138,.36)' : 'rgba(168,85,247,.38)'));
    const r = (56 + Math.sin(simTime * 18) * 7) * s;
    const g = ctx.createRadialGradient(this.hip.x, this.hip.y - 16 * s, 8, this.hip.x, this.hip.y - 16 * s, r);
    g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(this.hip.x, this.hip.y - 16 * s, r, 0, 6.283); ctx.fill(); ctx.restore();
  }
  if (this.auraFearTimer > 0 && !this.dead) {
    ctx.save(); ctx.strokeStyle = 'rgba(168,85,247,.75)'; ctx.lineWidth = 2.2;
    for (let k = -1; k <= 1; k++) {
      ctx.beginPath(); ctx.moveTo(this.head.x + k * 9 * s, this.head.y - this.head.r - 12 * s);
      ctx.lineTo(this.head.x + k * 9 * s, this.head.y - this.head.r - 2 * s); ctx.stroke();
    }
    ctx.restore();
  }

  const scarfCoveringArmor = ['knightArmor', 'spartanArmor', 'ironman', 'heavy', 'riceCooker'].some(id =>
    Object.values(this.armor).some(ar => ar.id === id && ar.dur > 0 && ar.assembled));
  if (!eaten.head && this.state !== 'DODGE' && !scarfCoveringArmor) {
    ctx.save();
    ctx.strokeStyle = this.portalGodActive ? '#e0f2fe'
      : (this.bloodGodActive ? '#991b1b'
        : (this.godActive || this.trueGodActive ? '#fef08a'
          : (this.demonKingActive || this.evilActive ? '#a855f7'
            : (this.werewolfActive ? '#b91c1c'
              : (this.demonActive ? '#ef4444' : (this.animeActive ? '#fde047' : this.accent))))));
    ctx.lineWidth = Math.max(1, 3.2 * s); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(this.scarf[0].x, this.scarf[0].y);
    for (let i = 1; i < this.scarf.length; i++) ctx.lineTo(this.scarf[i].x, this.scarf[i].y);
    ctx.stroke(); ctx.restore();
  }

  const formCol = this.trueGodActive ? '#fef9c3'
    : (this.portalGodActive ? '#e0f2fe'
      : (this.bloodGodActive ? '#450a0a'
        : (this.werewolfActive ? '#57534e'
          : (this.evilActive ? '#1e1b4b'
            : (this.demonKingActive ? '#3b0764'
              : (this.skills.has('plantMan') ? '#16a34a' : this.color))))));

  const baseCol = this.dead ? formCol
    : (this.defyDashTimer > 0 ? '#fef9c3'
      : (this.freezeTimer > 0 ? '#67e8f9'
        : (this.hurtFlash > 0.25 ? '#ffffff' : formCol)));

  const pCol = k => P[k].broken ? '#334155' : baseCol;

  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';

  const glowCol = this.portalGodActive ? '#38bdf8'
    : (this.bloodGodActive ? '#ef4444'
      : (this.godActive || this.trueGodActive ? '#fde047'
        : (this.werewolfActive ? '#ef4444'
          : (this.evilActive || this.demonKingActive ? '#9333ea'
            : (this.demonActive ? '#ef4444'
              : (this.animeActive ? '#fbbf24'
                : (this.skills.has('plantMan') ? '#16a34a' : this.color)))))));
              
  const drawFurOnBone = (a, b) => {
    if (!this.werewolfActive) return;
    const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
    ctx.strokeStyle = '#78716c'; ctx.lineWidth = 2.2 * s;
    for (let t = 0.2; t <= 0.85; t += 0.22) {
      const px = a.x + dx * t, py = a.y + dy * t;
      ctx.beginPath();
      ctx.moveTo(px, py); ctx.lineTo(px + nx * 6 * s - (dx / l) * 3 * s, py + ny * 6 * s - (dy / l) * 3 * s);
      ctx.moveTo(px, py); ctx.lineTo(px - nx * 6 * s - (dx / l) * 3 * s, py - ny * 6 * s - (dy / l) * 3 * s);
      ctx.stroke();
    }
  };

  const prevAlpha = ctx.globalAlpha, wBoost = this.werewolfActive ? 3.5 : 0;

  setGlow(ctx, glowCol, this.dead ? 9 : (this.portalGodActive || this.trueGodActive ? 24 : 15));

  const drawBoneSafe = (a, b, w, pk) => {
    ctx.save();
    if (P[pk].broken) {
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#334155';
    } else {
      ctx.strokeStyle = baseCol;
    }
    ctx.lineWidth = Math.max(2, w * s);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    ctx.restore();
  };

  ctx.globalAlpha = prevAlpha * 0.78;
  if (!eaten.lLeg) { drawBoneSafe(this.hip, this.lKnee, 9 + wBoost, 'lLeg'); drawBoneSafe(this.lKnee, this.lFoot, 8 + wBoost, 'lLeg'); drawFurOnBone(this.lKnee, this.lFoot); }
  if (!eaten.lArm) { drawBoneSafe(this.chest, this.lElbow, 8 + wBoost, 'lArm'); drawBoneSafe(this.lElbow, this.lHand, 7.5 + wBoost, 'lArm'); drawFurOnBone(this.lElbow, this.lHand); }
  ctx.globalAlpha = prevAlpha;
  
  if (!eaten.torso) {
    drawBoneSafe(this.hip, this.chest, (12 + wBoost) * fat * (P.torso.shrunk ? 0.65 : 1), 'torso'); 
    drawFurOnBone(this.hip, this.chest);
    if (this.obeseActive) { ctx.fillStyle = P.torso.broken ? '#334155' : baseCol; ctx.beginPath(); ctx.ellipse((this.hip.x + this.chest.x) * 0.5, (this.hip.y + this.chest.y) * 0.5 + 4 * s, 21 * s, 23 * s, 0, 0, 6.283); ctx.fill(); }
  }
  if (!eaten.head) drawBoneSafe(this.chest, this.head, 8 + wBoost * 0.6, 'head');
  
  if (!eaten.rLeg) { drawBoneSafe(this.hip, this.rKnee, 9.5 + wBoost, 'rLeg'); drawBoneSafe(this.rKnee, this.rFoot, 8.5 + wBoost, 'rLeg'); drawFurOnBone(this.rKnee, this.rFoot); }
  if (!eaten.rArm) { drawBoneSafe(this.chest, this.rElbow, 8.5 + wBoost, 'rArm'); drawBoneSafe(this.rElbow, this.rHand, 8 + wBoost, 'rArm'); drawFurOnBone(this.rElbow, this.rHand); }

  if (this.werewolfActive) {
    ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 2.4 * s;
    if (!eaten.lArm) { const a = Math.atan2(this.lHand.y - this.lElbow.y, this.lHand.x - this.lElbow.x); for (let c = -1; c <= 1; c++) { ctx.beginPath(); ctx.moveTo(this.lHand.x, this.lHand.y); ctx.lineTo(this.lHand.x + Math.cos(a + c * 0.28) * 14 * s, this.lHand.y + Math.sin(a + c * 0.28) * 14 * s); ctx.stroke(); } }
    if (!eaten.rArm) { const a = Math.atan2(this.rHand.y - this.rElbow.y, this.rHand.x - this.rElbow.x); for (let c = -1; c <= 1; c++) { ctx.beginPath(); ctx.moveTo(this.rHand.x, this.rHand.y); ctx.lineTo(this.rHand.x + Math.cos(a + c * 0.28) * 14 * s, this.rHand.y + Math.sin(a + c * 0.28) * 14 * s); ctx.stroke(); } }
    for (const [pk, ft] of [['lLeg', this.lFoot], ['rLeg', this.rFoot]]) {
      if (eaten[pk]) continue;
      for (let c = 0; c < 2; c++) { ctx.beginPath(); ctx.moveTo(ft.x, ft.y); ctx.lineTo(ft.x + this.facing * (9 + c * 2) * s, ft.y + (2 - c * 3) * s); ctx.stroke(); }
    }
  }

  if (this.demonKingActive && !eaten.rArm) {
    ctx.strokeStyle = '#e879f9'; ctx.lineWidth = 2.8 * s;
    for (let c = -1; c <= 1; c++) { ctx.beginPath(); ctx.moveTo(this.rHand.x, this.rHand.y); ctx.lineTo(this.rHand.x + this.facing * 22 * s, this.rHand.y + c * 8 * s); ctx.stroke(); }
  }

  if (this.giantLimbTimer > 0 && !this.dead) {
    const isF = this.giantLimbType === 'foot';
    const base = isF ? this.hip : this.chest;
    const mid = isF ? this.rKnee : this.rElbow;
    const tip = isF ? this.rFoot : this.rHand;
    if (!eaten[isF ? 'rLeg' : 'rArm']) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      setGlow(ctx, '#fde047', 16);
      ctx.strokeStyle = baseCol;
      ctx.lineWidth = Math.max(6, (isF ? 24 : 22) * s);
      ctx.beginPath();
      ctx.moveTo(base.x, base.y);
      ctx.lineTo(mid.x, mid.y);
      ctx.lineTo(tip.x, tip.y);
      ctx.stroke();
      ctx.fillStyle = baseCol;
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.4 * s;
      if (isF) {
        const ang = Math.atan2(tip.y - mid.y, tip.x - mid.x);
        ctx.save();
        ctx.translate(tip.x, tip.y);
        ctx.rotate(ang);
        ctx.beginPath(); ctx.ellipse(6 * s, 0, 22 * s, 14 * s, 0, 0, 6.283);
        ctx.fill(); ctx.stroke();
        ctx.restore();
      } else {
        ctx.beginPath(); ctx.arc(tip.x, tip.y, 19 * s, 0, 6.283);
        ctx.fill(); ctx.stroke();
      }
      ctx.restore();
    }
  }

  if (this.skills.has('plantMan') && !eaten.torso) {
    const mx = (this.hip.x + this.chest.x) * 0.5, my = (this.hip.y + this.chest.y) * 0.5;
    ctx.fillStyle = '#14532d'; ctx.beginPath(); ctx.ellipse(mx, my, 13 * s, 19 * s, 0, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#22c55e';
    [[-7, -8, 7], [6, -4, 6], [-5, 6, 7], [5, 8, 6]].forEach(([ox, oy, r]) => { ctx.beginPath(); ctx.arc(mx + ox * s, my + oy * s, r * s, 0, 6.283); ctx.fill(); });
    if (!eaten.head) {
      ctx.fillStyle = '#86efac';
      ctx.beginPath(); ctx.ellipse(this.head.x - 4 * s, this.head.y - this.head.r - 6 * s, 5 * s, 10 * s, -0.55, 0, 6.283); ctx.fill();
      ctx.beginPath(); ctx.ellipse(this.head.x + 5 * s, this.head.y - this.head.r - 6 * s, 5 * s, 10 * s, 0.55, 0, 6.283); ctx.fill();
    }
  }

  if (!eaten.head) {
    const headAng = Math.atan2(this.head.y - this.chest.y, this.head.x - this.chest.x) + Math.PI / 2;
    ctx.save(); ctx.translate(this.head.x, this.head.y); ctx.rotate(headAng);
    ctx.fillStyle = pCol('head'); ctx.beginPath(); ctx.arc(0, 0, this.head.r, 0, 6.283); ctx.fill();

    if (this.werewolfActive) {
      const f = this.facing; ctx.fillStyle = '#44403c'; ctx.strokeStyle = '#a8a29e'; ctx.lineWidth = 1.5 * s;
      for (const ox of [-5, 2]) { ctx.beginPath(); ctx.moveTo(ox * s, -this.head.r * 0.7); ctx.lineTo((ox - f * 4) * s, -this.head.r - 15 * s); ctx.lineTo((ox + 5) * s, -this.head.r * 0.55); ctx.closePath(); ctx.fill(); ctx.stroke(); }
      ctx.fillStyle = '#57534e';
      ctx.beginPath(); ctx.moveTo(f * 6 * s, -3 * s); ctx.lineTo(f * (this.head.r + 12 * s), 1 * s); ctx.lineTo(f * (this.head.r + 9 * s), 7 * s); ctx.lineTo(f * 4 * s, 8 * s); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.moveTo(f * (this.head.r + 4 * s), 5 * s); ctx.lineTo(f * (this.head.r + 6 * s), 10 * s); ctx.lineTo(f * (this.head.r + 8 * s), 5 * s); ctx.fill();
    }
    if (this.ridingDragon && !this.ridingDragon.dead) {
      const isFire = this.ridingDragon.elem === 'fire';
      ctx.fillStyle = isFire ? '#f97316' : '#38bdf8'; ctx.strokeStyle = isFire ? '#fde047' : '#e0f2fe'; ctx.lineWidth = 1.8 * s;
      for (const sd of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(sd * 5 * s, -this.head.r * 0.75);
        ctx.quadraticCurveTo(sd * 16 * s, -this.head.r - 12 * s, sd * 22 * s, -this.head.r - 24 * s);
        ctx.quadraticCurveTo(sd * 10 * s, -this.head.r - 8 * s, sd * 9 * s, -this.head.r * 0.55);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      }
    }
    ctx.strokeStyle = this.portalGodActive ? '#38bdf8' : (this.bloodGodActive ? '#ef4444' : (this.demonKingActive || this.evilActive ? '#c084fc' : (this.werewolfActive ? '#ef4444' : (this.godActive || this.trueGodActive || this.isekaiActive || this.animeActive ? '#fde047' : (this.demonActive ? '#ef4444' : this.accent)))));
    ctx.lineWidth = Math.max(1.5, 3.8 * s); ctx.beginPath(); ctx.moveTo(-this.head.r * 0.88, -3 * s); ctx.lineTo(this.head.r * 0.88, -3 * s); ctx.stroke();

    if (this.skills.has('manSpider') && !this.werewolfActive) {
      ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.4 * s;
      ctx.beginPath(); ctx.ellipse(this.facing * 5 * s, 1.5 * s, 4.5 * s, 2.5 * s, this.facing * -0.35, 0, 6.283); ctx.fill(); ctx.stroke();
    }
    if (this.demonKingActive || this.evilActive || this.demonActive || this.bloodGodActive) {
      ctx.fillStyle = this.demonActive || this.bloodGodActive ? '#7f1d1d' : '#09090b';
      ctx.strokeStyle = this.bloodGodActive ? '#fca5a5' : (this.demonActive ? '#fca5a5' : '#e879f9'); ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(-6 * s, -9 * s); ctx.lineTo(-15 * s, -28 * s); ctx.lineTo(-1 * s, -12 * s); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(6 * s, -9 * s); ctx.lineTo(15 * s, -28 * s); ctx.lineTo(1 * s, -12 * s); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    if (this.skills.has('king')) drawRoyalCrown(ctx, 0, -this.head.r + 2 * s, s);

    const ex = this.facing * 5 * s, ey = 3 * s; ctx.shadowBlur = 0;
    ctx.strokeStyle = this.werewolfActive || this.bloodGodActive ? '#ef4444' : (this.demonActive || this.demonKingActive || this.evilActive ? '#fef08a' : '#0f172a');
    ctx.lineWidth = Math.max(1, 2.2 * s);
    if (this.dead) { ctx.beginPath(); ctx.moveTo(ex - 3 * s, ey - 3 * s); ctx.lineTo(ex + 3 * s, ey + 3 * s); ctx.moveTo(ex + 3 * s, ey - 3 * s); ctx.lineTo(ex - 3 * s, ey + 3 * s); ctx.stroke(); }
    else if (this.trueGodActive) { ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(ex, ey - 1 * s, 3.0 * s, 0, 6.283); ctx.fill(); }
    else if (this.portalGodActive) { ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(ex, ey - 1 * s, 2.9 * s, 0, 6.283); ctx.fill(); }
    else if (this.werewolfActive || this.bloodGodActive) { ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(ex, ey - 1 * s, 2.8 * s, 0, 6.283); ctx.fill(); }
    else if (this.stun > 0.08 || this.freezeTimer > 0) { ctx.beginPath(); ctx.arc(ex, ey, 2.6 * s, 0, 6.283); ctx.stroke(); }
    else if (focusCam && focusCam.type === 'nuke' && focusCam.fighter === this) { ctx.beginPath(); ctx.arc(ex, ey + s, 4.5 * s, 0.1, 3.04); ctx.stroke(); }
    else if (!this.skills.has('manSpider') && !Registry.isGodActive(this)) { ctx.beginPath(); ctx.moveTo(ex - 3.2 * s, ey - 1.5 * s); ctx.lineTo(ex + 3.2 * s, ey + 0.5 * s); ctx.stroke(); }
    ctx.restore();
  }
  if (focusCam && focusCam.type === 'nuke' && focusCam.fighter === this && !eaten.rArm) {
    ctx.shadowBlur = 0; ctx.fillStyle = '#fde047';
    ctx.beginPath(); ctx.arc(this.rHand.x, this.rHand.y - 8 * s, 6 * s, 0, 6.283); ctx.fill();
    ctx.fillRect(this.rHand.x - 2 * s, this.rHand.y - 20 * s, 4 * s, 12 * s);
  }
  ctx.restore();

  this.drawArmor(ctx);

  if (this.bloodGodActive && this.bloodSpearActive && this.canUse('rArm') && !eaten.rArm) {
    const ang = Math.atan2(this.rHand.y - this.rElbow.y, this.rHand.x - this.rElbow.x);
    ctx.save(); ctx.translate(this.rHand.x, this.rHand.y); ctx.rotate(ang); setGlow(ctx, '#ef4444', 18);
    ctx.strokeStyle = '#7f1d1d'; ctx.lineWidth = 6 * s; ctx.beginPath(); ctx.moveTo(-42 * s, 0); ctx.lineTo(138 * s, 0); ctx.stroke();
    ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 2.4 * s; ctx.stroke();
    ctx.fillStyle = '#fca5a5'; ctx.beginPath(); ctx.moveTo(164 * s, 0); ctx.lineTo(122 * s, -10 * s); ctx.lineTo(130 * s, 0); ctx.lineTo(122 * s, 10 * s); ctx.closePath(); ctx.fill(); ctx.restore();
  } else if (!this.bloodGodActive && this.weaponId !== 'none' && this.canUse('rArm') && !eaten.rArm) this.drawWeapon(ctx);

  // v13: Hiển thị các cây Huyết Vũ Châm cắm trên từng bộ phận
  if (this.bloodPins) {
    for (const [pk, cnt] of Object.entries(this.bloodPins)) {
      if (!cnt) continue;
      const anc = this.partAnchor(pk);
      ctx.save(); ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 2 * s;
      for (let k = 0; k < Math.min(cnt, 5); k++) {
        const a = -0.7 + k * 0.35;
        ctx.beginPath(); ctx.moveTo(anc.x, anc.y); ctx.lineTo(anc.x + Math.cos(a) * 14 * s, anc.y + Math.sin(a) * 14 * s); ctx.stroke();
      }
      ctx.restore();
    }
  }

  if ((this.state === 'BLOCK' || this.blockFlash > 0) && !this.dead) {
    ctx.save(); ctx.strokeStyle = this.blockFlash > 0 ? '#fde047' : 'rgba(248,250,252,.65)'; ctx.lineWidth = this.blockFlash > 0 ? 5 : 3;
    const a = this.facing === 1 ? 0 : Math.PI;
    ctx.beginPath(); ctx.arc(this.chest.x + this.facing * 12 * s, this.chest.y - 4 * s, 32 * s, a - 1, a + 1); ctx.stroke(); ctx.restore();
  }
  if (this.tiltTimer > 0 && !this.dead) {
    ctx.save(); const vx = this.head.x + this.facing * 12 * s, vy = this.head.y - 16 * s;
    ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(vx - 3.5, vy - 3.5, 3.8, 0, 1.5); ctx.stroke();
    ctx.beginPath(); ctx.arc(vx + 3.5, vy - 3.5, 3.8, 1.6, 3.1); ctx.stroke();
    ctx.beginPath(); ctx.arc(vx - 3.5, vy + 3.5, 3.8, 4.7, 6.2); ctx.stroke();
    ctx.beginPath(); ctx.arc(vx + 3.5, vy + 3.5, 3.8, 3.1, 4.7); ctx.stroke(); ctx.restore();
  }

  // v13: Vệt hất đòn Nghịch Thiên (0.5s) & Tia ngắm Thánh Cung
  if (this.defyParryTimer > 0 && !this.dead) {
    ctx.save(); ctx.strokeStyle = '#fef08a'; setGlow(ctx, '#fde047', 18); ctx.lineWidth = 4.5;
    const a = this.facing === 1 ? 0 : Math.PI;
    ctx.beginPath(); ctx.arc(this.rHand.x, this.rHand.y, 34 * s, a - 1.2, a + 1.2); ctx.stroke(); ctx.restore();
  }
  if (this.divineBowShield && !this.dead) {
    ctx.save(); ctx.strokeStyle = '#fef08a'; setGlow(ctx, '#fde047', 16); ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(this.chest.x, this.chest.y + 6 * s, 48 * s, 0, 6.283); ctx.stroke(); ctx.restore();
  }
  if (this.weaponId === 'divineShield' && this.divineShieldActive && !this.dead) {
    ctx.save(); ctx.strokeStyle = '#fde047'; ctx.fillStyle = 'rgba(254,240,138,.12)'; setGlow(ctx, '#f59e0b', 16); ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(this.chest.x, this.chest.y + 6 * s, 54 * s, 0, 6.283); ctx.fill(); ctx.stroke(); ctx.restore();
  }
  if (this.netTimer > 0) {
    const nx = this.hip.x, ny = this.hip.y - 16 * s, nw = 34 * s, nh = 54 * s;
    ctx.save(); ctx.strokeStyle = '#ca8a04'; ctx.lineWidth = 2.8 * s;
    ctx.beginPath(); ctx.ellipse(nx, ny, nw, nh, 0, 0, 6.283); ctx.stroke();
    ctx.lineWidth = 1.7 * s; ctx.strokeStyle = '#fef08a'; ctx.beginPath();
    for (let i = -nh; i <= nh; i += 10 * s) { const dx = Math.sqrt(Math.max(0, 1 - (i / nh) * (i / nh))) * nw; ctx.moveTo(nx - dx, ny + i); ctx.quadraticCurveTo(nx, ny + i + 6 * s, nx + dx, ny + i); }
    for (let i = -nw; i <= nw; i += 10 * s) { const dy = Math.sqrt(Math.max(0, 1 - (i / nw) * (i / nw))) * nh; ctx.moveTo(nx + i, ny - dy); ctx.quadraticCurveTo(nx + i + 5 * s, ny, nx + i, ny + dy); }
    ctx.stroke(); ctx.restore();
  }
  if (this.shieldTimer > 0) {
    ctx.save(); ctx.strokeStyle = '#38bdf8'; ctx.fillStyle = 'rgba(56,189,248,.14)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(this.chest.x, this.chest.y + 8 * s, 56 * s, 0, 6.283); ctx.fill(); ctx.stroke(); ctx.restore();
  }
  if (this.freezeTimer > 0) {
    ctx.save(); ctx.fillStyle = 'rgba(103,232,249,.32)'; ctx.strokeStyle = '#cffafe'; ctx.lineWidth = 2.2;
    ctx.fillRect(this.hip.x - 28 * s, this.head.y - 20 * s, 56 * s, 118 * s);
    ctx.strokeRect(this.hip.x - 28 * s, this.head.y - 20 * s, 56 * s, 118 * s); ctx.restore();
  }
  if (this.pinnedWallTimer > 0) {
    ctx.save(); ctx.strokeStyle = '#fef08a'; setGlow(ctx, '#fde047', 16); ctx.lineWidth = 4.5 * s;
    ctx.beginPath(); ctx.moveTo(this.chest.x - this.pinnedWallDir * 44 * s, this.chest.y); ctx.lineTo(this.chest.x + this.pinnedWallDir * 24 * s, this.chest.y); ctx.stroke(); ctx.restore();
  }
  ctx.restore();
  Registry.runDrawFighter(ctx, this);
};

Fighter.prototype.drawArmor = function(ctx) {
  const s = this.scale, f = this.facing, eaten = this.eatenParts || {};
  const drawLimb = (a, b, ar, pk) => {
    if (eaten[pk]) return; const def = AMAP[ar.id];
    if (!def || def.id === 'none' || ar.dur <= 0 || !ar.assembled || ar.id === 'cloak') return;
    if (def.id === 'spring') { drawSpringCoil(ctx, a.x, a.y, b.x, b.y, 6.8, 5, s); return; }
    if (def.id === 'rollerSkates') {
      ctx.save();
      ctx.translate(b.x, b.y);
      if (f === -1) ctx.scale(-1, 1);
      ctx.fillStyle = '#ec4899'; ctx.strokeStyle = '#fdf4ff'; ctx.lineWidth = 1.4 * s;
      ctx.beginPath(); ctx.roundRect(-8 * s, -10 * s, 17 * s, 11 * s, [3 * s, 6 * s, 2 * s, 2 * s]); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#cbd5e1'; ctx.fillRect(-7 * s, 1 * s, 15 * s, 2.5 * s);
      ctx.fillStyle = '#fde047'; ctx.strokeStyle = '#713f12'; ctx.lineWidth = 1 * s;
      for (const wx of [-4.5, 4.5]) {
        ctx.beginPath(); ctx.arc(wx * s, 5 * s, 3.2 * s, 0, 6.283); ctx.fill(); ctx.stroke();
      }
      ctx.restore();
      return;
    }
    const ang = Math.atan2(b.y - a.y, b.x - a.x), len = Math.hypot(b.x - a.x, b.y - a.y);
    ctx.save(); ctx.translate(a.x, a.y); ctx.rotate(ang);
    if (def.id === 'protective') { ctx.fillStyle = def.color; ctx.fillRect(len * 0.25, -6 * s, len * 0.5, 12 * s); }
    else {
      const w = def.id === 'heavy' ? 14 : (def.id === 'ironman' || def.id === 'jetpack' ? 11 : 10);
      ctx.fillStyle = def.color; ctx.strokeStyle = def.acc; ctx.lineWidth = 1.5 * s;
      ctx.fillRect(1, -w * 0.5 * s, len - 2, w * s); ctx.strokeRect(1, -w * 0.5 * s, len - 2, w * s);
      if (def.id === 'thorn') {
        ctx.fillStyle = '#86efac';
        for (let x = 6; x < len - 4; x += 8) { ctx.beginPath(); ctx.moveTo(x, -w * 0.5 * s); ctx.lineTo(x + 3, (-w * 0.5 - 5) * s); ctx.lineTo(x + 6, -w * 0.5 * s); ctx.fill(); }
      }
    }
    ctx.restore();
    if (def.bomb) {
      ctx.save(); const mx = (a.x + b.x) * 0.5, my = (a.y + b.y) * 0.5;
      ctx.fillStyle = Math.floor(simTime * (ar.timer < 3 ? 12 : 4)) % 2 ? '#fef08a' : '#ef4444';
      ctx.beginPath(); ctx.arc(mx, my, 3 * s, 0, 6.283); ctx.fill(); ctx.restore();
    }
  };
  drawLimb(this.lElbow, this.lHand, this.armor.lArm, 'lArm');
  drawLimb(this.rElbow, this.rHand, this.armor.rArm, 'rArm');
  drawLimb(this.lKnee, this.lFoot, this.armor.lLeg, 'lLeg');
  drawLimb(this.rKnee, this.rFoot, this.armor.rLeg, 'rLeg');

  const tAr = this.armor.torso, tDef = AMAP[tAr.id];
  if (!eaten.torso && tDef && tDef.id !== 'none' && tAr.dur > 0 && tAr.assembled && tDef.id !== 'cloak') {
    if (tDef.id === 'spring') drawSpringCoil(ctx, this.hip.x, this.hip.y, this.chest.x, this.chest.y, 11, 5, s);
    else {
      const tx = (this.hip.x + this.chest.x) * 0.5, ty = (this.hip.y + this.chest.y) * 0.5;
      const w = (tDef.id === 'heavy' ? 28 : (tDef.id === 'wood' ? 22 : 20)) * s, h = 32 * s;
      ctx.save(); ctx.translate(tx, ty); ctx.rotate(Math.atan2(this.chest.y - this.hip.y, this.chest.x - this.hip.x) + Math.PI / 2);
      if (tDef.id === 'jetpack') {
        const bx = -f * (w * 0.5 + 6 * s);
        ctx.fillStyle = '#334155'; ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1.6 * s;
        ctx.fillRect(bx - 5.5 * s, -12 * s, 11 * s, 24 * s); ctx.strokeRect(bx - 5.5 * s, -12 * s, 11 * s, 24 * s);
        ctx.fillStyle = '#f97316'; ctx.fillRect(bx - 5 * s, -4 * s, 10 * s, 6 * s);
        if (this.isJetpackFlying && !this.jetpackBlown) {
          ctx.fillStyle = '#fde047';
          ctx.beginPath(); ctx.moveTo(bx - 4 * s, 12 * s); ctx.lineTo(bx, 28 * s + rand(0, 9) * s); ctx.lineTo(bx + 4 * s, 12 * s); ctx.closePath(); ctx.fill();
        }
      }
      ctx.fillStyle = tDef.color; ctx.strokeStyle = tDef.acc; ctx.lineWidth = 2 * s;
      if (tDef.id === 'energy') setGlow(ctx, '#38bdf8', 12);
      ctx.fillRect(-w / 2, -h / 2, w, h); ctx.strokeRect(-w / 2, -h / 2, w, h);
      if (tDef.id === 'ironman') { ctx.fillStyle = '#7dd3fc'; setGlow(ctx, '#38bdf8', 12); ctx.beginPath(); ctx.arc(f * 3 * s, -6 * s, 4.5 * s, 0, 6.283); ctx.fill(); }
      if (tDef.id === 'thorn') {
        ctx.fillStyle = '#86efac';
        for (let sy = -10; sy <= 10; sy += 10) {
          ctx.beginPath(); ctx.moveTo(w / 2, sy * s - 3 * s); ctx.lineTo(w / 2 + 8 * s, sy * s); ctx.lineTo(w / 2, sy * s + 3 * s); ctx.closePath(); ctx.fill();
          ctx.beginPath(); ctx.moveTo(-w / 2, sy * s - 3 * s); ctx.lineTo(-w / 2 - 8 * s, sy * s); ctx.lineTo(-w / 2, sy * s + 3 * s); ctx.closePath(); ctx.fill();
        }
      }
      if (tDef.id === 'samurai') { ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2 * s; ctx.beginPath(); ctx.moveTo(-w / 2, 0); ctx.lineTo(w / 2, 0); ctx.moveTo(-w / 2, 8 * s); ctx.lineTo(w / 2, 8 * s); ctx.stroke(); }
      if (tDef.bomb) { ctx.font = '900 11px monospace'; ctx.fillStyle = '#fef08a'; ctx.textAlign = 'center'; ctx.fillText(Math.ceil(tAr.timer), 0, 4); }
      ctx.restore();
    }
  }

  const hAr = this.armor.head, hDef = AMAP[hAr.id];
  if (!eaten.head && hDef && hDef.id !== 'none' && hAr.dur > 0 && hAr.assembled && hDef.id !== 'cloak') {
    ctx.save(); ctx.translate(this.head.x, this.head.y); ctx.rotate(Math.atan2(this.head.y - this.chest.y, this.head.x - this.chest.x) + Math.PI / 2);
    const r = this.head.r;
    if (hDef.id === 'spring') {
      drawSpringCoil(ctx, 0, -r, 0, -r - 16 * s, 4.5, 4, s);
      ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(0, -r - 17 * s, 4.5 * s, 0, 6.283); ctx.fill();
      ctx.strokeStyle = '#22c55e'; ctx.lineWidth = 2 * s; ctx.beginPath(); ctx.arc(0, 0, r * 1.12, Math.PI, 0); ctx.stroke();
    } else if (hDef.id === 'riceCooker') {
      ctx.fillStyle = '#f8fafc'; ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2 * s;
      ctx.beginPath(); ctx.arc(0, -2 * s, r * 1.28, Math.PI, 0); ctx.lineTo(r * 1.28, 3 * s); ctx.lineTo(-r * 1.28, 3 * s); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#475569'; ctx.fillRect(-5 * s, -r * 1.58, 10 * s, 4 * s);
      ctx.fillStyle = '#ef4444'; ctx.fillRect(-3 * s, -5 * s, 6 * s, 3 * s);
    } else if (hDef.id === 'protective') {
      ctx.fillStyle = '#facc15'; ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 2 * s;
      ctx.beginPath(); ctx.arc(0, -1 * s, r * 1.18, Math.PI, 0); ctx.fill(); ctx.stroke();
    } else if (hDef.id === 'samurai') {
      ctx.fillStyle = '#991b1b'; ctx.beginPath(); ctx.arc(0, -1 * s, r * 1.15, Math.PI, 0); ctx.fill();
      ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2.5 * s;
      ctx.beginPath(); ctx.moveTo(-10 * s, -r * 0.9); ctx.lineTo(0, -r * 0.5); ctx.lineTo(10 * s, -r * 0.9); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -r * 0.6); ctx.lineTo(-8 * s, -r * 1.75); ctx.moveTo(0, -r * 0.6); ctx.lineTo(8 * s, -r * 1.75); ctx.stroke();
    } else if (hDef.id === 'ironman') {
      ctx.fillStyle = '#b91c1c'; ctx.beginPath(); ctx.arc(0, 0, r * 1.15, 0, 6.283); ctx.fill();
      ctx.fillStyle = '#facc15'; ctx.fillRect(f === 1 ? -2 * s : -r * 0.95, -r * 0.75, r * 1.05, r * 1.45);
      ctx.fillStyle = '#7dd3fc'; ctx.fillRect(f * 4 * s - 2 * s, -3 * s, 5.5 * s, 2.5 * s);
    } else if (hDef.id === 'wood') {
      ctx.fillStyle = '#b47b44'; ctx.strokeStyle = '#78350f'; ctx.lineWidth = 2 * s;
      ctx.fillRect(-r * 1.1, -r * 1.1, r * 2.2, r * 2.2); ctx.strokeRect(-r * 1.1, -r * 1.1, r * 2.2, r * 2.2);
    } else {
      ctx.fillStyle = hDef.color; ctx.strokeStyle = hDef.acc; ctx.lineWidth = 2 * s;
      ctx.beginPath(); ctx.arc(0, 0, r * (hDef.id === 'heavy' ? 1.28 : 1.15), Math.PI * 0.85, Math.PI * 2.15); ctx.lineTo(r, r * 0.5); ctx.lineTo(-r, r * 0.5); ctx.closePath(); ctx.fill(); ctx.stroke();
      if (hDef.bomb) { ctx.font = '900 9px monospace'; ctx.fillStyle = '#fef08a'; ctx.textAlign = 'center'; ctx.fillText(Math.ceil(hAr.timer), 0, -r - 4); }
      else { ctx.fillStyle = hDef.id === 'energy' ? '#7dd3fc' : '#0f172a'; ctx.fillRect(f * 2 * s - 3 * s, -2 * s, 9 * s, 3.5 * s); }
    }
    ctx.restore();
  }
};

Fighter.prototype.drawWeapon = function(ctx) {
  const w = this.getWeapon(), s = this.scale;
  let ang = Math.atan2(this.rHand.y - this.rElbow.y, this.rHand.x - this.rElbow.x);
  if (this.state !== 'ATTACK') {
    ang = (this.facing === 1 ? -0.38 : -Math.PI + 0.38);
  }
  ctx.save();
  ctx.translate(this.rHand.x, this.rHand.y);
  ctx.rotate(ang);
  // Fix cầm ngược / lộn đầu khi quay sang trái
  if (Math.cos(ang) < 0) ctx.scale(1, -1);
  ctx.lineCap = 'round';
  if (this.weaponUpgraded || w.divine) setGlow(ctx, '#fde047', 18);
  const col = this.weaponUpgraded ? '#fef08a' : w.color;
  if (Registry.runDrawWeapon(ctx, this, w, s)) { ctx.restore(); return; }

  if (w.id === 'divineBow') {
    ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 4.5 * s; ctx.beginPath(); ctx.arc(-6 * s, 0, 26 * s, -1.25, 1.25); ctx.stroke();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2 * s; ctx.beginPath(); ctx.moveTo(2 * s, -24 * s); ctx.lineTo(2 * s, 24 * s); ctx.stroke();
    ctx.fillStyle = '#fef9c3'; ctx.fillRect(0, -1.5 * s, 32 * s, 3 * s);
    ctx.beginPath(); ctx.moveTo(38 * s, 0); ctx.lineTo(28 * s, -5 * s); ctx.lineTo(28 * s, 5 * s); ctx.closePath(); ctx.fill();
  } else if (w.id === 'divineShield') {
    ctx.fillStyle = '#fef08a'; ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 3.5 * s;
    ctx.beginPath(); ctx.moveTo(4 * s, -34 * s); ctx.lineTo(26 * s, -24 * s); ctx.lineTo(26 * s, 24 * s); ctx.lineTo(4 * s, 34 * s); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(15 * s, 0, 7 * s, 0, 6.283); ctx.fill();
  } else if (w.id === 'divineSpear') {
    ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 5 * s; ctx.beginPath(); ctx.moveTo(-22 * s, 0); ctx.lineTo((w.range - 18) * s, 0); ctx.stroke();
    ctx.fillStyle = '#fef9c3'; ctx.beginPath(); ctx.moveTo((w.range + 10) * s, 0); ctx.lineTo((w.range - 20) * s, -9 * s); ctx.lineTo((w.range - 14) * s, 0); ctx.lineTo((w.range - 20) * s, 9 * s); ctx.closePath(); ctx.fill();
  } else if (w.id === 'holySword') {
    setGlow(ctx, '#fef08a', 20);
    ctx.fillStyle = '#f59e0b'; ctx.fillRect(-10 * s, -3.5 * s, 14 * s, 7 * s); ctx.fillRect(3 * s, -14 * s, 6 * s, 28 * s);
    ctx.fillStyle = '#fef9c3'; ctx.beginPath(); ctx.moveTo(9 * s, -6 * s); ctx.lineTo(w.range * s, 0); ctx.lineTo(9 * s, 6 * s); ctx.closePath(); ctx.fill();
  } else if (w.id === 'hammer') {
    ctx.strokeStyle = '#78350f'; ctx.lineWidth = 5 * s; ctx.beginPath(); ctx.moveTo(-12 * s, 0); ctx.lineTo(38 * s, 0); ctx.stroke();
    ctx.fillStyle = this.weaponUpgraded ? '#fde047' : '#475569'; ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2 * s;
    ctx.fillRect(30 * s, -16 * s, 20 * s, 32 * s); ctx.strokeRect(30 * s, -16 * s, 20 * s, 32 * s);
  } else if (w.id === 'chainsaw') {
    ctx.fillStyle = '#dc2626'; ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 1.6 * s;
    ctx.fillRect(-10 * s, -8 * s, 22 * s, 16 * s); ctx.strokeRect(-10 * s, -8 * s, 22 * s, 16 * s);
    ctx.fillStyle = '#cbd5e1'; ctx.beginPath(); ctx.roundRect(12 * s, -5.5 * s, 36 * s, 11 * s, [0, 6 * s, 6 * s, 0]); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#0f172a'; const off = (simTime * 80) % 8;
    for (let x = 14 + off; x < 44; x += 8) { ctx.fillRect(x * s, -7.2 * s, 3.5 * s, 2.5 * s); ctx.fillRect((x - 3) * s, 4.7 * s, 3.5 * s, 2.5 * s); }
  } else if (w.id === 'stunBaton') {
    ctx.fillStyle = '#1e293b'; ctx.fillRect(-8 * s, -3.5 * s, 32 * s, 7 * s);
    ctx.fillStyle = '#38bdf8'; setGlow(ctx, '#38bdf8', 14); ctx.fillRect(24 * s, -5 * s, 12 * s, 10 * s);
    if (Math.random() < 0.35) { ctx.strokeStyle = '#e0f2fe'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(36 * s, -4 * s); ctx.lineTo(42 * s, rand(-6, 6) * s); ctx.lineTo(36 * s, 4 * s); ctx.stroke(); }
  } else if (w.id === 'snakeGun') {
    ctx.fillStyle = '#15803d'; ctx.strokeStyle = '#86efac'; ctx.lineWidth = 1.6 * s;
    ctx.fillRect(-6 * s, -5 * s, 34 * s, 10 * s); ctx.strokeRect(-6 * s, -5 * s, 34 * s, 10 * s);
    ctx.fillStyle = '#14532d'; ctx.fillRect(6 * s, -5 * s, 3 * s, 10 * s); ctx.fillRect(18 * s, -5 * s, 3 * s, 10 * s);
  } else if (w.id === 'pencil') {
    ctx.fillStyle = '#facc15'; ctx.fillRect(-8 * s, -3.5 * s, 28 * s, 7 * s);
    ctx.fillStyle = '#fbcfe8'; ctx.fillRect(-13 * s, -3.5 * s, 5 * s, 7 * s);
    ctx.fillStyle = '#fde68a'; ctx.beginPath(); ctx.moveTo(20 * s, -3.5 * s); ctx.lineTo(29 * s, 0); ctx.lineTo(20 * s, 3.5 * s); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.moveTo(26 * s, -1.2 * s); ctx.lineTo(29 * s, 0); ctx.lineTo(26 * s, 1.2 * s); ctx.closePath(); ctx.fill();
  } else if (w.id === 'mirror') {
    ctx.fillStyle = '#e0f2fe'; ctx.strokeStyle = '#facc15'; ctx.lineWidth = 3 * s;
    ctx.beginPath(); ctx.ellipse(12 * s, 0, 7 * s, 22 * s, 0, 0, 6.283); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6 * s; ctx.beginPath(); ctx.moveTo(10 * s, -11 * s); ctx.lineTo(14 * s, -4 * s); ctx.stroke();
  } else if (w.id === 'shuriken') {
    drawShurikenShape(ctx, 12 * s, this.weaponUpgraded);
  } else if (w.id === 'shrinkGun') {
    ctx.fillStyle = '#3b0764'; ctx.strokeStyle = '#e879f9'; ctx.lineWidth = 1.5 * s;
    ctx.fillRect(-4 * s, -6 * s, 26 * s, 10 * s); ctx.strokeRect(-4 * s, -6 * s, 26 * s, 10 * s);
    ctx.fillStyle = '#f0abfc'; setGlow(ctx, '#e879f9', 10); ctx.beginPath(); ctx.arc(10 * s, -6 * s, 4.5 * s, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#1e293b'; ctx.fillRect(22 * s, -3.5 * s, 7 * s, 5 * s); ctx.fillRect(-2 * s, 4 * s, 6 * s, 8 * s);
  } else if (w.id === 'stick') {
    ctx.strokeStyle = '#7c4a1d'; ctx.lineWidth = 5.2 * s; ctx.beginPath(); ctx.moveTo(-6 * s, 0); ctx.lineTo(w.range * s, 0); ctx.stroke();
    ctx.strokeStyle = this.weaponUpgraded ? '#fef08a' : '#b47b44'; ctx.lineWidth = 2 * s; ctx.beginPath(); ctx.moveTo(6 * s, -1 * s); ctx.lineTo((w.range - 6) * s, -1 * s); ctx.stroke();
  } else if (w.id === 'dagger') {
    ctx.fillStyle = '#451a03'; ctx.fillRect(-8 * s, -3 * s, 10 * s, 6 * s);
    ctx.fillStyle = '#94a3b8'; ctx.fillRect(2 * s, -6 * s, 3 * s, 12 * s);
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(5 * s, -3.5 * s); ctx.lineTo(w.range * s, 0); ctx.lineTo(5 * s, 3.5 * s); ctx.closePath(); ctx.fill();
  } else if (w.id === 'knuckles') {
    ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 3 * s; ctx.strokeRect(-1 * s, -7 * s, 9 * s, 14 * s);
    ctx.fillStyle = '#fef08a'; for (let k = -5; k <= 5; k += 5) { ctx.beginPath(); ctx.arc(9 * s, k * s, 1.9 * s, 0, 6.283); ctx.fill(); }
  } else if (w.id === 'slipper') {
    ctx.fillStyle = '#fde047'; ctx.strokeStyle = '#ca8a04'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.ellipse(12 * s, 0, 14 * s, 7 * s, 0, 0, 6.283); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fef9c3'; ctx.fillRect(4 * s, -4.5 * s, 10 * s, 9 * s);
    ctx.fillStyle = '#713f12'; for (let hx = 16; hx <= 22; hx += 4) { ctx.beginPath(); ctx.arc(hx * s, -2.2 * s, 1.15 * s, 0, 6.283); ctx.arc(hx * s, 2.2 * s, 1.15 * s, 0, 6.283); ctx.fill(); }
  } else if (w.id === 'pan') {
    ctx.fillStyle = '#475569'; ctx.fillRect(-5 * s, -2.5 * s, 22 * s, 5 * s);
    ctx.fillStyle = '#0f172a'; ctx.strokeStyle = col; ctx.lineWidth = 2.5 * s;
    ctx.beginPath(); ctx.ellipse(29 * s, 0, 13 * s, 11 * s, 0, 0, 6.283); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.32)'; ctx.lineWidth = 1.6 * s; ctx.beginPath(); ctx.arc(29 * s, 0, 8 * s, -2.2, -0.7); ctx.stroke();
  } else if (w.id === 'shield') {
    ctx.fillStyle = '#1e293b'; ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 3.5 * s;
    ctx.beginPath(); ctx.moveTo(3 * s, -30 * s); ctx.lineTo(22 * s, -22 * s); ctx.lineTo(22 * s, 22 * s); ctx.lineTo(3 * s, 30 * s); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(12.5 * s, 0, 6.5 * s, 0, 6.283); ctx.fill();
  } else if (w.id === 'shortSword' || w.id === 'longSword') {
    const bw = w.id === 'longSword' ? 6 : 4.5;
    ctx.fillStyle = '#451a03'; ctx.fillRect(-10 * s, -3 * s, 14 * s, 6 * s);
    ctx.fillStyle = '#fbbf24'; ctx.fillRect(3 * s, -9 * s, 4 * s, 18 * s);
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(7 * s, -bw * 0.55 * s); ctx.lineTo((w.range - 6) * s, -bw * 0.4 * s); ctx.lineTo(w.range * s, 0); ctx.lineTo((w.range - 6) * s, bw * 0.4 * s); ctx.lineTo(7 * s, bw * 0.55 * s); ctx.closePath(); ctx.fill();
  } else if (w.id === 'scythe') {
    ctx.strokeStyle = '#5c2d16'; ctx.lineWidth = 4.5 * s; ctx.beginPath(); ctx.moveTo(-16 * s, 0); ctx.lineTo(w.range * s, 0); ctx.stroke();
    ctx.fillStyle = col; ctx.strokeStyle = '#e9d5ff'; ctx.lineWidth = 1.6 * s;
    ctx.beginPath(); ctx.moveTo(w.range * s - 2 * s, -2 * s); ctx.quadraticCurveTo(w.range * s + 10 * s, 22 * s, w.range * s - 32 * s, 30 * s); ctx.quadraticCurveTo(w.range * s - 8 * s, 14 * s, w.range * s - 10 * s, -2 * s); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (w.id === 'spear') {
    ctx.strokeStyle = '#78350f'; ctx.lineWidth = 4 * s; ctx.beginPath(); ctx.moveTo(-20 * s, 0); ctx.lineTo((w.range - 14) * s, 0); ctx.stroke();
    ctx.fillStyle = '#dc2626'; ctx.fillRect((w.range - 22) * s, -5 * s, 8 * s, 10 * s);
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(w.range * s + 4 * s, 0); ctx.lineTo((w.range - 16) * s, -6.5 * s); ctx.lineTo((w.range - 16) * s, 6.5 * s); ctx.closePath(); ctx.fill();
  } else if (w.id === 'staff') {
    ctx.strokeStyle = '#78350f'; ctx.lineWidth = 4.5 * s; ctx.beginPath(); ctx.moveTo(-16 * s, 0); ctx.lineTo((w.range - 6) * s, 0); ctx.stroke();
    ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(w.range * s, 0, 9 * s, -1.2, 1.2); ctx.fill();
    ctx.fillStyle = '#38bdf8'; setGlow(ctx, '#38bdf8', 12); ctx.beginPath(); ctx.arc(w.range * s, 0, 5.5 * s, 0, 6.283); ctx.fill();
  } else if (w.id === 'bow') {
    ctx.strokeStyle = col; ctx.lineWidth = 4 * s; ctx.beginPath(); ctx.arc(-6 * s, 0, 20 * s, -1.2, 1.2); ctx.stroke();
    ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(2 * s, -19 * s); ctx.lineTo(2 * s, 19 * s); ctx.stroke();
  } else if (w.id === 'pistol') {
    ctx.fillStyle = '#1e293b'; ctx.fillRect(0, -5 * s, 18 * s, 6 * s); ctx.fillStyle = '#475569'; ctx.fillRect(0, 0, 6 * s, 10 * s);
  } else if (w.id === 'shotgun') {
    ctx.fillStyle = '#78350f'; ctx.fillRect(-10 * s, -2 * s, 14 * s, 7 * s);
    ctx.fillStyle = '#334155'; ctx.fillRect(2 * s, -5.5 * s, 30 * s, 6.5 * s);
    ctx.fillStyle = '#64748b'; ctx.fillRect(12 * s, 1 * s, 12 * s, 4 * s);
  } else if (w.id === 'rifle') {
    ctx.fillStyle = '#1e293b'; ctx.fillRect(-10 * s, -4.5 * s, 40 * s, 6 * s); ctx.fillRect(10 * s, 1.5 * s, 5 * s, 10 * s);
    ctx.fillStyle = '#475569'; ctx.fillRect(6 * s, -7.8 * s, 11 * s, 3.2 * s);
  } else if (w.id === 'flamethrower') {
    ctx.fillStyle = '#b91c1c'; ctx.fillRect(-10 * s, -6 * s, 22 * s, 10 * s);
    ctx.fillStyle = '#475569'; ctx.fillRect(12 * s, -4 * s, 20 * s, 5 * s);
    ctx.fillStyle = '#fb923c'; setGlow(ctx, '#f97316', 10); ctx.beginPath(); ctx.arc(33 * s, -1.5 * s, 3.6 * s, 0, 6.283); ctx.fill();
  } else if (w.id === 'glueGun') {
    ctx.fillStyle = '#65a30d'; ctx.fillRect(-6 * s, -5 * s, 24 * s, 8 * s);
    ctx.fillStyle = '#a3e635'; ctx.fillRect(16 * s, -3 * s, 10 * s, 4.2 * s);
  } else if (w.id === 'bazooka') {
    ctx.fillStyle = '#365314'; ctx.fillRect(-18 * s, -7.5 * s, 48 * s, 14 * s);
    ctx.fillStyle = '#1e293b'; ctx.fillRect(-21 * s, -9 * s, 6 * s, 17 * s);
    ctx.fillStyle = '#f97316'; ctx.beginPath(); ctx.arc(31 * s, -0.5 * s, 4.5 * s, 0, 6.283); ctx.fill();
  } else if (w.id === 'nuke') {
    ctx.fillStyle = '#334155'; ctx.fillRect(0, -6 * s, 16 * s, 12 * s);
    ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(8 * s, 0, 5 * s, 0, 6.283); ctx.fill();
  }
  ctx.restore();
};

Dragon.prototype.draw = function(ctx) {
  const isFire = this.elem === 'fire';
  const bodyMain = this.hurtFlash > 0.25 ? '#ffffff' : (isFire ? '#7f1d1d' : '#cbd5e1');
  const bodyDark = this.hurtFlash > 0.25 ? '#e2e8f0' : (isFire ? '#450a0a' : '#94a3b8');
  const wingMem = isFire ? 'rgba(153, 27, 27, 0.90)' : 'rgba(186, 230, 253, 0.88)';
  const wingBackMem = isFire ? 'rgba(69, 10, 10, 0.85)' : 'rgba(125, 211, 252, 0.72)';
  const hornCol = isFire ? '#d6d3d1' : '#7dd3fc';
  const eyeCol = isFire ? '#facc15' : '#38bdf8';

  ctx.save();
  ctx.translate(this.x, this.y);
  if (this.facing === -1) ctx.scale(-1, 1);
  ctx.scale(1.85, 1.85);

  const flap = this.wingGustAnim > 0
    ? Math.sin(simTime * 28) * 1.05
    : (this.phase === 'flying' ? Math.sin(this.wingPhase) * 0.75 : -0.32 + Math.sin(this.wingPhase) * 0.12);

  const drawRLCraftWing = (isBack) => {
    ctx.save();
    ctx.translate(isBack ? 6 : -4, isBack ? -18 : -14);
    ctx.rotate((isBack ? -0.45 : -0.28) + flap * (isBack ? 0.75 : 1.0));
    const len1 = isBack ? 46 : 58, len2 = isBack ? 64 : 82;
    const ex = -14, ey = -len1, tipX = -54, tipY = -len1 - len2 * 0.65;
    ctx.fillStyle = isBack ? wingBackMem : wingMem;
    ctx.strokeStyle = isBack ? bodyDark : (isFire ? '#450a0a' : '#64748b');
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(ex, ey); ctx.lineTo(tipX, tipY);
    ctx.lineTo(tipX - 24, tipY + 28); ctx.lineTo(tipX - 10, tipY + 34);
    ctx.lineTo(tipX - 38, tipY + 58); ctx.lineTo(tipX - 18, tipY + 62);
    ctx.lineTo(-56, -18); ctx.lineTo(-34, -8); ctx.lineTo(-16, 4);
    ctx.closePath(); ctx.fill(); ctx.stroke();

    ctx.strokeStyle = isBack ? bodyDark : bodyMain; ctx.lineWidth = isBack ? 3.5 : 5;
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(ex, ey); ctx.lineTo(tipX, tipY);
    ctx.moveTo(ex, ey); ctx.lineTo(tipX - 24, tipY + 28);
    ctx.moveTo(ex, ey); ctx.lineTo(tipX - 38, tipY + 58);
    ctx.moveTo(ex, ey); ctx.lineTo(-56, -18); ctx.stroke();
    ctx.fillStyle = hornCol; ctx.fillRect(ex - 3, ey - 6, 5, 8);
    ctx.restore();
  };

  drawRLCraftWing(true);

  ctx.save();
  const tailWag = Math.sin(simTime * 5 + this.id) * 0.14;
  let tx = -28, ty = -4;
  for (let i = 0; i < 6; i++) {
    const segW = 18 - i * 2.1, segH = 14 - i * 1.7;
    const ang = (i * 0.08 - 0.18) + tailWag * (i + 1) * 0.35;
    ctx.save(); ctx.translate(tx, ty); ctx.rotate(ang);
    ctx.fillStyle = i % 2 === 0 ? bodyMain : bodyDark; ctx.strokeStyle = '#090d16'; ctx.lineWidth = 1.6;
    ctx.fillRect(-segW, -segH * 0.5, segW, segH); ctx.strokeRect(-segW, -segH * 0.5, segW, segH);
    ctx.fillStyle = hornCol;
    ctx.beginPath(); ctx.moveTo(-segW * 0.7, -segH * 0.5); ctx.lineTo(-segW * 0.45, -segH * 0.5 - (7 - i * 0.7)); ctx.lineTo(-segW * 0.2, -segH * 0.5); ctx.closePath(); ctx.fill();
    ctx.restore();
    tx -= Math.cos(ang) * (segW - 2);
    ty -= Math.sin(ang) * (segW - 2);
  }
  ctx.restore();

  const drawLeg = (lx, ly, swing, isBack, isFrontLeg) => {
    ctx.save(); ctx.translate(lx, ly);
    let hipA = 0, kneeA = 0, footA = 0;
    const breath = Math.sin(simTime * 3.6 + this.id) * 0.04;
    if (this.phase === 'flying') {
      if (this.grabTimer > 0) { hipA = -0.38 + Math.sin(swing) * 0.12; kneeA = 0.62; footA = -0.15; }
      else {
        const sway = Math.sin(this.wingPhase - 0.6 + swing * 0.45);
        hipA = (isFrontLeg ? 0.48 : 0.64) + sway * 0.18;
        kneeA = (isFrontLeg ? 0.72 : 0.85) + Math.cos(this.wingPhase + swing * 0.4) * 0.16;
        footA = 0.35 + sway * 0.12;
      }
    } else if (this.isWalking) {
      const st = this.walkPhase + swing, lift = Math.max(0, Math.sin(st));
      hipA = Math.cos(st) * 0.44 - lift * 0.24; kneeA = 0.42 + lift * 0.58; footA = -(hipA + kneeA) + lift * 0.32;
    } else { hipA = (isFrontLeg ? -0.16 : -0.22) + breath; kneeA = (isFrontLeg ? 0.34 : 0.42) - breath; footA = -(hipA + kneeA); }
    ctx.rotate(hipA);
    ctx.fillStyle = isBack ? bodyDark : bodyMain; ctx.strokeStyle = '#090d16'; ctx.lineWidth = 1.8;
    ctx.fillRect(-7, 0, 14, 21); ctx.strokeRect(-7, 0, 14, 21);
    ctx.translate(0, 19); ctx.rotate(kneeA);
    ctx.fillRect(-5, 0, 11, 20); ctx.strokeRect(-5, 0, 11, 20);
    ctx.translate(0, 18); ctx.rotate(footA);
    ctx.fillStyle = isBack ? bodyDark : bodyMain; ctx.fillRect(-4, -2, 14, 6); ctx.strokeRect(-4, -2, 14, 6);
    ctx.fillStyle = hornCol; for (let c = 0; c < 3; c++) ctx.fillRect(8 + c * 3, 0, 3.5, 4);
    ctx.restore();
  };
  drawLeg(-18, 6, Math.PI, true, false);
  drawLeg(18, 4, 0, true, true);

  ctx.fillStyle = bodyMain; ctx.strokeStyle = '#090d16'; ctx.lineWidth = 2;
  ctx.fillRect(-32, -18, 64, 30); ctx.strokeRect(-32, -18, 64, 30);
  ctx.fillStyle = isFire ? '#991b1b' : '#e2e8f0';
  for (let bx = -26; bx <= 20; bx += 11) ctx.fillRect(bx, 6, 9, 6);
  ctx.fillStyle = hornCol;
  for (let sx = -26; sx <= 22; sx += 12) { ctx.beginPath(); ctx.moveTo(sx, -18); ctx.lineTo(sx + 4, -27); ctx.lineTo(sx + 8, -18); ctx.closePath(); ctx.fill(); }

  drawLeg(-22, 8, 0, false, false);
  drawLeg(14, 6, Math.PI, false, true);

  ctx.save(); ctx.translate(28, -18);
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i % 2 === 0 ? bodyMain : bodyDark; ctx.strokeStyle = '#090d16'; ctx.lineWidth = 1.8;
    ctx.fillRect(i * 11, -7 - i * 2, 14, 15); ctx.strokeRect(i * 11, -7 - i * 2, 14, 15);
    ctx.fillStyle = hornCol; ctx.beginPath(); ctx.moveTo(i * 11 + 3, -7 - i * 2); ctx.lineTo(i * 11 + 6, -14 - i * 2); ctx.lineTo(i * 11 + 9, -7 - i * 2); ctx.closePath(); ctx.fill();
  }
  const jawOpen = (this.breathTimer > 0 || this.grabTimer > 0 || this.biteAnim > 0) ? 0.42 : 0.08;
  ctx.translate(34, -10);
  ctx.fillStyle = hornCol; ctx.strokeStyle = '#090d16'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(-2, -10); ctx.lineTo(-24, -28); ctx.lineTo(-19, -22); ctx.lineTo(2, -5); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(-18, -14); ctx.lineTo(-14, -9); ctx.lineTo(2, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = bodyMain; ctx.fillRect(-6, -12, 22, 16); ctx.strokeRect(-6, -12, 22, 16);
  ctx.fillRect(14, -8, 22, 11); ctx.strokeRect(14, -8, 22, 11);
  ctx.fillStyle = '#ffffff'; for (let tx2 = 16; tx2 <= 32; tx2 += 5) ctx.fillRect(tx2, 3, 2.6, 3.5);
  ctx.fillStyle = '#090d16'; ctx.fillRect(6, -8, 8, 5);
  ctx.fillStyle = eyeCol; setGlow(ctx, eyeCol, 10); ctx.fillRect(8, -7, 5, 3.5); ctx.shadowBlur = 0;

  ctx.save(); ctx.translate(10, 4); ctx.rotate(jawOpen);
  ctx.fillStyle = bodyDark; ctx.strokeStyle = '#090d16'; ctx.lineWidth = 1.6;
  ctx.fillRect(0, 0, 24, 6.5); ctx.strokeRect(0, 0, 24, 6.5);
  ctx.fillStyle = '#ffffff'; for (let tx2 = 6; tx2 <= 20; tx2 += 5) ctx.fillRect(tx2, -3, 2.5, 3);
  ctx.restore();
  ctx.restore();

  drawRLCraftWing(false);
  ctx.restore();
};

function drawV10Objects(ctx) {
  for (const ds of darkSpheres) {
    ctx.save();
    const g = ctx.createRadialGradient(ds.x, ds.y - ds.r * 0.25, 8, ds.x, ds.y, ds.r);
    g.addColorStop(0, 'rgba(9,5,20,.96)'); g.addColorStop(0.7, 'rgba(59,7,100,.88)'); g.addColorStop(1, 'rgba(168,85,247,.48)');
    ctx.fillStyle = g; ctx.strokeStyle = '#c084fc'; setGlow(ctx, '#9333ea', 20); ctx.lineWidth = 4.5;
    ctx.beginPath(); ctx.arc(ds.x, ds.y, ds.r, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.shadowBlur = 0; ctx.strokeStyle = 'rgba(216,180,254,.5)'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(ds.x, ds.y, ds.r * (0.45 + Math.sin(simTime * 14) * 0.12), Math.PI, 0); ctx.stroke();
    ctx.restore();
  }
  for (const w of spiderWebs) {
    const wxBot = w.x + Math.sin(w.sway) * 14; ctx.save();
    ctx.strokeStyle = w.burning ? '#fb923c' : 'rgba(248,250,252,.78)'; ctx.lineWidth = w.burning ? 3.2 : 2.2;
    ctx.beginPath(); ctx.moveTo(w.x, w.y1); ctx.quadraticCurveTo(w.x + Math.sin(w.sway) * 8, (w.y1 + w.y2) * 0.5, wxBot, w.y2); ctx.stroke();
    ctx.fillStyle = w.burning ? '#fde047' : '#fff'; ctx.beginPath(); ctx.arc(wxBot, w.y2, w.burning ? 5 : 3.5, 0, 6.283); ctx.fill(); ctx.restore();
  }
  for (const f of fighters) if (!f.dead && f.webSnaredTimer > 0) { ctx.save(); ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(f.webSnareX, CEIL); ctx.lineTo(f.hip.x, f.hip.y); ctx.stroke(); ctx.restore(); }
  for (const st of spiderThreads) {
    const tx = st.state === 'pullEnemy' && st.grabbedFighter ? st.grabbedFighter.chest.x : (st.state === 'pullWep' && st.grabbedWeapon ? st.grabbedWeapon.x : st.x);
    const ty = st.state === 'pullEnemy' && st.grabbedFighter ? st.grabbedFighter.chest.y : (st.state === 'pullWep' && st.grabbedWeapon ? st.grabbedWeapon.y : st.y);
    ctx.save(); ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(st.owner.rHand.x, st.owner.rHand.y); ctx.lineTo(tx, ty); ctx.stroke(); ctx.restore();
  }
  for (const coc of cocoons) {
    ctx.save(); ctx.translate(coc.x, coc.y);
    ctx.strokeStyle = coc.burning ? '#fb923c' : '#e2e8f0'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, -68); ctx.lineTo(0, -34); ctx.stroke();
    ctx.fillStyle = coc.burning ? '#fed7aa' : '#f1f5f9'; ctx.strokeStyle = coc.burning ? '#ef4444' : '#94a3b8'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(0, 0, 26, 40, 0, 0, 6.283); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = coc.burning ? '#f97316' : '#cbd5e1'; ctx.lineWidth = 1.6;
    for (let y = -24; y <= 24; y += 12) { ctx.beginPath(); ctx.moveTo(-22, y); ctx.quadraticCurveTo(0, y + 6, 22, y); ctx.stroke(); }
    ctx.restore();
  }

  for (const bf of bloodFists) {
    ctx.save(); ctx.translate(bf.x, bf.y); if (bf.vx < 0) ctx.scale(-1, 1);
    setGlow(ctx, '#ef4444', 24);
    const g = ctx.createLinearGradient(-74, 0, 62, 0); g.addColorStop(0, '#450a0a'); g.addColorStop(0.6, '#991b1b'); g.addColorStop(1, '#ef4444');
    ctx.fillStyle = g; ctx.strokeStyle = '#fca5a5'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(-72, -52, 120, 104, 22); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#7f1d1d';
    for (let ky = -38; ky <= 28; ky += 22) { ctx.fillRect(24, ky, 36, 17); ctx.strokeRect(24, ky, 36, 17); }
    ctx.strokeStyle = 'rgba(254,202,202,.65)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(44, 0, 64, -1.1, 1.1); ctx.stroke();
    ctx.restore();
  }
  for (const bft of bloodFeet) {
    ctx.save(); ctx.translate(bft.x, bft.y); setGlow(ctx, '#ef4444', 24);
    const g = ctx.createLinearGradient(0, -180, 0, 42); g.addColorStop(0, '#450a0a'); g.addColorStop(0.6, '#991b1b'); g.addColorStop(1, '#ef4444');
    ctx.fillStyle = g; ctx.strokeStyle = '#fca5a5'; ctx.lineWidth = 4;
    ctx.fillRect(-44, -180, 88, 158); ctx.strokeRect(-44, -180, 88, 158);
    ctx.beginPath(); ctx.roundRect(-78, -22, 156, 56, 18); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  // v13: Đại Huyết Châm & Huyết Vũ Châm
  for (const bn of bloodNeedles) {
    const big = !!bn.pierceAll;
    ctx.save(); ctx.translate(bn.x, bn.y); ctx.rotate(Math.atan2(bn.vy, bn.vx)); setGlow(ctx, '#ef4444', big ? 28 : 18);
    ctx.fillStyle = big ? '#ef4444' : '#fca5a5';
    ctx.beginPath(); ctx.moveTo(big ? 78 : 36, 0); ctx.lineTo(big ? -58 : -28, big ? -13 : -5); ctx.lineTo(big ? -74 : -38, 0); ctx.lineTo(big ? -58 : -28, big ? 13 : 5); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = big ? '#fef2f2' : '#991b1b'; ctx.lineWidth = big ? 3 : 2; ctx.stroke(); ctx.restore();
  }
  for (const brn of bloodRainNeedles) {
    ctx.save(); ctx.translate(brn.x, brn.y); ctx.rotate(Math.atan2(brn.vy, brn.vx)); setGlow(ctx, '#dc2626', 10);
    ctx.fillStyle = '#fca5a5'; ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(-14, -2.6); ctx.lineTo(-18, 0); ctx.lineTo(-14, 2.6); ctx.closePath(); ctx.fill(); ctx.restore();
  }

  // v13: Đoạt Giới Môn (2 cổng cắt bộ phận)
  for (const ps of portalSevers) {
    const a = clamp(ps.life / ps.maxLife, 0, 1);
    ctx.save(); ctx.globalAlpha = a; ctx.translate(ps.x, ps.y); setGlow(ctx, '#38bdf8', 22);
    ctx.strokeStyle = '#7dd3fc'; ctx.lineWidth = 6 * a;
    ctx.beginPath(); ctx.ellipse(0, 0, 48 * a, 14 * a, ps.ang || 0.3, 0, 6.283); ctx.stroke();
    ctx.fillStyle = '#020617'; ctx.fill(); ctx.restore();
  }

  // v13: Phán Quyết Cuối Cùng (máy chém ánh sáng vàng)
  for (const gu of guillotines) {
    const p = 1 - gu.life / gu.maxLife;
    const dropP = clamp(p * 2.8, 0, 1);
    const bladeY = CEIL + dropP * (FLOOR - CEIL - 24);
    const topY = CEIL - 20;
    ctx.save();
    setGlow(ctx, '#fde047', 28);
    ctx.fillStyle = `rgba(254,240,138,${0.14 * (1 - p * 0.5)})`;
    ctx.fillRect(gu.x - 86, topY, 172, FLOOR - topY);
    ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 8;
    ctx.strokeRect(gu.x - 86, topY, 172, FLOOR - topY);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(gu.x - 98, topY, 196, 18);
    ctx.fillStyle = '#fef9c3'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(gu.x - 80, bladeY - 128);
    ctx.lineTo(gu.x + 80, bladeY - 128);
    ctx.lineTo(gu.x + 80, bladeY - 22);
    ctx.lineTo(gu.x - 80, bladeY + 26);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  // v13: Quái Vật Vực Thẳm (hàm răng khổng lồ toàn sân)
  for (const am of abyssMaws) {
    const p = clamp(1 - am.life / am.maxLife, 0, 1);
    const aw = WALL_R - WALL_L, ah = FLOOR - CEIL, cx = (WALL_L + WALL_R) * 0.5;

    // 1) Trồi từ dưới sàn lên (0 -> 0.24)  2) Giữ chữ V (0.24 -> 0.40)  3) Khép V -> || (0.40 -> 0.58)  4) Chìm xuống sàn (0.58 -> 1)
    let sinkY = 0;
    if (p < 0.24) sinkY = (1 - p / 0.24) * (ah + 30);
    else if (p > 0.58) sinkY = ((p - 0.58) / 0.42) * (ah + 45);

    const closeT = p < 0.40 ? 0 : (p < 0.58 ? (p - 0.40) / 0.18 : 1);
    const smoothClose = closeT * closeT * (3 - 2 * closeT);

    const teethCount = 6;
    const jawH = ah - 18;
    const topY = CEIL + 18 + sinkY;
    const botY = FLOOR + sinkY;

    ctx.save();
    ctx.beginPath();
    ctx.rect(WALL_L, CEIL, aw, ah);
    ctx.clip();

    for (const side of [-1, 1]) {
      // Mở: chữ V (trên rộng gần tường, dưới hẹp gần tâm) -> Đóng: || (trên và dưới đều ép sát tâm)
      const topX = cx + side * ((aw * 0.44) * (1 - smoothClose) + 22 * smoothClose);
      const botX = cx + side * (95 * (1 - smoothClose) + 22 * smoothClose);
      const jawThick = 155;

      // Thân hàm tím đen
      const jg = ctx.createLinearGradient(topX + side * jawThick, 0, topX, 0);
      jg.addColorStop(0, 'rgba(15,3,28,.96)');
      jg.addColorStop(1, 'rgba(88,28,135,.90)');
      ctx.fillStyle = jg;
      ctx.beginPath();
      ctx.moveTo(topX + side * jawThick, topY);
      ctx.lineTo(topX, topY);
      ctx.lineTo(botX, botY);
      ctx.lineTo(botX + side * jawThick, botY);
      ctx.closePath();
      ctx.fill();

      // Viền miệng tím neon
      ctx.strokeStyle = '#d946ef';
      setGlow(ctx, '#a855f7', 16);
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(topX, topY);
      ctx.lineTo(botX, botY);
      ctx.stroke();
      ctx.shadowBlur = 0;

      // Răng cưa xám bạc ngoạm vào trong
      ctx.fillStyle = '#e2e8f0';
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let k = 0; k < teethCount; k++) {
        const t1 = k / teethCount, t2 = (k + 0.5) / teethCount, t3 = (k + 1) / teethCount;
        const x1 = topX + (botX - topX) * t1, y1 = topY + jawH * t1;
        const xm = topX + (botX - topX) * t2 - side * (46 + k * 4);
        const ym = topY + jawH * t2;
        const x3 = topX + (botX - topX) * t3, y3 = topY + jawH * t3;
        ctx.moveTo(x1, y1);
        ctx.lineTo(xm, ym);
        ctx.lineTo(x3, y3);
      }
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  for (const pt of portals) {
    const a = clamp(pt.life / pt.maxLife, 0, 1);
    ctx.save(); ctx.globalAlpha = a; ctx.translate(pt.x, pt.y);
    setGlow(ctx, pt.kind === 'in' ? '#a855f7' : '#38bdf8', 22);
    const pg = ctx.createRadialGradient(0, 0, 4, 0, 0, pt.r);
    pg.addColorStop(0, '#020617'); pg.addColorStop(0.65, pt.kind === 'in' ? '#7e22ce' : '#0284c7'); pg.addColorStop(1, pt.kind === 'in' ? '#e879f9' : '#7dd3fc');
    ctx.fillStyle = pg; ctx.beginPath(); ctx.ellipse(0, 0, pt.r * 0.62, pt.r, 0, 0, 6.283); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
    ctx.rotate(simTime * (pt.kind === 'in' ? -7 : 7));
    ctx.beginPath(); ctx.ellipse(0, 0, pt.r * 0.62, pt.r, 0, 0, Math.PI * 1.4); ctx.stroke();
    ctx.restore();
  }

  for (const im of ironMaidens) {
    const p = clamp(1 - im.life / im.maxLife, 0, 1);
    const close = clamp(p * 3.2, 0, 1);
    ctx.save(); ctx.translate(im.x, im.y - 6);
    setGlow(ctx, '#94a3b8', 16);
    ctx.fillStyle = '#1e293b'; ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-30, -58); ctx.lineTo(30, -58); ctx.lineTo(38, -22); ctx.lineTo(28, 48); ctx.lineTo(-28, 48); ctx.lineTo(-38, -22); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#334155';
    ctx.fillRect(-34, -56, 34 * close, 102); ctx.fillRect(34 - 34 * close, -56, 34 * close, 102);
    ctx.fillStyle = '#ef4444';
    for (let sy = -40; sy <= 30; sy += 18) {
      ctx.beginPath(); ctx.moveTo(-34, sy - 4); ctx.lineTo(-10, sy); ctx.lineTo(-34, sy + 4); ctx.fill();
      ctx.beginPath(); ctx.moveTo(34, sy - 4); ctx.lineTo(10, sy); ctx.lineTo(34, sy + 4); ctx.fill();
    }
    ctx.restore();
  }

  for (const ex of excaliburs) {
    const p = 1 - ex.life / ex.maxLife;
    const al = clamp(1 - Math.max(0, p - 0.58) / 0.42, 0, 1);
    const swingP = clamp((p - 0.15) / 0.32, 0, 1);
    const ang = -1.55 + swingP * 1.62;
    ctx.save();
    ctx.translate(ex.x, FLOOR - 36);
    if (ex.facing === -1) ctx.scale(-1, 1);
    ctx.globalAlpha = al;
    setGlow(ctx, '#fef08a', 32);
    if (p > 0.15 && p < 0.78) {
      const fanA = clamp(1 - (p - 0.15) / 0.63, 0, 1);
      ctx.save();
      ctx.globalAlpha = al * fanA * 0.55;
      const fg = ctx.createRadialGradient(0, 0, 80, 0, 0, 760);
      fg.addColorStop(0, 'rgba(254,249,195,0)');
      fg.addColorStop(0.65, 'rgba(253,224,71,.65)');
      fg.addColorStop(1, 'rgba(255,255,255,.9)');
      ctx.fillStyle = fg;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 760, -1.55, ang); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    ctx.save();
    ctx.rotate(ang);
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(-36, -10, 40, 20);
    ctx.fillRect(0, -48, 18, 96);
    const bg = ctx.createLinearGradient(18, -32, 18, 32);
    bg.addColorStop(0, '#fde047'); bg.addColorStop(0.5, '#ffffff'); bg.addColorStop(1, '#fde047');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(18, -26); ctx.lineTo(740, -16); ctx.lineTo(820, 0); ctx.lineTo(740, 16); ctx.lineTo(18, 26);
    ctx.closePath(); ctx.fill();
    ctx.restore();
    if (p >= 0.42) {
      const gp = clamp((p - 0.42) / 0.58, 0, 1);
      const waveX = gp * 920;
      const wg = ctx.createLinearGradient(0, 36, waveX, -140);
      wg.addColorStop(0, 'rgba(254,240,138,.75)'); wg.addColorStop(1, 'rgba(254,240,138,0)');
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.moveTo(20, 36); ctx.lineTo(waveX, 36); ctx.lineTo(waveX - 60, -140 * (1 - gp * 0.5)); ctx.lineTo(20, -24);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  for (const br of dragonBreaths) {
    ctx.save(); ctx.globalAlpha = clamp(br.life * 1.4, 0, 0.85);
    ctx.fillStyle = br.elem === 'fire' ? (Math.random() < 0.5 ? '#f97316' : '#fde047') : (Math.random() < 0.5 ? '#bae6fd' : '#38bdf8');
    ctx.beginPath(); ctx.arc(br.x, br.y, br.r, 0, 6.283); ctx.fill(); ctx.restore();
  }
  for (const dr of dragons) dr.draw(ctx);
}

function drawPaperDoll(f, cx, cy) {
  const eaten = f.eatenParts || {};
  const pc = k => {
    if (eaten[k] || f.voidDead) return 'rgba(15,23,42,.35)';
    if (f.pixelTimer > 0) return '#7dd3fc';
    const p = f.parts[k];
    if (p.broken) return '#334155';
    if (f.dead && !f.unyieldingActive && !f.godWaiting && !f.trueGodWaiting && !f.evilWaiting && !f.bloodGodWaiting && !f.portalGodWaiting && !Registry.isWaitingRevive(f)) return '#334155';
    const r = p.hp / Math.max(1, p.max);
    return r > 0.75 ? '#4ade80' : (r > 0.5 ? '#fde047' : (r > 0.25 ? '#fb923c' : '#ef4444'));
  };
  const ac = k => {
    if (f.pixelTimer > 0 || eaten[k] || f.voidDead) return null;
    const a = f.armor[k];
    return a.id !== 'none' && a.dur > 0 && a.assembled ? AMAP[a.id].acc : null;
  };
  ctx.save(); ctx.translate(cx, cy); ctx.lineCap = 'round';
  const seg = (x1, y1, x2, y2, w, k) => {
    const o = ac(k);
    if (o) { ctx.strokeStyle = o; ctx.lineWidth = w + 2; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
    ctx.strokeStyle = pc(k); ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  };
  if (ac('head')) { ctx.fillStyle = ac('head'); ctx.beginPath(); ctx.arc(0, -11, 5.4, 0, 6.283); ctx.fill(); }
  ctx.fillStyle = pc('head'); ctx.beginPath(); ctx.arc(0, -11, 4, 0, 6.283); ctx.fill();
  seg(0, -6, 0, 5, 4, 'torso'); seg(-2, -5, -9, 3, 2.5, 'lArm'); seg(2, -5, 9, 3, 2.5, 'rArm'); seg(-1, 6, -5, 15, 2.5, 'lLeg'); seg(1, 6, 5, 15, 2.5, 'rLeg');
  ctx.restore();
}

function drawTopHUD() {
  const n = fighters.length, gap = 16, totalW = Math.min(1080, W - 120), bw = (totalW - gap * (n - 1)) / Math.max(1, n), sx = (W - totalW) / 2, top = 46;
  for (let i = 0; i < n; i++) {
    const f = fighters[i], bx = sx + i * (bw + gap);
    drawPaperDoll(f, bx + 11, top + 7);
    const barX = bx + 26, barW = bw - 26, mx = Math.max(1, f.totalMaxHp());

    ctx.fillStyle = 'rgba(15,23,42,.85)'; ctx.fillRect(barX, top, barW, 11);
    ctx.fillStyle = '#f8fafc'; ctx.fillRect(barX, top, barW * clamp(f.displayHp / mx, 0, 1), 11);
    ctx.fillStyle = f.trueGodActive ? '#fef9c3'
      : (f.portalGodActive ? '#38bdf8'
        : (f.bloodGodActive ? '#991b1b'
          : (f.godActive ? '#fef08a'
            : (f.werewolfActive ? '#ef4444'
              : (f.evilActive ? '#9333ea'
                : (f.demonKingActive ? '#a855f7'
                  : (f.isekaiActive ? '#38bdf8'
                    : (f.unyieldingActive ? '#dc2626'
                      : (f.demonActive ? '#ef4444' : (f.animeActive ? '#fbbf24' : f.color))))))))));
    ctx.fillRect(barX, top, barW * clamp(f.hp / mx, 0, 1), 11);

    if (f.bloodGodActive && f.blackBlood > 0) {
      const bbRef = Math.max(1, f.maxBlackBlood || f.blackBlood);
      ctx.save();
      ctx.strokeStyle = '#7f1d1d'; ctx.lineWidth = 4; ctx.strokeRect(barX - 2, top - 2, barW + 4, 15);
      ctx.strokeStyle = '#09090b'; ctx.lineWidth = 1.6; ctx.strokeRect(barX - 2, top - 2, barW * clamp(f.blackBlood / bbRef, 0, 1) + 4, 15);
      ctx.restore();
    }

    if (f.hasMpSkills) {
      ctx.fillStyle = 'rgba(15,23,42,.75)'; ctx.fillRect(barX, top + 13, barW, 4);
      ctx.fillStyle = '#c084fc'; ctx.fillRect(barX, top + 13, barW * clamp(f.mp / Math.max(1, f.baseStats.mp), 0, 1), 4);
    }
    ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 1; ctx.strokeRect(barX, top, barW, 11);
    // Draw HP first to reserve space for the title.
    const dispHp = f.unyieldingActive ? Math.round(f.hp) : Math.max(0, Math.round(f.hp));
    const hpTxt = f.bloodGodActive && f.blackBlood > 0
      ? `${dispHp}/${Math.round(mx)} (+${Math.round(f.blackBlood)}Đ)`
      : `${dispHp}/${Math.round(mx)}`;
    ctx.font = '700 11px system-ui,sans-serif';
    ctx.textAlign = 'right';
    ctx.fillStyle = f.bloodGodActive && f.blackBlood > 0 ? '#fca5a5' : (f.hp < 0 ? '#fca5a5' : '#94a3b8');
    ctx.fillText(hpTxt, barX + barW, top - 4);
    const hpW = ctx.measureText(hpTxt).width;

    const priTags = [];
    const subTags = [];
    if (f.weakPointReady) priTags.push('🎯');
    else if (f.defyStacks > 0) priTags.push(`⚔(${f.defyStacks}/5)`);
    if (f.trueGodActive) priTags.push('☀️');
    if (f.portalGodActive) priTags.push('🌀');
    if (f.bloodGodActive) priTags.push('🩸');
    if (f.godActive) priTags.push('✨');
    if (f.evilActive) priTags.push('👿');
    if (f.demonKingActive) priTags.push('😈');
    if (f.werewolfActive) priTags.push('🐺');
    if (f.unyieldingActive) priTags.push('🔥');
    if (f.demonActive) priTags.push('👹');
    if (f.animeActive) priTags.push('★');
    if (f.isekaiActive) priTags.push('⚔');
    if (f.skills.has('king')) priTags.push('👑');
    if (f.geniusBonus > 0) priTags.push(`🧠+${Math.round(f.geniusBonus * 100)}%`);
    if (f.chairBuffMult > 1) priTags.push('☕');

    const rawPluginTags = (Registry.runGetHUDTags(f) || '').trim();
    if (rawPluginTags) {
      for (const tk of rawPluginTags.split(/\s+/)) {
        if (!tk) continue;
        if (/[(×★📓⏪🧟☣]/.test(tk)) priTags.push(tk);
        else subTags.push(tk);
      }
    }
    if (f.skills.has('manSpider')) subTags.push('🕷');
    if (f.skills.has('assassin')) subTags.push('🗡');
    if (f.hasJetpack()) subTags.push('🚀');
    if (f.skills.has('plantMan')) subTags.push('🌿');
    if (f.ironManCount() >= 4) subTags.push('🦾');
    if (f.hasCloak()) subTags.push('👻');
    if (f.pixelTimer > 0) subTags.push('👾');
    if (f.voidDead) subTags.push('💀');
    if (f.wetTimer > 0) subTags.push('💧');

    const maxTitleW = Math.max(0, barW - hpW - 8);
    let titleStr = f.name;
    if (ctx.measureText(titleStr).width > maxTitleW) {
      while (titleStr.length > 0 && ctx.measureText(titleStr + '...').width > maxTitleW) {
        titleStr = titleStr.slice(0, -1);
      }
      titleStr = ctx.measureText(titleStr + '...').width <= maxTitleW ? titleStr + '...' : '';
    } else {
      const allTags = [...priTags, ...subTags];
      for (let ti = 0; ti < allTags.length; ti++) {
        const next = titleStr + ' ' + allTags[ti];
        const needDots = ti < allTags.length - 1;
        const testW = ctx.measureText(needDots ? next + '...' : next).width;
        if (testW > maxTitleW) {
          if (ctx.measureText(titleStr + '...').width <= maxTitleW) titleStr += '...';
          break;
        }
        titleStr = next;
      }
    }
    ctx.textAlign = 'left';
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText(titleStr, barX, top - 4);

    const myPets = [
      ...dragons.filter(d => d.owner === f).map(d => ({ name: d.name, icon: '🐉', hp: d.hp, maxHp: d.maxHp, displayHp: d.displayHp, col: d.elem === 'fire' ? '#ef4444' : '#38bdf8', stroke: d.elem === 'fire' ? '#fca5a5' : '#e0f2fe' })),
      ...Registry.getActivePets().filter(p => p.owner === f).map(p => ({ name: p.name, icon: p.icon || '🐾', hp: p.hp, maxHp: p.maxHp, displayHp: p.displayHp || p.hp, col: p.barColor || '#fbbf24', stroke: p.barStroke || '#fef08a' })),
    ];
    myPets.forEach((p, pi) => {
      const dy = top + (f.hasMpSkills ? 21 : 16) + pi * 20;
      ctx.fillStyle = 'rgba(15,23,42,.88)'; ctx.fillRect(barX, dy, barW, 8);
      ctx.fillStyle = '#f8fafc'; ctx.fillRect(barX, dy, barW * clamp(p.displayHp / Math.max(1, p.maxHp), 0, 1), 8);
      ctx.fillStyle = p.col; ctx.fillRect(barX, dy, barW * clamp(p.hp / Math.max(1, p.maxHp), 0, 1), 8);
      ctx.strokeStyle = p.stroke; ctx.lineWidth = 1; ctx.strokeRect(barX, dy, barW, 8);
      ctx.font = '700 9.5px system-ui,sans-serif'; ctx.fillStyle = p.stroke; ctx.textAlign = 'left';
      ctx.fillText(`${p.icon} ${p.name}`, barX, dy + 17);
      ctx.textAlign = 'right'; ctx.fillText(`${Math.max(0, Math.ceil(p.hp))}/${Math.round(p.maxHp)}`, barX + barW, dy + 17);
    });
  }
  const bossPet = Registry.getActivePets().find(p => p.isBoss && !p.dead);
  if (bossPet) {
    const bw = 560, bh = 16, bx = (W - bw) * 0.5, by = 92;
    ctx.save();
    ctx.fillStyle = 'rgba(15,23,42,.9)'; ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = '#f8fafc'; ctx.fillRect(bx, by, bw * clamp(bossPet.displayHp / bossPet.maxHp, 0, 1), bh);
    const pCol = bossPet.invulnTimer > 0 ? '#fef08a' : (bossPet.phase === 1 ? '#9333ea' : (bossPet.phase === 2 ? '#d946ef' : '#ef4444'));
    ctx.fillStyle = pCol; ctx.fillRect(bx, by, bw * clamp(bossPet.hp / bossPet.maxHp, 0, 1), bh);
    ctx.strokeStyle = bossPet.invulnTimer > 0 ? '#fde047' : '#e879f9'; ctx.lineWidth = 2; ctx.strokeRect(bx, by, bw, bh);
    ctx.font = '800 12px system-ui,sans-serif'; ctx.fillStyle = '#f5d0fe'; ctx.textAlign = 'left';
    const phTxt = bossPet.phase === 3 ? 'PHASE CUỐI' : `PHASE ${bossPet.phase}/3`;
    ctx.fillText(`🥚 ${bossPet.name.toUpperCase()} — ${phTxt}${bossPet.invulnTimer > 0 ? ' [BẤT TỬ]' : ''}`, bx, by - 5);
    ctx.textAlign = 'right';
    ctx.fillText(`${Math.ceil(bossPet.hp)} / ${bossPet.maxHp}`, bx + bw, by - 5);
    ctx.restore();
  }
  if (winnerText) {
    ctx.save(); ctx.textAlign = 'center'; ctx.font = '900 62px system-ui,sans-serif';
    setGlow(ctx, winnerColor, 26); ctx.fillStyle = '#fff';
    ctx.fillText(winnerText, W / 2, H / 2 - 86); ctx.restore();

    const sorted = [...fighters].sort((a, b) => (b.matchStats.dmgDealt + b.matchStats.kills * 200) - (a.matchStats.dmgDealt + a.matchStats.kills * 200));
    const pw = 660, ph = 54 + sorted.length * 30, px = (W - pw) / 2, py = H / 2 - 52;
    ctx.save();
    ctx.fillStyle = 'rgba(7,12,24,.90)'; ctx.strokeStyle = 'rgba(254,240,138,.45)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(px, py, pw, ph, 12); ctx.fill(); ctx.stroke();
    ctx.font = '800 12px system-ui,sans-serif'; ctx.fillStyle = '#fde047'; ctx.textAlign = 'left';
    ctx.fillText('🏆 BẢNG THỐNG KÊ MVP', px + 18, py + 24);
    ctx.fillStyle = '#94a3b8'; ctx.font = '700 11px system-ui,sans-serif';
    ctx.fillText('ĐẤU SĨ', px + 18, py + 44);
    ctx.fillText('DAME GÂY', px + 210, py + 44);
    ctx.fillText('HẠ', px + 315, py + 44);
    ctx.fillText('CRIT', px + 370, py + 44);
    ctx.fillText('NÉ', px + 435, py + 44);
    ctx.fillText('PHÁ GIÁP', px + 495, py + 44);
    ctx.fillText('GÃY CHI', px + 580, py + 44);
    sorted.forEach((f, idx) => {
      const ry = py + 70 + idx * 30;
      const st = f.matchStats;
      if (idx === 0) { ctx.fillStyle = 'rgba(250,204,21,.12)'; ctx.fillRect(px + 8, ry - 17, pw - 16, 24); }
      ctx.font = idx === 0 ? '800 12px system-ui,sans-serif' : '600 12px system-ui,sans-serif';
      ctx.fillStyle = idx === 0 ? '#fef08a' : f.color;
      ctx.fillText((idx === 0 ? '⭐ ' : '') + f.name, px + 18, ry);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillText(Math.round(st.dmgDealt).toLocaleString(), px + 210, ry);
      ctx.fillText(String(st.kills), px + 315, ry);
      ctx.fillText(String(st.crits), px + 370, ry);
      ctx.fillText(String(st.dodges), px + 435, ry);
      ctx.fillText(String(st.armorBreaks), px + 495, ry);
      ctx.fillText(String(st.limbsBroken), px + 580, ry);
    });
    ctx.restore();
  }
}

function drawArena() {
  if (!isWideMap) {
  if (!_arenaBgCache) {
    _arenaBgCache = makeCacheCanvas(W, H);
    const bctx = _arenaBgCache.getContext('2d');
    const g = bctx.createRadialGradient(W / 2, H * 0.42, 60, W / 2, H / 2, 760);
    if (isGravityRoom) { g.addColorStop(0, '#172554'); g.addColorStop(1, '#020617'); }
    else if (isVoidMap) { g.addColorStop(0, '#1e1b4b'); g.addColorStop(1, '#030308'); }
    else if (isLavaMap) { g.addColorStop(0, '#331414'); g.addColorStop(1, '#080c13'); }
    else { g.addColorStop(0, '#162033'); g.addColorStop(1, '#080c13'); }
    _arenaBgGradient = g;
    bctx.fillStyle = g; bctx.fillRect(0, 0, W, H);
    if (isVoidMap) {
      const vg = bctx.createLinearGradient(0, FLOOR - 20, 0, H);
      vg.addColorStop(0, 'rgba(88,28,135,0)'); vg.addColorStop(1, 'rgba(88,28,135,.55)');
      bctx.fillStyle = vg; bctx.fillRect(0, FLOOR - 20, W, H - FLOOR + 20);
    }
    bctx.strokeStyle = 'rgba(148,163,184,.05)'; bctx.lineWidth = 1; bctx.beginPath();
    for (let x = WALL_L; x <= WALL_R; x += 48) { bctx.moveTo(x, CEIL); bctx.lineTo(x, FLOOR); }
    for (let y = CEIL; y <= FLOOR; y += 48) { bctx.moveTo(WALL_L, y); bctx.lineTo(WALL_R, y); }
    bctx.stroke();
  }
  // Phủ nền ra hai bên ngoài vùng ảnh đệm của sân.
  ctx.fillStyle = _arenaBgGradient; ctx.fillRect(-400, 0, W + 800, H);
  ctx.drawImage(_arenaBgCache, 0, 0);

  } else {
    if (!_wideBgGradient) {
      _wideBgGradient = ctx.createRadialGradient(W / 2, (CEIL + FLOOR) * 0.45, 60, W / 2, (CEIL + FLOOR) * 0.5, 1800);
      _wideBgGradient.addColorStop(0, isBossMap ? '#1e1030' : '#162033');
      _wideBgGradient.addColorStop(1, '#080c13');
    }
    ctx.fillStyle = _wideBgGradient;
    ctx.fillRect(WALL_L - 600, CEIL - 400, WALL_R - WALL_L + 1200, FLOOR - CEIL + 800);
    ctx.strokeStyle = 'rgba(148,163,184,.05)'; ctx.lineWidth = 1; ctx.beginPath();
    for (let x = WALL_L; x <= WALL_R; x += 48) { ctx.moveTo(x, CEIL); ctx.lineTo(x, FLOOR); }
    for (let y = CEIL; y <= FLOOR; y += 48) { ctx.moveTo(WALL_L, y); ctx.lineTo(WALL_R, y); }
    ctx.stroke();
  }

  const hasCityProps = isWideMap && wideProps.lamps && wideProps.lamps.length > 0;
  if (hasCityProps) {
    const sky = ctx.createLinearGradient(0, CEIL, 0, FLOOR);
    sky.addColorStop(0, '#02050c');
    sky.addColorStop(0.65, '#070e1c');
    sky.addColorStop(1, '#0d1629');
    ctx.fillStyle = sky;
    ctx.fillRect(WALL_L - 400, CEIL, (WALL_R - WALL_L) + 800, FLOOR - CEIL);
    if (wideProps.buildings) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.58)';
      for (const b of wideProps.buildings) ctx.fillRect(b.x, FLOOR - b.h, b.w, b.h);
    }
    if (wideProps.lamps) {
      for (const lp of wideProps.lamps) {
        const flick = lp.flicker && Math.sin(simTime * 27 + lp.x) > 0.88 ? 0.35 : 1;
        const topY = FLOOR - lp.h;
        ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(lp.x, FLOOR); ctx.lineTo(lp.x, topY + 12); ctx.stroke();
        ctx.strokeStyle = '#334155'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(lp.x - 16, topY); ctx.lineTo(lp.x + 16, topY); ctx.stroke();
        const rgb = lp.col === '#fde68a' ? '254,240,138' : '125,211,252';
        ctx.save();
        ctx.globalAlpha = flick;
        const cg = ctx.createLinearGradient(lp.x, topY, lp.x, FLOOR);
        cg.addColorStop(0, `rgba(${rgb},0.34)`);
        cg.addColorStop(0.55, `rgba(${rgb},0.10)`);
        cg.addColorStop(1, `rgba(${rgb},0.02)`);
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.moveTo(lp.x - 14, topY + 4); ctx.lineTo(lp.x + 14, topY + 4);
        ctx.lineTo(lp.x + 135, FLOOR); ctx.lineTo(lp.x - 135, FLOOR);
        ctx.closePath(); ctx.fill();
        const fg = ctx.createRadialGradient(lp.x, FLOOR - 2, 8, lp.x, FLOOR - 2, 130);
        fg.addColorStop(0, `rgba(${rgb},0.28)`); fg.addColorStop(1, `rgba(${rgb},0)`);
        ctx.fillStyle = fg;
        ctx.beginPath(); ctx.ellipse(lp.x, FLOOR - 2, 130, 18, 0, 0, 6.283); ctx.fill();
        const bg = ctx.createRadialGradient(lp.x, topY + 4, 2, lp.x, topY + 4, 34);
        bg.addColorStop(0, '#ffffff'); bg.addColorStop(0.35, `rgba(${rgb},0.65)`); bg.addColorStop(1, `rgba(${rgb},0)`);
        ctx.fillStyle = bg;
        ctx.beginPath(); ctx.arc(lp.x, topY + 4, 34, 0, 6.283); ctx.fill();
        ctx.restore();
      }
    }
    for (const wx of [WALL_L - 18, WALL_R - 18]) {
      ctx.fillStyle = '#1e293b'; ctx.strokeStyle = '#475569'; ctx.lineWidth = 2;
      ctx.fillRect(wx, CEIL, 36, FLOOR - CEIL); ctx.strokeRect(wx, CEIL, 36, FLOOR - CEIL);
    }
  }

  const bgOverridden = Registry.runDrawBackground(ctx);
  if (!bgOverridden) {
    const hasAvatarGod = fighters.some(f => f.godActive && !f.dead);
    const hasTrueGod = fighters.some(f => f.trueGodActive && !f.dead);
    const hasLight = hasAvatarGod || hasTrueGod;
    const doubleLight = hasAvatarGod && hasTrueGod;
    const hasDark = fighters.some(f => f.evilActive && !f.dead);
    const hasPortal = fighters.some(f => f.portalGodActive && !f.dead);
    const hasBlood = fighters.some(f => f.bloodGodActive && !f.dead);
    const godCount = (hasLight ? 1 : 0) + (hasDark ? 1 : 0) + (hasPortal ? 1 : 0) + (hasBlood ? 1 : 0);
    const ah = FLOOR - CEIL, aw = WALL_R - WALL_L;

    const colOf = (k, x, y, w, h) => {
      if (k === 'light') {
        const lg = ctx.createLinearGradient(x, y, x, y + h);
        lg.addColorStop(0, doubleLight ? 'rgba(254,249,195,.70)' : 'rgba(254,240,138,.46)');
        lg.addColorStop(1, doubleLight ? 'rgba(254,240,138,.36)' : 'rgba(254,240,138,.12)');
        ctx.fillStyle = lg;
      } else if (k === 'dark') {
        const dg = ctx.createLinearGradient(x, y, x, y + h);
        dg.addColorStop(0, 'rgba(26,10,48,.66)');
        dg.addColorStop(1, 'rgba(4,1,12,.90)');
        ctx.fillStyle = dg;
      } else if (k === 'portal') {
        const pg = ctx.createLinearGradient(x, y, x + w, y + h);
        pg.addColorStop(0, 'rgba(14,116,144,.48)');
        pg.addColorStop(1, 'rgba(30,27,75,.64)');
        ctx.fillStyle = pg;
      } else {
        ctx.fillStyle = 'rgba(127,29,29,.62)';
      }
      ctx.fillRect(x, y, w, h);
    };

    const drawBloodBand = (y, h) => {
      ctx.save();
      const bg = ctx.createLinearGradient(0, y, 0, y + h);
      bg.addColorStop(0, 'rgba(153,27,27,.84)');
      bg.addColorStop(0.5, 'rgba(69,10,10,.76)');
      bg.addColorStop(1, 'rgba(153,27,27,.84)');
      ctx.fillStyle = bg; ctx.fillRect(WALL_L, y, aw, h);
      ctx.strokeStyle = 'rgba(239,68,68,.62)'; ctx.lineWidth = 3;
      ctx.beginPath();
      for (let x = WALL_L; x <= WALL_R; x += 24) {
        const wy = y + Math.sin(x * 0.05 + simTime * 4) * 5;
        if (x === WALL_L) ctx.moveTo(x, wy); else ctx.lineTo(x, wy);
      }
      ctx.stroke();
      ctx.beginPath();
      for (let x = WALL_L; x <= WALL_R; x += 24) {
        const wy = y + h + Math.cos(x * 0.05 + simTime * 4) * 5;
        if (x === WALL_L) ctx.moveTo(x, wy); else ctx.lineTo(x, wy);
      }
      ctx.stroke();
      ctx.restore();
    };

    if (godCount === 4) {
      colOf('light', WALL_L, CEIL, aw / 2, ah / 2);
      colOf('portal', WALL_L + aw / 2, CEIL, aw / 2, ah / 2);
      colOf('blood', WALL_L, CEIL + ah / 2, aw / 2, ah / 2);
      colOf('dark', WALL_L + aw / 2, CEIL + ah / 2, aw / 2, ah / 2);
      ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(WALL_L + aw / 2, CEIL); ctx.lineTo(WALL_L + aw / 2, FLOOR);
      ctx.moveTo(WALL_L, CEIL + ah / 2); ctx.lineTo(WALL_R, CEIL + ah / 2);
      ctx.stroke(); ctx.restore();
    } else if (godCount === 3) {
      const t3 = ah / 3;
      if (hasLight && hasDark && hasPortal) {
        colOf('light', WALL_L, CEIL, aw, t3);
        colOf('portal', WALL_L, CEIL + t3, aw, t3);
        colOf('dark', WALL_L, CEIL + t3 * 2, aw, t3);
      } else if (hasLight && hasDark && hasBlood) {
        colOf('light', WALL_L, CEIL, aw, t3);
        drawBloodBand(CEIL + t3, t3);
        colOf('dark', WALL_L, CEIL + t3 * 2, aw, t3);
      } else if (hasDark && hasPortal && hasBlood) {
        colOf('portal', WALL_L, CEIL, aw, t3);
        drawBloodBand(CEIL + t3, t3);
        colOf('dark', WALL_L, CEIL + t3 * 2, aw, t3);
      } else if (hasLight && hasPortal && hasBlood) {
        colOf('light', WALL_L, CEIL, aw, t3);
        drawBloodBand(CEIL + t3, t3);
        colOf('portal', WALL_L, CEIL + t3 * 2, aw, t3);
      }
    } else if (godCount === 2) {
      if (hasLight && hasDark) {
        colOf('light', WALL_L, CEIL, aw, ah / 2);
        colOf('dark', WALL_L, CEIL + ah / 2, aw, ah / 2);
        ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.55)'; setGlow(ctx, '#c084fc', 14); ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.moveTo(WALL_L, CEIL + ah / 2);
        for (let x = WALL_L; x <= WALL_R; x += 36) ctx.lineTo(x, CEIL + ah / 2 + Math.sin(x * 0.04 + simTime * 8) * 4);
        ctx.stroke(); ctx.restore();
      } else if ((hasLight || hasDark) && hasPortal) {
        colOf(hasLight ? 'light' : 'dark', WALL_L, CEIL, aw, ah);
        const pg = ctx.createRadialGradient(W / 2, (CEIL + FLOOR) / 2, 16, W / 2, (CEIL + FLOOR) / 2, 230);
        pg.addColorStop(0, 'rgba(14,165,233,.78)'); pg.addColorStop(0.65, 'rgba(56,189,248,.38)'); pg.addColorStop(1, 'rgba(14,165,233,0)');
        ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(W / 2, (CEIL + FLOOR) / 2, 230, 0, 6.283); ctx.fill();
        ctx.save(); ctx.strokeStyle = 'rgba(125,211,252,.65)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(W / 2, (CEIL + FLOOR) / 2, 200 + Math.sin(simTime * 4) * 8, 0, 6.283); ctx.stroke(); ctx.restore();
      } else if (hasBlood) {
        const other = hasLight ? 'light' : (hasDark ? 'dark' : 'portal');
        const t3 = ah / 3;
        colOf(other, WALL_L, CEIL, aw, t3);
        drawBloodBand(CEIL + t3, t3);
        colOf(other, WALL_L, CEIL + t3 * 2, aw, t3);
      }
    } else if (godCount === 1) {
      if (hasBlood) {
        const bg = ctx.createRadialGradient(W / 2, H * 0.5, 80, W / 2, H * 0.5, 720);
        bg.addColorStop(0, 'rgba(85,10,16,.38)'); bg.addColorStop(1, 'rgba(12,2,4,.82)');
        ctx.fillStyle = bg; ctx.fillRect(WALL_L, CEIL, aw, ah);
      } else if (hasDark) {
        const dg = ctx.createRadialGradient(W / 2, H * 0.5, 80, W / 2, H * 0.5, 720);
        dg.addColorStop(0, 'rgba(30,10,55,.45)'); dg.addColorStop(1, 'rgba(2,1,8,.85)');
        ctx.fillStyle = dg; ctx.fillRect(WALL_L, CEIL, aw, ah);
      } else if (hasPortal) {
        const pg = ctx.createRadialGradient(W / 2, H * 0.5, 80, W / 2, H * 0.5, 720);
        pg.addColorStop(0, 'rgba(14,116,144,.32)'); pg.addColorStop(1, 'rgba(15,23,42,.72)');
        ctx.fillStyle = pg; ctx.fillRect(WALL_L, CEIL, aw, ah);
      } else {
        colOf('light', WALL_L, CEIL, aw, ah);
      }
    }
  }

  if (domains.length) {
    const cx = W / 2, cy = (CEIL + FLOOR) * 0.5;
    ctx.save();
    const bg = ctx.createRadialGradient(cx, cy, 60, cx, cy, 680);
    bg.addColorStop(0, 'rgba(14,165,233,.20)'); bg.addColorStop(0.55, 'rgba(30,58,138,.28)'); bg.addColorStop(1, 'rgba(15,23,42,.55)');
    ctx.fillStyle = bg; ctx.fillRect(WALL_L, CEIL, WALL_R - WALL_L, FLOOR - CEIL);
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(simTime * 0.22);
    ctx.strokeStyle = 'rgba(125,211,252,.28)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 260, 0, 6.283); ctx.stroke();
    ctx.setLineDash([18, 10]); ctx.beginPath(); ctx.arc(0, 0, 320, 0, 6.283); ctx.stroke(); ctx.setLineDash([]);
    ctx.lineWidth = 2; ctx.beginPath();
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, a2 = (i + 2) * Math.PI / 3; ctx.moveTo(Math.cos(a) * 260, Math.sin(a) * 260); ctx.lineTo(Math.cos(a2) * 260, Math.sin(a2) * 260); }
    ctx.stroke(); ctx.restore();
    ctx.fillStyle = 'rgba(186,230,253,.45)';
    for (let i = 0; i < 18; i++) {
      const mx = WALL_L + ((i * 97 + simTime * 22) % (WALL_R - WALL_L));
      const my = FLOOR - ((i * 63 + simTime * 46) % (FLOOR - CEIL));
      ctx.beginPath(); ctx.arc(mx, my, 2.5 + (i % 3), 0, 6.283); ctx.fill();
    }
    ctx.strokeStyle = '#38bdf8'; setGlow(ctx, '#38bdf8', 16); ctx.lineWidth = 5;
    ctx.strokeRect(WALL_L + 2, CEIL + 2, WALL_R - WALL_L - 4, FLOOR - CEIL - 4);
    ctx.restore();
  }

  for (const dc of decals) {
    ctx.save();
    if (dc.kind === 'blood') {
      ctx.fillStyle = 'rgba(153,27,27,.68)'; ctx.beginPath(); ctx.ellipse(dc.x, dc.y, dc.r, dc.r * 0.26, 0, 0, 6.283); ctx.fill();
      if (dc.drops) for (const d of dc.drops) { ctx.fillStyle = 'rgba(185,28,28,.62)'; ctx.beginPath(); ctx.ellipse(dc.x + d.ox, dc.y + d.oy, d.rx, d.ry, 0, 0, 6.283); ctx.fill(); }
    } else if (dc.kind === 'scorch') {
      ctx.fillStyle = 'rgba(234,88,12,.18)'; ctx.beginPath(); ctx.ellipse(dc.x, dc.y, dc.r, dc.r * 0.36, 0, 0, 6.283); ctx.fill();
      ctx.fillStyle = 'rgba(12,12,16,.78)'; ctx.beginPath(); ctx.ellipse(dc.x, dc.y, dc.r * 0.68, dc.r * 0.24, 0, 0, 6.283); ctx.fill();
    } else {
      ctx.strokeStyle = 'rgba(15,23,42,.9)'; ctx.lineWidth = 2.6; ctx.beginPath();
      const bs = dc.branches || [{ a: 0.4, l: dc.r, m: 0 }, { a: 2.4, l: dc.r, m: 0 }];
      for (const b of bs) { ctx.moveTo(dc.x, dc.y); ctx.lineTo(dc.x + Math.cos(b.a + b.m) * b.l * 0.5, dc.y + Math.sin(b.a + b.m) * b.l * 0.25); ctx.lineTo(dc.x + Math.cos(b.a) * b.l, dc.y + Math.sin(b.a) * b.l * 0.42); }
      ctx.stroke();
    }
    ctx.restore();
  }

  for (const fn of fans) {
    ctx.save(); ctx.fillStyle = 'rgba(56,189,248,.16)'; ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2;
    ctx.fillRect(fn.x, fn.y, fn.w, fn.h); ctx.strokeRect(fn.x, fn.y, fn.w, fn.h);
    if (fn.fy < -0.5) {
      ctx.strokeStyle = 'rgba(186,230,253,.24)';
      for (let k = 0; k < 5; k++) { const yy = FLOOR - ((simTime * 220 + k * 90) % 450); ctx.beginPath(); ctx.moveTo(fn.x + 20, yy); ctx.lineTo(fn.x + 20, yy - 40); ctx.moveTo(fn.x + fn.w - 20, yy); ctx.lineTo(fn.x + fn.w - 20, yy - 40); ctx.stroke(); }
    }
    ctx.restore();
  }

  if (CEIL < 0) {
    for (const p of platforms) {
      if (p.destroyed || p.lava || p.destructible) continue;
      ctx.fillStyle = '#0d1421';
      ctx.fillRect(p.x, p.y, p.w, p.h);
    }
  } else {
    if (!_arenaPlatCache) {
      const platOriginX = isWideMap ? WALL_L - 60 : 0;
      const platWidth = isWideMap ? WALL_R - WALL_L + 120 : W;
      _arenaPlatCache = makeCacheCanvas(platWidth, H);
      const pctx = _arenaPlatCache.getContext('2d');
      pctx.translate(-platOriginX, 0);
      for (const p of platforms) {
        if (p.destroyed || p.lava || p.destructible) continue;
        if (p.floor || p.wall || p.ceil) {
          if (p.indestructible) {
            pctx.fillStyle = '#1e293b'; pctx.fillRect(p.x, p.y, p.w, p.h); pctx.strokeStyle = '#fbbf24'; pctx.lineWidth = 2; pctx.strokeRect(p.x, p.y, p.w, p.h);
          } else { pctx.fillStyle = '#0d1421'; pctx.fillRect(p.x, p.y, p.w, p.h); }
        } else {
          pctx.fillStyle = '#1e293b'; pctx.fillRect(p.x, p.y, p.w, p.h);
          pctx.strokeStyle = 'rgba(148,163,184,.38)'; pctx.lineWidth = 2; pctx.strokeRect(p.x, p.y, p.w, p.h);
          pctx.fillStyle = p.pillar ? 'rgba(251,191,36,.3)' : 'rgba(56,189,248,.32)';
          pctx.fillRect(p.x, p.y, p.pillar ? 4 : p.w, p.pillar ? p.h : 3);
        }
      }
    }
    ctx.drawImage(_arenaPlatCache, isWideMap ? WALL_L - 60 : 0, 0);
  }

  for (const p of platforms) {
    if (p.destroyed) continue;
    if (p.lava) { ctx.fillStyle = '#ea580c'; ctx.fillRect(p.x, p.y, p.w, p.h); ctx.fillStyle = '#fde047'; ctx.fillRect(p.x, p.y, p.w, 4 + Math.sin(simTime * 6) * 2); }
    else if (p.destructible) {
      const ratio = clamp(p.hp / p.maxHp, 0, 1);
      if (p.floor || p.wall || p.ceil) {
        ctx.fillStyle = ratio > 0.5 ? '#334155' : (ratio > 0.25 ? '#7c2d12' : '#7f1d1d');
        ctx.fillRect(p.x, p.y, p.w, p.h); ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1.5; ctx.strokeRect(p.x, p.y, p.w, p.h);
        ctx.fillStyle = '#4ade80'; ctx.fillRect(p.x + 2, p.y + p.h - 4, (p.w - 4) * ratio, 3);
      } else {
        ctx.fillStyle = ratio > 0.5 ? '#475569' : '#7c2d12'; ctx.fillRect(p.x, p.y, p.w, p.h);
        ctx.strokeStyle = 'rgba(203,213,225,.5)'; ctx.lineWidth = 1.5; ctx.strokeRect(p.x, p.y, p.w, p.h);
        ctx.fillStyle = '#38bdf8'; ctx.fillRect(p.x + 2, p.y + p.h - 3, (p.w - 4) * ratio, 2.5);
      }
    }
  }

  if (windmill) {
    ctx.save(); ctx.translate(windmill.cx, windmill.cy); ctx.rotate(windmill.angle);
    for (let b = 0; b < windmill.count; b++) {
      ctx.rotate((Math.PI * 2) / windmill.count);
      ctx.fillStyle = '#78350f'; ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2;
      ctx.fillRect(0, -windmill.bladeW * 0.35, windmill.bladeLen, windmill.bladeW * 0.7);
      ctx.strokeRect(0, -windmill.bladeW * 0.35, windmill.bladeLen, windmill.bladeW * 0.7);
      ctx.fillStyle = 'rgba(254,243,199,.82)'; ctx.fillRect(55, windmill.bladeW * 0.35, windmill.bladeLen - 65, 22);
    }
    ctx.fillStyle = '#1e293b'; ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, 26, 0, 6.283); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  for (const dw of drawnWalls) {
    ctx.save(); ctx.fillStyle = '#fef9c3'; ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 3;
    ctx.fillRect(dw.x, dw.y, dw.w, dw.h); ctx.strokeRect(dw.x, dw.y, dw.w, dw.h);
    ctx.strokeStyle = 'rgba(71,85,105,.55)'; ctx.lineWidth = 1.5;
    for (let y = dw.y + 8; y < dw.y + dw.h - 6; y += 12) { ctx.beginPath(); ctx.moveTo(dw.x + 3, y); ctx.lineTo(dw.x + dw.w - 3, y + 6); ctx.stroke(); }
    ctx.restore();
  }

  for (const fc of floorCracks) {
    ctx.save(); ctx.strokeStyle = `rgba(251,191,36,${clamp(fc.life / 16, 0, 1)})`; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(fc.x, fc.y); ctx.lineTo(fc.x - 48, fc.y + 18); ctx.moveTo(fc.x, fc.y); ctx.lineTo(fc.x + 56, fc.y + 22); ctx.moveTo(fc.x, fc.y); ctx.lineTo(fc.x - 16, fc.y + 28); ctx.stroke(); ctx.restore();
  }

  if (musicBoxTimer > 0) {
    const cols = ['rgba(56,189,248,.16)', 'rgba(251,113,133,.16)', 'rgba(250,204,21,.16)'];
    for (let i = 0; i < 3; i++) {
      const sx = W * 0.2 + i * W * 0.3, tx = sx + Math.sin(simTime * 3.2 + i * 2.1) * 180;
      ctx.save(); ctx.fillStyle = cols[i];
      ctx.beginPath(); ctx.moveTo(sx - 25, CEIL); ctx.lineTo(sx + 25, CEIL); ctx.lineTo(tx + 120, FLOOR); ctx.lineTo(tx - 120, FLOOR); ctx.closePath(); ctx.fill(); ctx.restore();
    }
  }
  if (!isWindmillMap) { ctx.strokeStyle = 'rgba(148,163,184,.28)'; ctx.lineWidth = 2; ctx.strokeRect(WALL_L, CEIL, WALL_R - WALL_L, FLOOR - CEIL); }
}

function drawWorldFX() {
  for (const f of fighters) {
    if (f.dead || !(f.godActive || f.trueGodActive)) continue;
    const s = f.scale, cx = f.chest.x, cy = f.chest.y + 8 * s;
    ctx.save(); ctx.translate(cx, cy);
    ctx.save(); ctx.rotate(simTime * 0.6);
    for (let i = 0; i < 12; i++) {
      ctx.rotate(Math.PI / 6);
      const rg = ctx.createLinearGradient(0, 0, 150 * s, 0);
      rg.addColorStop(0, f.trueGodActive ? 'rgba(254,249,195,.48)' : 'rgba(254,240,138,.36)');
      rg.addColorStop(1, 'rgba(254,240,138,0)');
      ctx.fillStyle = rg; ctx.beginPath(); ctx.moveTo(0, -6 * s); ctx.lineTo(155 * s, -22 * s); ctx.lineTo(155 * s, 22 * s); ctx.lineTo(0, 6 * s); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    ctx.save(); ctx.rotate(-simTime * 0.9);
    ctx.strokeStyle = 'rgba(254,240,138,.78)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(0, 0, 58 * s, 0, 6.283); ctx.stroke();
    ctx.setLineDash([7, 6]); ctx.beginPath(); ctx.arc(0, 0, 68 * s, 0, 6.283); ctx.stroke(); ctx.setLineDash([]);
    ctx.restore(); ctx.restore();
  }

  if (truck) {
    ctx.save(); ctx.translate(truck.x, truck.y);
    if (truck.dir === -1) ctx.scale(-1, 1);
    const hg = ctx.createLinearGradient(96, 8, 290, 40);
    hg.addColorStop(0, 'rgba(254,240,138,.65)'); hg.addColorStop(1, 'rgba(254,240,138,0)');
    ctx.fillStyle = hg; ctx.beginPath(); ctx.moveTo(92, 4); ctx.lineTo(290, -22); ctx.lineTo(290, 46); ctx.lineTo(92, 22); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 3;
    for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(-108 - k * 22, -38 + k * 18); ctx.lineTo(-158 - k * 26, -38 + k * 18); ctx.stroke(); }
    ctx.fillStyle = '#f8fafc'; ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(-102, -56, 142, 82, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ef4444'; ctx.fillRect(-102, -24, 142, 10);
    ctx.font = '900 14px system-ui'; ctx.fillStyle = '#0f172a'; ctx.textAlign = 'center'; ctx.fillText('ISEKAI EXPRESS', -31, -32);
    ctx.fillStyle = '#dc2626'; ctx.beginPath(); ctx.roundRect(40, -28, 54, 54, [4, 14, 4, 4]); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#7dd3fc'; ctx.fillRect(54, -21, 32, 22); ctx.strokeRect(54, -21, 32, 22);
    ctx.fillStyle = '#cbd5e1'; ctx.fillRect(88, 18, 12, 10);
    ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.arc(92, 10, 7, 0, 6.283); ctx.fill();
    for (const wx of [-62, 62]) { ctx.fillStyle = '#090d16'; ctx.beginPath(); ctx.arc(wx, 32, 17, 0, 6.283); ctx.fill(); ctx.fillStyle = '#94a3b8'; ctx.beginPath(); ctx.arc(wx, 32, 8, 0, 6.283); ctx.fill(); }
    ctx.restore();
  }

  for (const sn of snakes) {
    const dir = Math.sign(sn.vx || 1); ctx.save(); ctx.lineCap = 'round';
    ctx.strokeStyle = '#14532d'; ctx.lineWidth = 8; ctx.beginPath();
    for (let k = 0; k < 6; k++) { const sx = sn.x - k * 6.5 * dir, sy = sn.y + Math.sin(sn.phase + k * 0.9) * 4; if (!k) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy); }
    ctx.stroke(); ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 4.5; ctx.stroke();
    ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(sn.x + dir * 2, sn.y - 2, 1.6, 0, 6.283); ctx.fill();
    ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(sn.x + dir * 4, sn.y); ctx.lineTo(sn.x + dir * 10, sn.y - 2 + Math.sin(simTime * 24) * 2);
    ctx.moveTo(sn.x + dir * 4, sn.y); ctx.lineTo(sn.x + dir * 10, sn.y + 2 + Math.sin(simTime * 24) * 2); ctx.stroke(); ctx.restore();
  }

  for (const sp of stonePillars) {
    const w = sp.w || 54, x = sp.x - w / 2, y = sp.y - sp.h; ctx.save();
    const pg = ctx.createLinearGradient(x, y, x + w, y); pg.addColorStop(0, '#94a3b8'); pg.addColorStop(0.5, '#475569'); pg.addColorStop(1, '#1e293b');
    ctx.fillStyle = pg; ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2.5;
    ctx.fillRect(x, y, w, sp.h); ctx.strokeRect(x, y, w, sp.h);
    ctx.fillStyle = '#fde047'; ctx.fillRect(x - 6, y, w + 12, 12); ctx.strokeRect(x - 6, y, w + 12, 12);
    ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 1.5;
    for (let by = y + 30; by < sp.y - 10; by += 28) { ctx.beginPath(); ctx.moveTo(x, by); ctx.lineTo(x + w, by); ctx.stroke(); }
    ctx.fillStyle = 'rgba(148,163,184,.45)'; ctx.beginPath(); ctx.ellipse(sp.x, sp.y - 2, w * 0.65, 7, 0, 0, 6.283); ctx.fill();
    ctx.restore();
  }
  for (const hb of healBeams) {
    const a = clamp(hb.life / hb.maxLife, 0, 1);
    ctx.save(); ctx.globalAlpha = a; ctx.lineCap = 'round';
    ctx.strokeStyle = '#22c55e'; ctx.lineWidth = 10 * a;
    ctx.beginPath(); ctx.moveTo(hb.x1, hb.y1); ctx.lineTo(hb.x2, hb.y2); ctx.stroke();
    ctx.strokeStyle = '#dcfce7'; ctx.lineWidth = 3.5 * a; ctx.stroke();
    ctx.restore();
  }

  for (const v of vines) {
    const tx = v.target.hip.x, ty = v.target.hip.y; ctx.save(); ctx.lineCap = 'round';
    for (const dir of [-1, 1]) {
      const mx = tx + dir * 24, my = (FLOOR + ty) * 0.5;
      ctx.strokeStyle = v.burning ? '#9a3412' : '#14532d'; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.moveTo(v.x + dir * 22, FLOOR); ctx.quadraticCurveTo(mx, my, tx, ty - 4); ctx.stroke();
      ctx.strokeStyle = v.burning ? '#fb923c' : '#22c55e'; ctx.lineWidth = 4; ctx.stroke();
      ctx.fillStyle = v.burning ? '#fde047' : '#86efac'; ctx.beginPath(); ctx.ellipse(mx, my, 8, 4, dir * 0.6, 0, 6.283); ctx.fill();
      ctx.strokeStyle = v.burning ? '#f97316' : '#16a34a'; ctx.lineWidth = 4.5; ctx.beginPath(); ctx.ellipse(tx, ty - 6 + dir * 10, 22, 7, dir * 0.25, 0, 6.283); ctx.stroke();
    }
    ctx.restore();
  }

  for (const ft of flytraps) {
    const sway = Math.sin(simTime * 6) * 5, hx = ft.x + sway, hy = FLOOR - 58; ctx.save();
    ctx.fillStyle = '#15803d'; ctx.beginPath(); ctx.ellipse(ft.x - 18, FLOOR - 6, 20, 7, -0.25, 0, 6.283); ctx.ellipse(ft.x + 18, FLOOR - 6, 20, 7, 0.25, 0, 6.283); ctx.fill();
    ctx.strokeStyle = '#15803d'; ctx.lineWidth = 11; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(ft.x, FLOOR); ctx.quadraticCurveTo(ft.x - sway * 1.2, FLOOR - 28, hx, hy); ctx.stroke();
    ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 4; ctx.stroke();
    const jaw = 0.28 + Math.abs(Math.sin(simTime * 10)) * 0.22; ctx.translate(hx, hy);
    ctx.fillStyle = '#991b1b'; ctx.beginPath(); ctx.arc(0, 0, 29, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#16a34a'; ctx.strokeStyle = '#14532d'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(0, 0, 30, -Math.PI + jaw, -jaw); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 30, jaw, Math.PI - jaw); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    for (let a = -20; a <= 20; a += 10) { ctx.beginPath(); ctx.moveTo(a - 3, -6); ctx.lineTo(a, 4); ctx.lineTo(a + 3, -6); ctx.fill(); ctx.beginPath(); ctx.moveTo(a - 3, 6); ctx.lineTo(a, -4); ctx.lineTo(a + 3, 6); ctx.fill(); }
    ctx.restore();
  }

  for (const kc of kingCannons) {
    ctx.save(); ctx.translate(kc.x, kc.y);
    ctx.strokeStyle = 'rgba(251,191,36,.85)'; ctx.fillStyle = 'rgba(251,191,36,.16)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(0, 0, 26, 0, 6.283); ctx.fill(); ctx.stroke();
    ctx.rotate(Math.atan2(kc.ty - kc.y, kc.tx - kc.x)); ctx.translate(-kc.recoil, 0);
    const bg = ctx.createLinearGradient(-16, -10, -16, 10); bg.addColorStop(0, '#475569'); bg.addColorStop(0.5, '#1e293b'); bg.addColorStop(1, '#090d16');
    ctx.fillStyle = bg; ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2;
    ctx.fillRect(-16, -10, 36, 20); ctx.strokeRect(-16, -10, 36, 20);
    ctx.fillStyle = '#f59e0b'; ctx.fillRect(-10, -11, 4, 22); ctx.fillRect(10, -11, 4, 22);
    if (kc.recoil > 4) { ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.ellipse(34, 0, 14, 9, 0, 0, 6.283); ctx.fill(); }
    ctx.restore();
  }

  for (const m of miniSoldiers) {
    ctx.save(); ctx.translate(m.x, m.y);
    const st = Math.sin(m.phase) * 4;
    ctx.fillStyle = '#991b1b'; ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(-m.facing * 14, -2); ctx.lineTo(-m.facing * 11, 8); ctx.lineTo(0, 2); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-2, 4); ctx.lineTo(-3 + st, 14); ctx.moveTo(2, 4); ctx.lineTo(3 - st, 14); ctx.stroke();
    ctx.fillStyle = m.owner.color; ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 1.4; ctx.fillRect(-5, -9, 10, 14); ctx.strokeRect(-5, -9, 10, 14);
    ctx.fillStyle = '#e2e8f0'; ctx.beginPath(); ctx.arc(0, -15, 6, 0, 6.283); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.ellipse(-m.facing * 3, -22, 5, 3, m.facing * -0.4, 0, 6.283); ctx.fill();
    ctx.save(); ctx.translate(m.facing * 5, -4); ctx.rotate(m.facing * (-0.4 + m.swing * 1.5));
    ctx.fillStyle = '#f8fafc'; ctx.fillRect(0, -2, 16, 3.5); ctx.fillStyle = '#fbbf24'; ctx.fillRect(0, -5, 3, 10); ctx.restore();
    ctx.fillStyle = '#1e293b'; ctx.strokeStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(-m.facing * 5, -2, 5, 0, 6.283); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#22c55e'; ctx.fillRect(-9, -30, 18 * (m.hp / m.maxHp), 3); ctx.restore();
  }

  for (const nt of nets) {
    ctx.save(); ctx.translate(nt.x, nt.y); ctx.rotate(nt.rot || 0); ctx.scale(1 + (nt.squash || 0), 1 - (nt.squash || 0));
    ctx.strokeStyle = nt.burning ? '#fb923c' : '#ca8a04'; ctx.lineWidth = 3.6;
    ctx.beginPath(); ctx.ellipse(0, 0, nt.r, nt.r * 0.65, 0, 0, 6.283); ctx.stroke();
    ctx.strokeStyle = nt.burning ? '#fde047' : '#fef9c3'; ctx.lineWidth = 1.6; ctx.beginPath();
    for (let i = -nt.r; i <= nt.r; i += 14) { const dy = Math.sqrt(Math.max(0, 1 - (i / nt.r) * (i / nt.r))) * nt.r * 0.65; ctx.moveTo(i, -dy); ctx.lineTo(i + 10, dy); ctx.moveTo(i, dy); ctx.lineTo(i + 10, -dy); }
    ctx.stroke();
    ctx.fillStyle = '#475569';
    for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; ctx.beginPath(); ctx.arc(Math.cos(a) * nt.r, Math.sin(a) * nt.r * 0.65, 4.5, 0, 6.283); ctx.fill(); }
    ctx.restore();
  }

  for (const hk of hooks) {
    const sx = hk.owner.rHand.x, sy = hk.owner.rHand.y;
    const tx = hk.state === 'pullEnemy' && hk.target ? hk.target.chest.x : (hk.state === 'pullSelf' ? hk.px : hk.x);
    const ty = hk.state === 'pullEnemy' && hk.target ? hk.target.chest.y : (hk.state === 'pullSelf' ? hk.py : hk.y);
    const len = Math.hypot(tx - sx, ty - sy) || 1;
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(Math.atan2(ty - sy, tx - sx));
    ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2;
    for (let d = 0; d < len - 10; d += 11) { ctx.beginPath(); ctx.ellipse(d + 5, 0, 5, 2.6, 0, 0, 6.283); ctx.stroke(); }
    ctx.translate(len, 0); ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(4, 0); ctx.moveTo(4, 0); ctx.lineTo(-4, -10); ctx.moveTo(4, 0); ctx.lineTo(-4, 10); ctx.stroke();
    ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(-2, 0, 3.2, 0, 6.283); ctx.fill(); ctx.restore();
  }

  if (musicBoxTimer > 0 && musicBoxOwner) {
    ctx.save();
    const bx = musicBoxOwner.hip.x + 26, by = Math.min(FLOOR - 12, getSurf(bx, musicBoxOwner.hip.y) - 12);
    const pulse = (simTime * 18) % 1;
    ctx.strokeStyle = `rgba(253,224,71,${1 - pulse})`; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(bx, by, 12 + pulse * 42, 0, 6.283); ctx.stroke();
    ctx.fillStyle = '#92400e'; ctx.strokeStyle = '#f59e0b'; ctx.lineWidth = 2;
    ctx.fillRect(bx - 14, by - 10, 28, 20); ctx.strokeRect(bx - 14, by - 10, 28, 20);
    ctx.fillStyle = '#fde047'; ctx.fillRect(bx - 14, by - 2, 28, 3);
    ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.moveTo(bx + 2, by - 10); ctx.lineTo(bx + 16, by - 22); ctx.lineTo(bx + 16, by - 6); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  for (const m of musicNotes) { ctx.save(); ctx.globalAlpha = clamp(m.life, 0, 1); ctx.font = `900 ${m.sz}px system-ui`; ctx.fillStyle = m.col; ctx.fillText(m.ch, m.x, m.y); ctx.restore(); }

  for (const fa of flyingArmor) {
    if (fa.delay > 0) continue;
    ctx.save(); ctx.translate(fa.x, fa.y); ctx.rotate(fa.rot);
    ctx.fillStyle = '#b91c1c'; ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(-13, -9, 26, 18, 4); ctx.fill(); ctx.stroke();
    if (fa.part === 'torso') { ctx.fillStyle = '#7dd3fc'; ctx.beginPath(); ctx.arc(0, 0, 4, 0, 6.283); ctx.fill(); }
    else { ctx.fillStyle = '#facc15'; ctx.fillRect(-5, -4, 10, 8); }
    ctx.restore();
  }

  for (const s of armorShards) { ctx.save(); ctx.globalAlpha = clamp(s.life, 0, 1); ctx.translate(s.x, s.y); ctx.rotate(s.rot); ctx.fillStyle = s.color; ctx.fillRect(-s.w / 2, -s.h / 2, s.w, s.h); ctx.restore(); }

  for (const sp of spikes) {
    if (sp.delay > 0) continue; ctx.save();
    if (sp.ice) { setGlow(ctx, '#38bdf8', 14); ctx.fillStyle = '#bae6fd'; ctx.strokeStyle = '#0284c7'; }
    else if (sp.plant) { ctx.fillStyle = '#15803d'; ctx.strokeStyle = '#4ade80'; }
    else { ctx.fillStyle = '#cbd5e1'; ctx.strokeStyle = '#475569'; }
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(sp.x - 16, sp.y); ctx.lineTo(sp.x, sp.y - sp.h); ctx.lineTo(sp.x + 16, sp.y); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  for (const gb of gunBarrages) {
    ctx.save();
    for (let k = 0; k < 10; k++) {
      const a = -Math.PI * 0.82 + k * 0.18, gx = gb.owner.chest.x - gb.owner.facing * 34 + Math.cos(a) * 46, gy = gb.owner.chest.y - 28 + Math.sin(a) * 54;
      const aim = Math.atan2(gb.target.chest.y - gy, gb.target.chest.x - gx);
      ctx.save(); ctx.translate(gx, gy); ctx.rotate(aim);
      ctx.fillStyle = '#1e293b'; ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 1.5;
      ctx.fillRect(-14, -5, 32, 9); ctx.strokeRect(-14, -5, 32, 9);
      ctx.fillRect(-4, 4, 6, 10); ctx.fillStyle = '#f97316'; ctx.fillRect(18, -3, 6, 5); ctx.restore();
    }
    ctx.restore();
  }

  for (const h of hazards) {
    ctx.save();
    if (h.kind === 'banana') {
      ctx.translate(h.x, h.y + 3);
      ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(0, 2, 10, 2, 0, 0, 6.283); ctx.fill();
      ctx.strokeStyle = '#facc15'; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, -10); ctx.quadraticCurveTo(-14, -6, -16, 2); ctx.moveTo(0, -10); ctx.quadraticCurveTo(14, -6, 16, 2); ctx.moveTo(0, -10); ctx.quadraticCurveTo(0, 0, 4, 3); ctx.stroke();
      ctx.strokeStyle = '#713f12'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(0, -15); ctx.stroke();
    } else if (h.kind === 'firePuddle') {
      setGlow(ctx, '#f97316', 14);
      ctx.fillStyle = 'rgba(234,88,12,.85)'; ctx.beginPath(); ctx.ellipse(h.x, h.y, 40, 8, 0, 0, 6.283); ctx.fill();
      for (let k = -24; k <= 24; k += 12) {
        const fh = 18 + Math.sin(simTime * 16 + k) * 9;
        ctx.fillStyle = Math.random() < 0.5 ? '#f97316' : '#fde047';
        ctx.beginPath(); ctx.moveTo(h.x + k - 8, h.y); ctx.lineTo(h.x + k, h.y - fh); ctx.lineTo(h.x + k + 8, h.y); ctx.closePath(); ctx.fill();
      }
    } else { ctx.fillStyle = 'rgba(163,230,53,.78)'; ctx.beginPath(); ctx.ellipse(h.x, h.y, 36, 6.5, 0, 0, 6.283); ctx.fill(); }
    ctx.restore();
  }

  for (const tn of tornadoes) {
    ctx.save();
    for (let k = 0; k < 11; k++) {
      const yy = tn.y - k * 34, rx = 18 + k * 9, off = Math.sin(simTime * 22 + k * 0.9) * 12;
      ctx.strokeStyle = tn.fire ? `rgba(251,146,60,${0.78 - k * 0.04})` : tn.ice ? `rgba(125,211,252,${0.78 - k * 0.04})` : `rgba(186,230,253,${0.68 - k * 0.045})`;
      ctx.lineWidth = 4.5 - k * 0.2; ctx.beginPath(); ctx.ellipse(tn.x + off, yy, rx, 8, 0, 0, 6.283); ctx.stroke();
    }
    ctx.fillStyle = tn.fire ? 'rgba(253,224,71,.78)' : tn.ice ? '#e0f2fe' : 'rgba(226,232,240,.68)';
    for (let i = 0; i < 6; i++) { const a = simTime * 10 + i * 1.05; ctx.fillRect(tn.x + Math.cos(a) * (35 + i * 5), tn.y - 48 - i * 44, 5.5, 5.5); }
    ctx.restore();
  }

  if (nukeBomb && nukeBomb.delay <= 0) { ctx.save(); ctx.translate(nukeBomb.x, nukeBomb.y); ctx.fillStyle = '#475569'; ctx.beginPath(); ctx.ellipse(0, 0, 22, 42, 0, 0, 6.283); ctx.fill(); ctx.fillStyle = '#ef4444'; ctx.fillRect(-16, -24, 32, 12); ctx.restore(); }
  for (const dw of droppedWeapons) { const w = WMAP[dw.id]; ctx.save(); ctx.translate(dw.x, dw.y); ctx.rotate(dw.rot || 0); setGlow(ctx, '#fde047', 10); ctx.fillStyle = w ? w.color : '#fde047'; ctx.fillRect(-13, -3.5, 26, 7); ctx.fillStyle = '#fff'; ctx.fillRect(7, -2, 6, 4); ctx.restore(); }
  for (const a of afterimages) { const p = a.pts; ctx.save(); ctx.globalAlpha = Math.min(0.18, a.alpha); ctx.strokeStyle = a.color; ctx.lineWidth = 4.5 * (a.scale || 1); ctx.lineCap = 'butt'; ctx.beginPath(); for (const [i, j] of [[0,1],[1,2],[1,3],[3,4],[1,5],[5,6],[0,7],[7,8],[0,9],[9,10]]) { ctx.moveTo(p[i].x, p[i].y); ctx.lineTo(p[j].x, p[j].y); } ctx.stroke(); ctx.fillStyle = a.color; ctx.beginPath(); ctx.arc(p[2].x, p[2].y, a.headR, 0, 6.283); ctx.fill(); ctx.restore(); }
  for (const bh of blackholes) { ctx.save(); const g = ctx.createRadialGradient(bh.x, bh.y, 10, bh.x, bh.y, 120); g.addColorStop(0, '#000'); g.addColorStop(0.5, 'rgba(168,85,247,.7)'); g.addColorStop(1, 'rgba(168,85,247,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(bh.x, bh.y, 120, 0, 6.283); ctx.fill(); ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(bh.x, bh.y, bh.r || 24, 0, 6.283); ctx.fill(); ctx.restore(); }
  for (const b of beams) { ctx.save(); ctx.globalAlpha = clamp(b.life / 0.36, 0, 1); ctx.lineCap = 'round'; ctx.strokeStyle = b.color; ctx.lineWidth = 32 * (b.life / 0.36); ctx.beginPath(); ctx.moveTo(b.x1, b.y1); ctx.lineTo(b.x2, b.y2); ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 12 * (b.life / 0.36); ctx.stroke(); ctx.restore(); }

  for (const l of lightnings) {
    const al = clamp(l.life / (l.divine ? 0.56 : 0.34), 0, 1); ctx.save(); ctx.globalAlpha = al;
    if (l.divine) {
      const pg = ctx.createLinearGradient(l.x - 48, 0, l.x + 48, 0);
      pg.addColorStop(0, 'rgba(254,240,138,0)'); pg.addColorStop(0.3, 'rgba(254,240,138,.45)');
      pg.addColorStop(0.5, 'rgba(255,255,255,.88)'); pg.addColorStop(0.7, 'rgba(254,240,138,.45)');
      pg.addColorStop(1, 'rgba(254,240,138,0)');
      ctx.fillStyle = pg; ctx.fillRect(l.x - 48, CEIL, 96, FLOOR - CEIL);
    }
    ctx.strokeStyle = l.divine ? '#fff' : '#fef08a'; setGlow(ctx, '#fde047', l.divine ? 20 : 10); ctx.lineWidth = l.divine ? 9 : 6;
    ctx.beginPath(); let y = CEIL; ctx.moveTo(l.x, y); while (y < FLOOR) { y += 42; ctx.lineTo(l.x + rand(-26, 26), y); }
    ctx.stroke(); ctx.restore();
  }

  for (const pr of projectiles) {
    ctx.save();
    if (gfxLevel >= 1 && pr.kind !== 'meteor' && pr.trail && pr.trail.length > 1) {
      ctx.strokeStyle = pr.kind === 'divineArrow' ? 'rgba(254,240,138,.75)' : (pr.kind === 'shrinkRay' ? 'rgba(232,121,249,.5)' : (pr.kind === 'darkOrb' ? 'rgba(168,85,247,.55)' : (pr.kind === 'dragonMeteor' ? (pr.elem === 'fire' ? 'rgba(249,115,22,.55)' : 'rgba(56,189,248,.55)') : (pr.kind === 'meteor' ? 'rgba(249,115,22,.48)' : (pr.big ? 'rgba(254,240,138,.5)' : 'rgba(203,213,225,.35)')))));
      ctx.lineWidth = pr.kind === 'meteor' || pr.kind === 'dragonMeteor' ? 24 : (pr.big ? 12 : (pr.kind === 'divineArrow' ? 10 : (pr.kind === 'shrinkRay' || pr.kind === 'darkOrb' ? 8 : 3)));
      ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(pr.trail[0].x, pr.trail[0].y); for (const pt of pr.trail) ctx.lineTo(pt.x, pt.y); ctx.stroke();
    }
    if (pr.kind === 'divineArrow') { drawGlowBlob(ctx, pr.x, pr.y, pr.r * 2.1, pr.isCritArrow ? '#f59e0b' : '#fef08a', 0.35); ctx.translate(pr.x, pr.y); ctx.rotate(Math.atan2(pr.vy, pr.vx)); ctx.fillStyle = pr.isCritArrow ? '#fde047' : '#fff'; ctx.fillRect(-26, -3, 46, 6); ctx.beginPath(); ctx.moveTo(28, 0); ctx.lineTo(14, -8); ctx.lineTo(14, 8); ctx.closePath(); ctx.fill(); }
    else if (pr.kind === 'darkOrb') { drawGlowBlob(ctx, pr.x, pr.y, pr.r * 2.1, '#9333ea', 0.35); ctx.fillStyle = '#090514'; ctx.strokeStyle = '#c084fc'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(pr.x, pr.y, pr.r, 0, 6.283); ctx.fill(); ctx.stroke(); }
    else if (pr.kind === 'dragonMeteor') { const c1 = pr.elem === 'fire' ? '#f97316' : '#38bdf8', c2 = pr.elem === 'fire' ? '#fde047' : '#e0f2fe'; drawGlowBlob(ctx, pr.x, pr.y, pr.r * 2.1, c1, 0.35); ctx.fillStyle = c1; ctx.beginPath(); ctx.arc(pr.x, pr.y, pr.r, 0, 6.283); ctx.fill(); ctx.fillStyle = c2; ctx.beginPath(); ctx.arc(pr.x, pr.y, pr.r * 0.55, 0, 6.283); ctx.fill(); }
    else if (pr.kind === 'dkWave') { ctx.translate(pr.x, pr.y); ctx.rotate(Math.atan2(pr.vy, pr.vx)); ctx.strokeStyle = '#9333ea'; setGlow(ctx, '#a855f7', 22); ctx.lineWidth = 18; ctx.beginPath(); ctx.arc(0, 0, pr.r, -1.3, 1.3); ctx.stroke(); ctx.strokeStyle = '#09090b'; ctx.lineWidth = 8; ctx.stroke(); }
    else if (pr.kind === 'meteor') {
      const a = Math.atan2(pr.vy, pr.vx);
      ctx.translate(pr.x, pr.y);
      ctx.save();
      ctx.rotate(a);
      const tg = ctx.createLinearGradient(-pr.r * 3.8, 0, pr.r * 0.4, 0);
      tg.addColorStop(0, 'rgba(234,88,12,0)');
      tg.addColorStop(0.5, 'rgba(249,115,22,0.75)');
      tg.addColorStop(1, 'rgba(254,240,138,0.95)');
      ctx.fillStyle = tg;
      ctx.beginPath();
      ctx.moveTo(0, -pr.r * 1.05);
      ctx.quadraticCurveTo(-pr.r * 2.2, -pr.r * 0.55, -pr.r * 4.0, Math.sin(simTime * 28) * 5);
      ctx.quadraticCurveTo(-pr.r * 2.2, pr.r * 0.55, 0, pr.r * 1.05);
      ctx.closePath(); ctx.fill();
      ctx.restore();
      ctx.rotate(simTime * 4.5 + pr.x * 0.05);
      setGlow(ctx, '#f97316', 18);
      ctx.fillStyle = '#292524'; ctx.strokeStyle = '#fb923c'; ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let k = 0; k < 9; k++) {
        const va = (k / 9) * Math.PI * 2, vr = pr.r * (k % 2 === 0 ? 1.08 : 0.82);
        if (k === 0) ctx.moveTo(Math.cos(va) * vr, Math.sin(va) * vr);
        else ctx.lineTo(Math.cos(va) * vr, Math.sin(va) * vr);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#fde047'; ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-pr.r * 0.5, -pr.r * 0.2); ctx.lineTo(0, pr.r * 0.1); ctx.lineTo(pr.r * 0.45, -pr.r * 0.35);
      ctx.moveTo(0, pr.r * 0.1); ctx.lineTo(pr.r * 0.2, pr.r * 0.55);
      ctx.stroke();
    }
    else if (pr.kind === 'fireball') {
      const a = Math.atan2(pr.vy, pr.vx), col = pr.color || '#f97316';
      ctx.translate(pr.x, pr.y); ctx.rotate(a);
      setGlow(ctx, col, 18);
      ctx.fillStyle = col === '#c084fc' ? '#9333ea' : '#ea580c';
      ctx.beginPath();
      ctx.moveTo(pr.r * 1.15, 0);
      ctx.quadraticCurveTo(pr.r * 0.3, -pr.r * 1.15, -pr.r * 2.2, Math.sin(simTime * 32) * 3.5);
      ctx.quadraticCurveTo(pr.r * 0.3, pr.r * 1.15, pr.r * 1.15, 0);
      ctx.fill();
      ctx.fillStyle = col === '#c084fc' ? '#e879f9' : '#fb923c';
      ctx.beginPath(); ctx.arc(0, 0, pr.r * 0.78, 0, 6.283); ctx.fill();
      ctx.fillStyle = col === '#c084fc' ? '#fdf4ff' : '#fef08a';
      ctx.beginPath(); ctx.arc(pr.r * 0.18, 0, pr.r * 0.42, 0, 6.283); ctx.fill();
    }
    else if (pr.kind === 'shuriken') { ctx.translate(pr.x, pr.y); ctx.rotate(pr.rot || 0); drawShurikenShape(ctx, pr.big ? 24 : 10, !!pr.big); }
    else if (pr.kind === 'godWeapon') { drawGlowBlob(ctx, pr.x, pr.y, pr.r * 2.1, '#fde047', 0.35); ctx.translate(pr.x, pr.y); ctx.rotate(pr.rot || 0); drawFallingWeaponShape(ctx, pr.sub || 'sword', 1.15); }
    else if (pr.kind === 'shrinkRay') { drawGlowBlob(ctx, pr.x, pr.y, pr.r * 2.1, '#e879f9', 0.35); ctx.fillStyle = '#f0abfc'; ctx.beginPath(); ctx.arc(pr.x, pr.y, 7.5, 0, 6.283); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(pr.x, pr.y, 11 + Math.sin(simTime * 25) * 2, 0, 6.283); ctx.stroke(); }
    else if (pr.kind === 'arrow') { ctx.translate(pr.x, pr.y); ctx.rotate(Math.atan2(pr.vy, pr.vx)); ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(8, 0); ctx.stroke(); }
    else if (pr.kind === 'slipper') { ctx.translate(pr.x, pr.y); ctx.rotate(pr.rot || 0); ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.ellipse(0, 0, 11, 6, 0, 0, 6.283); ctx.fill(); }
    else if (pr.kind === 'repulsor') { drawGlowBlob(ctx, pr.x, pr.y, pr.r * 2.1, '#38bdf8', 0.35); ctx.fillStyle = '#7dd3fc'; ctx.beginPath(); ctx.arc(pr.x, pr.y, 6.5, 0, 6.283); ctx.fill(); }
    else if (pr.kind === 'rocket') { ctx.translate(pr.x, pr.y); ctx.rotate(Math.atan2(pr.vy, pr.vx)); ctx.fillStyle = '#f97316'; ctx.fillRect(-12, -5, 22, 10); ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.arc(10, 0, 5, 0, 6.283); ctx.fill(); }
    else { ctx.fillStyle = pr.color; ctx.beginPath(); ctx.arc(pr.x, pr.y, pr.r, 0, 6.283); ctx.fill(); }
    ctx.restore();
  }

  drawV10Objects(ctx);
  Registry.runDrawWorld(ctx);
  for (const r of rings) { ctx.save(); ctx.globalAlpha = Math.max(0, r.life); ctx.strokeStyle = r.color; ctx.lineWidth = r.lineW * r.life; ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, 6.283); ctx.stroke(); ctx.restore(); }
  for (const p of particles) { ctx.save(); ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1); if (p.spark) { ctx.strokeStyle = p.color; ctx.lineWidth = p.size * 0.7; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 1.8, p.y - p.vy * 1.8); ctx.stroke(); } else { ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 6.283); ctx.fill(); } ctx.restore(); }
  for (const ft of floatingTexts) { ctx.save(); ctx.globalAlpha = clamp(ft.life * 1.2, 0, 1); ctx.font = `${ft.isPopup ? 900 : 800} ${ft.size}px system-ui,sans-serif`; ctx.textAlign = 'center'; ctx.strokeStyle = 'rgba(0,0,0,.75)'; ctx.lineWidth = 3; ctx.strokeText(ft.text, ft.x, ft.y); ctx.fillStyle = ft.color; ctx.fillText(ft.text, ft.x, ft.y); ctx.restore(); }
}

function drawCutsceneOverlay() {
  if (!focusCam) return;
  const t = clamp(1 - focusCam.timer / focusCam.maxTimer, 0, 1);
  if (Registry.runDrawCutscene(ctx, focusCam, t)) return;

  if (focusCam.type === 'trueGod') {
    ctx.save(); ctx.fillStyle = 'rgba(254,240,138,.28)'; ctx.fillRect(-1000, 0, W + 2000, H);
    ctx.restore();
  } else if (focusCam.type === 'judgment') {
    ctx.save(); ctx.fillStyle = 'rgba(254,240,138,.22)'; ctx.fillRect(-1000, 0, W + 2000, H);
    ctx.restore();
  } else if (focusCam.type === 'portalSever') {
    ctx.save(); ctx.fillStyle = 'rgba(8,24,48,.48)'; ctx.fillRect(-1000, 0, W + 2000, H);
    if (focusCam.cuts) {
      for (const c of focusCam.cuts) {
        if (!c.target || c.target.dead) continue;
        const anc = c.target.partAnchor(c.part);
        ctx.save(); ctx.translate(anc.x, anc.y); setGlow(ctx, '#38bdf8', 18);
        ctx.strokeStyle = '#7dd3fc'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.ellipse(0, 0, 52 * (1 - t * 0.65), 14, 0.25, 0, 6.283); ctx.stroke();
       ctx.restore();
      }
    }
    ctx.restore();
  } else if (focusCam.type === 'evilAbyss') {
    ctx.save(); ctx.fillStyle = 'rgba(18,4,32,.52)'; ctx.fillRect(-1000, 0, W + 2000, H);
    ctx.restore();
  } else if (focusCam.type === 'portalGod') {
    ctx.save(); ctx.fillStyle = 'rgba(8,24,48,.48)'; ctx.fillRect(-1000, 0, W + 2000, H);
    ctx.restore();
  } else if (focusCam.type === 'bloodGod') {
    ctx.save(); ctx.fillStyle = 'rgba(42,4,10,.45)'; ctx.fillRect(-1000, 0, W + 2000, H);
    ctx.restore();
  } else if (focusCam.type === 'werewolf') {
    ctx.save();
    ctx.fillStyle = 'rgba(24,6,10,.34)'; ctx.fillRect(-1000, 0, W + 2000, H);
    ctx.fillStyle = 'rgba(239,68,68,.25)'; ctx.beginPath(); ctx.arc(W * 0.82, H * 0.22, 68, 0, 6.283); ctx.fill();
    ctx.restore();
  } else if (focusCam.type === 'assassin50') {
    ctx.save(); ctx.fillStyle = 'rgba(15,6,30,.42)'; ctx.fillRect(-1000, 0, W + 2000, H);
    ctx.restore();
  } else if (focusCam.type === 'domainIntro') {
    const cx = W / 2, cy = H * 0.42;
    ctx.save(); ctx.fillStyle = 'rgba(6,18,42,.52)'; ctx.fillRect(-1000, 0, W + 2000, H);
    ctx.translate(cx, cy); ctx.rotate(simTime * 2.2);
    ctx.strokeStyle = '#38bdf8'; setGlow(ctx, '#38bdf8', 24); ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(0, 0, 80 + t * 240, 0, 6.283); ctx.stroke();
    ctx.setLineDash([16, 10]); ctx.beginPath(); ctx.arc(0, 0, 110 + t * 320, 0, 6.283); ctx.stroke(); ctx.setLineDash([]);
    ctx.restore();
  } else if (focusCam.type === 'lifeButton') {
    const f = focusCam.fighter, shk = Math.sin(simTime * 40) * 3;
    ctx.save(); ctx.fillStyle = 'rgba(10,4,10,.62)'; ctx.fillRect(-1000, 0, W + 2000, H);
    const fx = W / 2 - 40, fy = H / 2 - 20;
    ctx.fillStyle = f.color; ctx.beginPath(); ctx.arc(fx, fy, 78, 0, 6.283); ctx.fill();
    ctx.strokeStyle = f.accent; ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(fx - 72, fy - 18); ctx.lineTo(fx + 72, fy - 18); ctx.stroke();
    ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(fx + 28, fy + 10, 12, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.ellipse(fx - 36, fy - 10 + (simTime * 40) % 45, 7, 13, 0, 0, 6.283); ctx.fill();
    const bx = W / 2 + 88, by = H / 2 + 48 - (t < 0.5 ? (0.5 - t) * 140 : 0);
    ctx.fillStyle = '#475569'; ctx.fillRect(bx - 42 + shk, by + 10, 84, 24);
    ctx.fillStyle = '#ef4444'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(bx + shk, by + (t > 0.65 ? 10 : 0), 32, 20, 0, 0, 6.283); ctx.fill(); ctx.stroke();
    ctx.restore();
  } else if (focusCam.type === 'dragonCall') {
    const isFire = focusCam.elem === 'fire';
    ctx.save();
    if (t >= 0.42) {
      const st = clamp((t - 0.42) / 0.58, 0, 1);
      const sx = focusCam.skyDir === -1 ? (W + 160 - st * (W + 320)) : (-160 + st * (W + 320)), sy = H * 0.25 + Math.sin(st * 8) * 14;
      ctx.fillStyle = isFire ? 'rgba(69,10,10,.32)' : 'rgba(12,74,110,.32)'; ctx.fillRect(-1000, 0, W + 2000, H);
      ctx.save(); ctx.translate(sx, sy); if (focusCam.skyDir === -1) ctx.scale(-1, 1);
      const sg = ctx.createLinearGradient(-220, 0, 80, 0);
      sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(1, isFire ? 'rgba(251,146,60,.85)' : 'rgba(125,211,252,.85)');
      ctx.fillStyle = sg; ctx.fillRect(-220, -14, 280, 28);
      ctx.fillStyle = isFire ? '#7f1d1d' : '#cbd5e1'; ctx.strokeStyle = isFire ? '#f97316' : '#38bdf8'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-60, 0); ctx.lineTo(40, -10); ctx.lineTo(70, -2); ctx.lineTo(40, 10); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-10, -4); ctx.lineTo(-45, -72); ctx.lineTo(18, -22); ctx.closePath(); ctx.fill(); ctx.stroke();
     ctx.restore();
    }
    ctx.restore();
  } else if (focusCam.type === 'isekai') {
    const f = focusCam.fighter; ctx.save();
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#090d2e'); sky.addColorStop(0.52, '#1e2968'); sky.addColorStop(1, '#312e81');
    ctx.fillStyle = sky; ctx.fillRect(-1000, 0, W + 2000, H);
    for (let i = 0; i < 42; i++) {
      const sx = (i * 197 + 43) % W, sy = (i * 89 + 21) % (H * 0.72);
      ctx.fillStyle = `rgba(255,255,255,${0.4 + 0.6 * Math.abs(Math.sin(simTime * 3 + i))})`;
      ctx.beginPath(); ctx.arc(sx, sy, 1 + (i % 3) * 0.8, 0, 6.283); ctx.fill();
    }
    ctx.fillStyle = '#fef3c7'; setGlow(ctx, '#fde047', 28); ctx.beginPath(); ctx.arc(W * 0.82, H * 0.22, 46, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#bae6fd'; setGlow(ctx, '#38bdf8', 18); ctx.beginPath(); ctx.arc(W * 0.74, H * 0.16, 18, 0, 6.283); ctx.fill();
    ctx.shadowBlur = 0;

    const gy = H * 0.70;
    const isl = ctx.createLinearGradient(W / 2 - 340, gy, W / 2 + 340, gy);
    isl.addColorStop(0, 'rgba(56,189,248,0)'); isl.addColorStop(0.2, '#1e3a5f');
    isl.addColorStop(0.5, '#e0f2fe'); isl.addColorStop(0.8, '#1e3a5f'); isl.addColorStop(1, 'rgba(56,189,248,0)');
    ctx.fillStyle = isl; ctx.beginPath(); ctx.ellipse(W / 2, gy, 340, 34, 0, 0, 6.283); ctx.fill();

    ctx.save(); ctx.translate(W / 2, gy); ctx.scale(1, 0.28); ctx.rotate(simTime * 0.8);
    ctx.strokeStyle = 'rgba(254,240,138,.82)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 0, 210, 0, 6.283); ctx.stroke();
    ctx.setLineDash([18, 12]); ctx.beginPath(); ctx.arc(0, 0, 250, 0, 6.283); ctx.stroke(); ctx.setLineDash([]); ctx.restore();

    const ray = ctx.createLinearGradient(W * 0.38, 0, W * 0.38, gy);
    ray.addColorStop(0, 'rgba(254,240,138,.36)'); ray.addColorStop(1, 'rgba(254,240,138,0)');
    ctx.fillStyle = ray; ctx.beginPath(); ctx.moveTo(W * 0.31, 0); ctx.lineTo(W * 0.45, 0); ctx.lineTo(W * 0.56, gy); ctx.lineTo(W * 0.20, gy); ctx.closePath(); ctx.fill();

    const gx = W * 0.38, gs = 1.45, bob = Math.sin(simTime * 3) * 5;
    drawWings(ctx, gx, gy - 110 * gs + bob, 1.05, false);
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.fillStyle = '#f8fafc'; ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(gx - 12 * gs, gy - 82 * gs + bob); ctx.lineTo(gx + 12 * gs, gy - 82 * gs + bob);
    ctx.lineTo(gx + 28 * gs, gy - 10 * gs + bob); ctx.lineTo(gx - 28 * gs, gy - 10 * gs + bob); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 7 * gs;
    ctx.beginPath(); ctx.moveTo(gx, gy - 76 * gs + bob); ctx.lineTo(gx + 38 * gs, gy - 62 * gs + bob);
    ctx.moveTo(gx, gy - 76 * gs + bob); ctx.lineTo(gx - 26 * gs, gy - 54 * gs + bob); ctx.stroke();
    ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 4 * gs;
    ctx.beginPath(); ctx.moveTo(gx - 28 * gs, gy - 6 * gs + bob); ctx.lineTo(gx - 24 * gs, gy - 108 * gs + bob); ctx.stroke();
    ctx.fillStyle = '#7dd3fc'; setGlow(ctx, '#38bdf8', 16);
    ctx.beginPath(); ctx.arc(gx - 24 * gs, gy - 112 * gs + bob, 7 * gs, 0, 6.283); ctx.fill(); ctx.shadowBlur = 0;
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(gx, gy - 98 * gs + bob, 14 * gs, 0, 6.283); ctx.fill();
    ctx.strokeStyle = '#fef08a'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.ellipse(gx, gy - 118 * gs + bob, 22 * gs, 6 * gs, 0, 0, 6.283); ctx.stroke(); ctx.restore();

    const mx = W * 0.62, ms = 1.35, equipped = t >= 0.52, absorbP = clamp((t - 0.48) / 0.38, 0, 1);
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (equipped) {
      const cw = 32 + absorbP * 34;
      ctx.fillStyle = '#dc2626'; ctx.strokeStyle = '#fde047'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(mx, gy - 84 * ms);
      ctx.lineTo(mx + cw * ms, gy - 12 * ms + Math.sin(simTime * 12) * 8);
      ctx.lineTo(mx + 14 * ms, gy - 6 * ms); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    if (t > 0.42) {
      const ag = ctx.createRadialGradient(mx, gy - 65 * ms, 10, mx, gy - 65 * ms, 95 + absorbP * 70);
      ag.addColorStop(0, `rgba(254,240,138,${0.28 + absorbP * 0.45})`);
      ag.addColorStop(0.6, `rgba(56,189,248,${0.18 + absorbP * 0.25})`);
      ag.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = ag; ctx.beginPath(); ctx.arc(mx, gy - 65 * ms, 95 + absorbP * 70, 0, 6.283); ctx.fill();
    }
    ctx.strokeStyle = f.color; ctx.lineWidth = 9 * ms;
    ctx.beginPath();
    ctx.moveTo(mx, gy - 46 * ms); ctx.lineTo(mx - 12 * ms, gy); ctx.moveTo(mx, gy - 46 * ms); ctx.lineTo(mx + 12 * ms, gy);
    ctx.moveTo(mx, gy - 46 * ms); ctx.lineTo(mx, gy - 82 * ms);
    ctx.moveTo(mx, gy - 76 * ms); ctx.lineTo(mx - (equipped ? 30 : 22) * ms, gy - (equipped ? 70 : 58) * ms);
    ctx.moveTo(mx, gy - 76 * ms); ctx.lineTo(mx + 20 * ms, gy - 54 * ms); ctx.stroke();
    ctx.fillStyle = f.color; ctx.beginPath(); ctx.arc(mx, gy - 98 * ms, 14 * ms, 0, 6.283); ctx.fill();
    ctx.strokeStyle = f.accent; ctx.lineWidth = 4 * ms;
    ctx.beginPath(); ctx.moveTo(mx - 13 * ms, gy - 101 * ms); ctx.lineTo(mx + 13 * ms, gy - 101 * ms); ctx.stroke(); ctx.restore();

    const tr = clamp((t - 0.15) / 0.38, 0, 1);
    const swX = tr < 1 ? (gx + 55 + (mx - gx - 95) * tr) : (mx - 36 * ms), swY = tr < 1 ? (gy - 115 - Math.sin(tr * Math.PI) * 55) : (gy - 74 * ms);
    ctx.save(); ctx.translate(swX, swY); ctx.rotate(equipped ? -1.15 : (-0.3 + tr * 0.5)); setGlow(ctx, '#fde047', 24);
    ctx.fillStyle = '#fef9c3'; ctx.beginPath(); ctx.moveTo(-6, -12); ctx.lineTo(6, -12); ctx.lineTo(4, -84); ctx.lineTo(0, -104); ctx.lineTo(-4, -84); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f59e0b'; ctx.fillRect(-24, -12, 48, 8); ctx.fillRect(-4, -4, 8, 22); ctx.restore();
    if (!equipped && tr > 0) {
      const cx2 = gx + 55 + (mx - gx - 55) * tr, cy2 = gy - 72 - Math.sin(tr * Math.PI) * 28;
      ctx.save(); ctx.fillStyle = '#dc2626'; ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.ellipse(cx2, cy2, 22, 12, Math.sin(simTime * 8) * 0.2, 0, 6.283); ctx.fill(); ctx.stroke(); ctx.restore();
    }
    if (t > 0.30) {
      const tx = mx, ty = gy - 70 * ms;
      for (let i = 0; i < 26; i++) {
        const phase = (simTime * 1.4 + i * 0.17) % 1, ang = i * 2.39996 + simTime * 0.8, r = (280 + (i % 4) * 55) * (1 - phase);
        const ox = tx + Math.cos(ang) * r, oy = ty + Math.sin(ang) * r * 0.72, col = i % 3 === 0 ? '#fef08a' : (i % 3 === 1 ? '#7dd3fc' : '#ffffff');
        ctx.save(); ctx.globalAlpha = Math.sin(phase * Math.PI); ctx.strokeStyle = col; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ox + Math.cos(ang) * 24, oy + Math.sin(ang) * 18); ctx.stroke();
        ctx.fillStyle = col; setGlow(ctx, col, 12); ctx.beginPath(); ctx.arc(ox, oy, 4.5, 0, 6.283); ctx.fill(); ctx.restore();
      }
    }
    if (t < 0.12) { ctx.fillStyle = `rgba(255,255,255,${1 - t / 0.12})`; ctx.fillRect(-1000, 0, W + 2000, H); }
    else if (t > 0.88) { ctx.fillStyle = `rgba(255,255,255,${(t - 0.88) / 0.12})`; ctx.fillRect(-1000, 0, W + 2000, H); }
    ctx.restore();
  }
}
