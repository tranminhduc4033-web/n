'use strict';

const VFX = (() => {
  let fighterStates = new WeakMap();
  let effects = [];
  let nextId = 1;
  let iceAgeUntil = 0;

  const now = () => typeof simTime === 'number' ? simTime : 0;
  const quality = () => typeof gfxLevel === 'number' ? gfxLevel : 2;
  const glowDisabled = () => typeof ModeManager !== 'undefined' && ModeManager.shouldDisableGlow();
  const livingPoint = p => p && Number.isFinite(p.x) && Number.isFinite(p.y);
  const alphaColor = (color, alpha) => {
    const m = /^#([0-9a-f]{6})$/i.exec(color || '');
    if (!m) return color;
    const n = parseInt(m[1], 16);
    return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${alpha})`;
  };

  function add(type, data, life) {
    if (quality() === 0) return null;
    const effect = { id: nextId++, type, data: data || {}, born: now(), life };
    effects.push(effect);
    if (effects.length > 140) effects.splice(0, effects.length - 140);
    if (type === 'iceAge') iceAgeUntil = effect.born + 2.5;
    return effect;
  }

  function skill(name, data) {
    const d = data || {};
    if (name === 'blink' || name === 'dashSlash') return add(name, d, 0.14);
    if (name === 'swap') return add(name, d, 0.22);
    if (name === 'stealWeapon' || name === 'stealArmor') return add('steal', d, 0.18);
    if (name === 'erase') return add('erase', d, 0.2);
    if (name === 'heal') return add('heal', d, 0.42);
    if (name === 'taunt') return add('taunt', d, 0.26);
    if (name === 'reflection') return add('reflection', d, 0.16);
    if (name === 'wallBreaker') return add('wallBreaker', d, 0.8);
    if (name === 'iceAge') return add('iceAge', d, 2.5);
    return null;
  }

  function line(ctx, color, width, draw, alpha) {
    ctx.save();
    ctx.lineCap = 'butt';
    ctx.lineJoin = 'bevel';
    ctx.globalAlpha *= alpha === undefined ? 1 : alpha;
    if (!glowDisabled()) {
      ctx.strokeStyle = alphaColor(color, 0.14);
      ctx.lineWidth = Math.min(2.5, width * 1.55);
      draw();
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    draw();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.min(1.8, Math.max(1.1, width * 0.34));
    ctx.globalAlpha *= 0.68;
    draw();
    ctx.restore();
  }

  function blob(ctx, x, y, radius, color, alpha) {
    if (quality() >= 2 && !glowDisabled() && typeof drawGlowBlob === 'function') {
      drawGlowBlob(ctx, x, y, radius, color, alpha);
    }
  }

  function strokePoints(ctx, pts, color, width, alpha) {
    if (!pts || pts.length < 2) return;
    line(ctx, color, width, () => {
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length - 1; i++) {
        const midX = (pts[i].x + pts[i + 1].x) * 0.5;
        const midY = (pts[i].y + pts[i + 1].y) * 0.5;
        ctx.quadraticCurveTo(pts[i].x, pts[i].y, midX, midY);
      }
      const last = pts[pts.length - 1];
      ctx.lineTo(last.x, last.y);
      ctx.stroke();
    }, alpha);
  }

  function ribbonPolygon(pts, width) {
    if (!pts || pts.length < 2) return [];
    const left = [], right = [];
    for (let i = 0; i < pts.length; i++) {
      const prev = pts[Math.max(0, i - 1)], next = pts[Math.min(pts.length - 1, i + 1)];
      const dx = next.x - prev.x, dy = next.y - prev.y, len = Math.hypot(dx, dy) || 1;
      const taper = Math.sin(Math.PI * i / (pts.length - 1));
      const half = 0.15 + Math.max(0, width * 0.5 - 0.15) * taper;
      const nx = -dy / len, ny = dx / len;
      left.push({ x: pts[i].x + nx * half, y: pts[i].y + ny * half });
      right.push({ x: pts[i].x - nx * half, y: pts[i].y - ny * half });
    }
    return left.concat(right.reverse());
  }

  function fillRibbon(ctx, pts, color, width, alpha) {
    const polygon = ribbonPolygon(pts, width);
    if (polygon.length < 4) return;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(polygon[0].x, polygon[0].y);
    for (let i = 1; i < polygon.length; i++) ctx.lineTo(polygon[i].x, polygon[i].y);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawStar(ctx, x, y, radius, color, rotation, alpha) {
    const points = [];
    for (let i = 0; i < 8; i++) {
      const a = rotation + i * Math.PI / 4;
      const r = i % 2 ? radius * 0.18 : radius;
      points.push({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r });
    }
    points.push(points[0]);
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.fillStyle = alphaColor(color, 0.1);
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let i = 0; i < points.length - 1; i++) ctx.lineTo(points[i].x, points[i].y);
    ctx.closePath();
    ctx.fill();
    strokePoints(ctx, points, color, Math.min(2.5, Math.max(1.2, radius * 0.12)), 1);
    ctx.restore();
  }

  function drawSlashTrail(ctx, f, st, time) {
    const active = f.isAttackActive && f.isAttackActive();
    let tip = null;
    const kick = active && ['kick', 'spinKick', 'dropKick', 'trip', 'wallAmbush'].includes(f.attackType);
    let limbKey = null;
    if (kick) {
      limbKey = f.canUse('rLeg') ? 'rFoot' : 'lFoot';
      tip = f[limbKey];
    } else if (active && f.getWeaponTip) tip = f.getWeaponTip();
    if (!tip && active) tip = f[f.canUse('rArm') ? 'rHand' : 'lHand'];
    if (active && livingPoint(tip)) {
      const last = st.trail[st.trail.length - 1];
      if (!last || time - st.sampleTime >= 0.022) {
        const distance = last ? Math.hypot(tip.x - last.x, tip.y - last.y) : Infinity;
        if (!last || distance >= 4) {
          if (last && distance > 50 * (f.scale || 1)) st.trail.length = 0;
          st.trail.push({ x: tip.x, y: tip.y, t: time });
        }
        st.sampleTime = time;
      }
    } else if (time - st.sampleTime > 0.14) st.trail.length = 0;

    st.trail = st.trail.filter(p => time - p.t < 0.14);
    if (quality() < 2 || st.trail.length < 2) return;
    const colors = {
      holySword: '#fef08a', divineSpear: '#fde68a', scythe: '#c084fc',
      destroyScythe: '#a855f7', silverSword: '#cbd5e1', thorHammer: '#38bdf8',
      hammer: '#fbbf24', bloodSpear: '#ef4444'
    };
    const color = colors[f.weaponId] || (f.attackType === 'divinePierce' ? '#fde047' : (f.accent || '#e2e8f0'));
    const pts = st.trail.map(p => ({ x: p.x, y: p.y }));
    const s = f.scale || 1;
    if (!glowDisabled()) fillRibbon(ctx, pts, alphaColor(color, 0.16), Math.min(9, 8 * Math.min(s, 1.1)), 1);
    fillRibbon(ctx, pts, '#ffffff', Math.min(1.8, 1.5 * Math.min(s, 1.1)), 0.68);
  }

  function drawBrokenAndShock(ctx, f, t) {
    for (const pk of PART_KEYS) {
      const part = f.parts && f.parts[pk];
      if (!part) continue;
      if (part.paralyze > 0) {
        const p = f.partAnchor(pk);
        const s = f.scale || 1, flicker = 0.45 + 0.55 * Math.sin(t * 48 + pk.length);
        strokePoints(ctx, [
          { x: p.x - 8 * s, y: p.y - 9 * s }, { x: p.x + 1 * s, y: p.y - 2 * s },
          { x: p.x - 4 * s, y: p.y + 2 * s }, { x: p.x + 8 * s, y: p.y + 9 * s }
        ], '#7dd3fc', 1.4 * s, flicker);
      }
    }
    if (f.shockTimer > 0 && f.links) {
      const links = f.links;
      const count = quality() >= 3 ? links.length : Math.min(5, links.length);
      for (let i = 0; i < count; i++) {
        const a = links[i][0], b = links[i][1], dx = b.x - a.x, dy = b.y - a.y;
        const n = Math.hypot(dx, dy) || 1, ox = -dy / n, oy = dx / n;
        const q = Math.sin(t * 56 + i * 2) * 4;
        strokePoints(ctx, [
          { x: a.x + dx * 0.25, y: a.y + dy * 0.25 },
          { x: a.x + dx * 0.5 + ox * q, y: a.y + dy * 0.5 + oy * q },
          { x: a.x + dx * 0.75 - ox * q, y: a.y + dy * 0.75 - oy * q },
          { x: b.x, y: b.y }
        ], '#38bdf8', 1.3 * (f.scale || 1), 0.62);
      }
    }
  }

  function drawStates(ctx, f, t) {
    const s = f.scale || 1, hx = f.head.x, hy = f.head.y, cx = f.chest.x, cy = f.chest.y;
    if (f.stun > 0) {
      const r = 16 * s;
      for (let i = 0; i < 3; i++) {
        const a = -Math.PI / 2 + t * 5 + i * Math.PI * 2 / 3;
        drawStar(ctx, hx + Math.cos(a) * r, hy - f.head.r - 8 * s + Math.sin(a) * 3, 3 * s, '#fde047', t * 2, 0.68);
      }
    }
    if (f.state === 'BLOCK' && f.stateTimer > 0) {
      ctx.save(); ctx.translate(f.rHand.x, f.rHand.y); ctx.rotate(f.facing < 0 ? Math.PI : 0);
      ctx.strokeStyle = alphaColor('#38bdf8', 0.5); ctx.lineWidth = 1.5 * s;
      ctx.beginPath(); ctx.arc(0, 0, 15 * s, -1.15, 1.15); ctx.stroke(); ctx.restore();
    }
    if (f.defyParryTimer > 0) {
      const x = f.rHand.x, y = f.rHand.y, r = (9 + Math.sin(t * 30) * 1.2) * s;
      line(ctx, '#fde047', 1.8 * s, () => {
        ctx.beginPath(); ctx.moveTo(x - r, y - r); ctx.lineTo(x + r, y + r);
        ctx.moveTo(x + r, y - r); ctx.lineTo(x - r, y + r); ctx.stroke();
      }, 0.88);
      ctx.save(); ctx.strokeStyle = alphaColor('#fef08a', 0.46); ctx.lineWidth = 1.2 * s;
      ctx.beginPath(); ctx.arc(x, y, r + 4 * s, t * 7, t * 7 + Math.PI * 1.3); ctx.stroke(); ctx.restore();
    }
    if (f.absoluteStunTimer > 0) {
      ctx.save();
      ctx.translate(cx, cy + 10 * s); ctx.rotate(-t * 1.7);
      ctx.strokeStyle = alphaColor('#a855f7', 0.6); ctx.lineWidth = 1.5 * s;
      ctx.setLineDash([5 * s, 4 * s]); ctx.beginPath(); ctx.ellipse(0, 0, 20 * s, 28 * s, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]); ctx.strokeStyle = alphaColor('#ef4444', 0.55); ctx.lineWidth = 1.2 * s;
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3, x = Math.cos(a) * 20 * s, y = Math.sin(a) * 28 * s;
        ctx.beginPath(); ctx.ellipse(x, y, 2.5 * s, 4 * s, a, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();
    }
    if (f.burnTimer > 0) {
      for (let i = 0; i < 3; i++) {
        const x = cx + (i - 1) * 8 * s, y = cy + 11 * s + Math.sin(t * 18 + i) * 2 * s;
        line(ctx, '#f97316', 1.8 * s, () => {
          ctx.beginPath(); ctx.moveTo(x, y + 7 * s);
          ctx.quadraticCurveTo(x - 4 * s, y - 1 * s, x + Math.sin(t * 16 + i) * 2 * s, y - 8 * s);
          ctx.quadraticCurveTo(x + 5 * s, y - 1 * s, x, y + 7 * s); ctx.stroke();
        }, 0.62);
        line(ctx, '#fde047', 1.2 * s, () => {
          ctx.beginPath(); ctx.moveTo(x, y + 5 * s);
          ctx.quadraticCurveTo(x + 2 * s, y, x + Math.sin(t * 17 + i) * 1.5 * s, y - 4 * s); ctx.stroke();
        }, 0.68);
      }
    }
    if (f.wetTimer > 0) {
      ctx.save(); ctx.strokeStyle = alphaColor('#2dd4bf', 0.4); ctx.lineWidth = 1.3 * s;
      ctx.beginPath(); ctx.ellipse(cx, cy + 8 * s, 20 * s, 28 * s, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      for (let i = 0; i < 2; i++) {
        const x = cx + Math.sin(t * 3 + i * 2.1) * 18 * s, y = cy - 10 * s + ((t * 22 + i * 15) % (42 * s));
        ctx.save(); ctx.fillStyle = alphaColor('#5eead4', 0.6); ctx.beginPath(); ctx.ellipse(x, y, 1.6 * s, 2.8 * s, 0.2, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      }
    }
    if (f.spitBlindTimer > 0) {
      ctx.save(); ctx.fillStyle = 'rgba(186,230,253,.52)'; ctx.strokeStyle = '#e0f2fe'; ctx.lineWidth = 1.2 * s;
      ctx.beginPath(); ctx.ellipse(hx, hy + 1 * s, 11 * s, 2.8 * s, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore();
    }
    if (f.cryTimer > 0) {
      for (const side of [-1, 1]) {
        strokePoints(ctx, [
          { x: hx + side * 6 * s, y: hy + 2 * s },
          { x: hx + side * 8 * s, y: hy + 8 * s },
          { x: hx + side * 12 * s, y: hy + 16 * s }
        ], '#38bdf8', 1.4 * s, 0.65);
        ctx.save(); ctx.fillStyle = '#7dd3fc'; ctx.beginPath();
        ctx.ellipse(hx + side * 12 * s, hy + 17 * s, 1.6 * s, 2.8 * s, side * 0.3, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      }
    }
    if (f.confuseTimer > 0) {
      ctx.save(); ctx.strokeStyle = alphaColor('#c084fc', 0.62); ctx.lineWidth = 1.4 * s; ctx.beginPath();
      for (let i = 0; i <= 28; i++) {
        const p = i / 28, a = t * 7 + p * Math.PI * 4, r = (1 + p * 8) * s;
        const x = hx + Math.cos(a) * r, y = hy - f.head.r - 12 * s + Math.sin(a) * r * 0.42;
        if (!i) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke(); ctx.restore();
    }
    if (f.sleepTimer > 0) {
      const r = (3 + (Math.sin(t * 7) + 1) * 1.1) * s;
      ctx.save(); ctx.strokeStyle = alphaColor('#bae6fd', 0.6); ctx.lineWidth = 1.2 * s;
      ctx.beginPath(); ctx.arc(hx + 19 * s, hy - 22 * s, r, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(hx + 30 * s, hy - 31 * s, r * 0.68, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    }
    if ((f.godActive && f.godInvulnPhase) || (f.trueGodActive && f.trueGodInvulnPhase)) {
      const r = 28 * s, rot = -t * 1.2;
      const hex = [];
      for (let i = 0; i < 7; i++) hex.push({ x: cx + Math.cos(rot + i * Math.PI / 3) * r, y: cy + 8 * s + Math.sin(rot + i * Math.PI / 3) * r });
      strokePoints(ctx, hex, '#fde047', 1.5 * s, 0.55);
      blob(ctx, cx, cy + 8 * s, r * 0.7, '#fde047', 0.1);
    }
    const waiting = f.godWaiting || f.trueGodWaiting || f.evilWaiting || f.bloodGodWaiting || f.portalGodWaiting
      || (typeof Registry !== 'undefined' && Registry.isWaitingRevive(f));
    if (waiting) {
      const y = f.dead ? f.hip.y : f.hip.y + 8 * s, r = 23 * s;
      ctx.save(); ctx.translate(f.hip.x, y); ctx.rotate(t * 2.2);
      ctx.strokeStyle = alphaColor(f.bloodGodWaiting ? '#ef4444' : '#c084fc', 0.58); ctx.lineWidth = 1.4 * s;
      ctx.setLineDash([5 * s, 3 * s]); ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.42, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]); ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3, x = Math.cos(a) * r, yy = Math.sin(a) * r * 0.42;
        ctx.moveTo(x - 2 * s, yy); ctx.lineTo(x, yy - 3 * s); ctx.lineTo(x + 2 * s, yy);
      }
      ctx.stroke(); ctx.restore();
      for (let i = 0; i < (quality() >= 3 ? 5 : 3); i++) {
        const a = t * 3 + i * Math.PI * 2 / 5, p = (t * 18 + i * 7) % (r + 6);
        ctx.save(); ctx.fillStyle = alphaColor('#e9d5ff', 0.58); ctx.beginPath(); ctx.arc(f.hip.x + Math.cos(a) * p, y + Math.sin(a) * p * 0.42, 1.2 * s, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      }
    }
    if (f.skills && f.skills.has('defyHeaven')) {
      const count = Math.max(0, Math.min(5, f.defyStacks || 0)), hx2 = f.rHand.x, hy2 = f.rHand.y;
      for (let i = 0; i < count; i++) {
        const a = t * 4.2 + i * Math.PI * 2 / Math.max(1, count), r = (13 + (i % 2) * 4) * s;
        const x = hx2 + Math.cos(a) * r, y2 = hy2 + Math.sin(a) * r;
        line(ctx, '#fde047', 1.3 * s, () => {
          ctx.beginPath(); ctx.moveTo(x - 2.5 * s, y2 + 3 * s); ctx.lineTo(x + 2.5 * s, y2 - 3 * s); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(x + 2.5 * s, y2 - 3 * s); ctx.lineTo(x + 1 * s, y2 + 1 * s); ctx.lineTo(x + 4 * s, y2 - 1 * s); ctx.stroke();
        }, 0.68);
      }
      if (f.weakPointReady) {
        const r = (14 + Math.sin(t * 10) * 1.5) * s;
        ctx.save(); ctx.strokeStyle = alphaColor('#fef08a', 0.68); ctx.lineWidth = 1.4 * s;
        ctx.beginPath(); ctx.arc(hx2, hy2, r, t * 2, t * 2 + Math.PI * 1.6); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(hx2 - r - 4 * s, hy2); ctx.lineTo(hx2 - r, hy2);
        ctx.moveTo(hx2 + r, hy2); ctx.lineTo(hx2 + r + 4 * s, hy2);
        ctx.moveTo(hx2, hy2 - r - 4 * s); ctx.lineTo(hx2, hy2 - r);
        ctx.moveTo(hx2, hy2 + r); ctx.lineTo(hx2, hy2 + r + 4 * s); ctx.stroke(); ctx.restore();
      }
    }
    if (f.state === 'TAUNT' && f.stateTimer > 0) {
      const target = f._cachedTarget && !f._cachedTarget.dead
        ? f._cachedTarget
        : (typeof fighters !== 'undefined' && fighters.find(o => o.id === f.targetId && o !== f));
      if (target) {
        const tx = target.head.x, ty = target.head.y, dx = tx - hx, dy = ty - hy, len = Math.hypot(dx, dy) || 1;
        const px = -dy / len, py = dx / len;
        for (let i = 0; i < 3; i++) {
          const spread = (10 + i * 7) * s, endX = hx + dx * (0.22 + i * 0.15), endY = hy + dy * (0.22 + i * 0.15);
          strokePoints(ctx, [{ x: hx + px * spread * 0.18, y: hy + py * spread * 0.18 }, { x: endX + px * spread, y: endY + py * spread }, { x: endX - px * spread, y: endY - py * spread }], i % 2 ? '#fbbf24' : '#ef4444', 1.4 * s, 0.5);
        }
      }
    }
    if (f.wallBreakStep > 0) {
      const side = f.wallBreakSide || (f.hip.x < W / 2 ? -1 : 1);
      const startX = side < 0 ? WALL_L + 20 * s : WALL_R - 20 * s;
      const otherX = side < 0 ? WALL_R - 20 * s : WALL_L + 20 * s;
      if (f.wallBreakStep <= 2) {
        strokePoints(ctx, [{ x: startX, y: f.hip.y }, { x: f.hip.x, y: f.hip.y }], '#facc15', 1.8 * s, 0.5);
      } else if (f.wallBreakStep <= 4) {
        strokePoints(ctx, [{ x: startX, y: H * 0.44 }, { x: otherX, y: H * 0.28 }], '#facc15', 1.8 * s, 0.56);
      } else if (f.wallBreakTarget) {
        strokePoints(ctx, [{ x: f.hip.x, y: f.hip.y }, { x: f.wallBreakTarget.head.x, y: f.wallBreakTarget.head.y - 8 * s }], '#fde047', 2 * s, 0.68);
        if (f.wallBreakStep === 6) drawStar(ctx, f.wallBreakTarget.head.x, f.wallBreakTarget.head.y, 14 * s, '#fef08a', t * 2, 0.62);
      }
    }
  }

  function drawEffect(ctx, e, t) {
    const d = e.data, p = Math.max(0, Math.min(1, (t - e.born) / e.life)), fade = 1 - p;
    if (e.type === 'impact') {
      blob(ctx, d.x, d.y, 12 * fade + 2, d.color, 0.18 * fade);
      drawStar(ctx, d.x, d.y, (d.heavy ? 24 : (d.special ? 20 : 13)) * fade, d.color, t * 5, 0.72 * fade);
      if (d.special) {
        for (const a of [0.78, -0.78]) strokePoints(ctx, [
          { x: d.x - Math.cos(a) * 12 * fade, y: d.y - Math.sin(a) * 12 * fade },
          { x: d.x, y: d.y },
          { x: d.x + Math.cos(a) * 12 * fade, y: d.y + Math.sin(a) * 12 * fade }
        ], '#fff7cc', 1.2 * fade, 0.6 * fade);
      }
    } else if (e.type === 'block' || e.type === 'defy') {
      const x = d.x, y = d.y, r = (12 + p * 15) * (d.scale || 1);
      ctx.save(); ctx.globalAlpha *= fade; ctx.translate(x, y);
      if (e.type === 'defy') {
        line(ctx, '#fde047', 1.8, () => {
          ctx.beginPath(); ctx.moveTo(-r * 0.48, -r * 0.48); ctx.lineTo(r * 0.48, r * 0.48);
          ctx.moveTo(r * 0.48, -r * 0.48); ctx.lineTo(-r * 0.48, r * 0.48); ctx.stroke();
        }, fade);
        ctx.strokeStyle = alphaColor('#fef08a', 0.58 * fade); ctx.lineWidth = 1.2;
        for (let i = 0; i < 2; i++) { ctx.beginPath(); ctx.arc(0, 0, r + i * 5, -1.1, 1.1); ctx.stroke(); }
      } else {
        ctx.rotate((d.facing || 1) > 0 ? 0 : Math.PI);
        ctx.strokeStyle = alphaColor(d.color, 0.58 * fade); ctx.lineWidth = 1.6 * (1 - p * 0.4);
        ctx.beginPath(); ctx.arc(0, 0, r, -1.2, 1.2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, -r * 0.7); ctx.lineTo(0, r * 0.7); ctx.stroke();
      }
      ctx.restore();
    } else if (e.type === 'reflection') {
      const r = (8 + p * 16) * (d.scale || 1);
      ctx.save(); ctx.globalAlpha *= fade; ctx.translate(d.x, d.y); ctx.rotate(d.dir < 0 ? Math.PI : 0);
      ctx.strokeStyle = alphaColor('#7dd3fc', 0.62 * fade); ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(0, 0, r, -Math.PI * 0.78, Math.PI * 0.78); ctx.stroke();
      ctx.strokeStyle = '#e0f2fe'; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.arc(0, 0, r * 0.7, -Math.PI * 0.66, Math.PI * 0.66); ctx.stroke();
      ctx.restore();
    } else if (e.type === 'dodge') {
      const s = d.scale || 1, dir = d.dir || -1;
      for (let i = 2; i >= 1; i--) {
        const x = d.x - dir * i * 8 * s, y = d.y + Math.sin(t * 30 + i) * 1.5 * s;
        ctx.save(); ctx.globalAlpha *= fade * (0.1 + 0.06 * (3 - i)); ctx.strokeStyle = '#bae6fd'; ctx.lineWidth = 3.2 * s; ctx.lineCap = 'butt';
        ctx.beginPath(); ctx.moveTo(x, y - 22 * s); ctx.lineTo(x, y); ctx.lineTo(x - dir * 12 * s, y + 22 * s);
        ctx.moveTo(x, y); ctx.lineTo(x + dir * 12 * s, y + 22 * s); ctx.stroke(); ctx.restore();
      }
      for (let i = 0; i < 2; i++) {
        ctx.save(); ctx.globalAlpha *= fade * 0.42; ctx.fillStyle = '#cbd5e1';
        ctx.beginPath(); ctx.arc(d.x - dir * (14 + i * 5) * s, d.y + 18 * s, (1.3 + i % 2) * s, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      }
    } else if (e.type === 'blink' || e.type === 'dashSlash') {
      const color = e.type === 'blink' ? '#c4b5fd' : '#fde047';
      const pts = [{ x: d.x1, y: d.y1 }, { x: d.x2, y: d.y2 }];
      if (!glowDisabled()) fillRibbon(ctx, pts, alphaColor(color, 0.14 * fade), 8, 1);
      fillRibbon(ctx, pts, '#ffffff', 1.5, 0.65 * fade);
      if (e.type === 'dashSlash') drawStar(ctx, d.x2, d.y2, 14 * fade, color, t * 4, fade * 0.62);
    } else if (e.type === 'swap') {
      for (const pt of [{ x: d.ax, y: d.ay }, { x: d.bx, y: d.by }]) {
        ctx.save(); ctx.globalAlpha *= fade * 0.62; ctx.strokeStyle = '#c084fc'; ctx.lineWidth = 1.4;
        ctx.beginPath();
        for (let i = 0; i <= 30; i++) {
          const q = i / 30, a = t * 12 + q * Math.PI * 4, r = q * 17;
          const x = pt.x + Math.cos(a) * r, y = pt.y + Math.sin(a) * r;
          if (!i) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke(); ctx.restore();
      }
      const link = [{ x: d.ax, y: d.ay }, { x: (d.ax + d.bx) / 2, y: (d.ay + d.by) / 2 }, { x: d.bx, y: d.by }];
      if (!glowDisabled()) fillRibbon(ctx, link, alphaColor('#c084fc', 0.15 * fade), 8, 1);
      fillRibbon(ctx, link, '#ffffff', 1.4, 0.62 * fade);
    } else if (e.type === 'steal') {
      const owner = d.owner, victim = d.victim;
      if (owner && victim) strokePoints(ctx, [{ x: victim.chest.x, y: victim.chest.y }, { x: (victim.chest.x + owner.rHand.x) / 2, y: (victim.chest.y + owner.rHand.y) / 2 - 16 }, { x: owner.rHand.x, y: owner.rHand.y }], '#fde047', 1.6 * fade, 0.62 * fade);
    } else if (e.type === 'erase') {
      const r = (7 + p * 19) * (d.scale || 1);
      ctx.save(); ctx.globalAlpha *= fade * 0.65; ctx.strokeStyle = '#a5f3fc'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(d.x, d.y, r, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.arc(d.x, d.y, r * 0.55, t * 4, t * 4 + Math.PI * 1.5); ctx.stroke(); ctx.restore();
      blob(ctx, d.x, d.y, r * 0.45, '#67e8f9', 0.1 * fade);
    } else if (e.type === 'heal') {
      const x = d.x, y = d.y, s = d.scale || 1, r = 15 * s;
      ctx.save(); ctx.globalAlpha *= Math.min(0.6, fade * 0.6); ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 1.5 * s;
      ctx.beginPath(); ctx.ellipse(x, y, r, 4.5 * s, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      for (let i = 0; i < 3; i++) {
        const a = t * 2 + i * Math.PI * 2 / 3, px = x + Math.cos(a) * r * 0.56, py = y - p * 20 * s - Math.sin(a) * 4 * s;
        strokePoints(ctx, [{ x: px - 2.5 * s, y: py }, { x: px + 2.5 * s, y: py }], '#4ade80', 1.2 * s, fade * 0.58);
        strokePoints(ctx, [{ x: px, y: py - 2.5 * s }, { x: px, y: py + 2.5 * s }], '#4ade80', 1.2 * s, fade * 0.58);
      }
    } else if (e.type === 'taunt') {
      if (d.fighter && d.target) {
        const a = Math.atan2(d.target.head.y - d.fighter.head.y, d.target.head.x - d.fighter.head.x);
        ctx.save(); ctx.globalAlpha *= fade; ctx.translate(d.fighter.head.x, d.fighter.head.y); ctx.rotate(a);
        for (let i = 0; i < 3; i++) {
          ctx.strokeStyle = alphaColor(i % 2 ? '#fbbf24' : '#ef4444', fade * 0.55); ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.arc(0, 0, 18 + i * 5 + p * 6, -0.5, 0.5); ctx.stroke();
        }
        ctx.restore();
      }
    } else if (e.type === 'wallBreaker' && d.fighter) {
      const f = d.fighter, side = d.side || -1;
      const x1 = side < 0 ? WALL_L + 20 : WALL_R - 20, x2 = side < 0 ? WALL_R - 20 : WALL_L + 20;
      strokePoints(ctx, [{ x: d.x, y: d.y }, { x: x1, y: H * 0.44 }, { x: x2, y: H * 0.28 }], '#facc15', 1.8 * fade, fade * 0.58);
      if (f.wallBreakTarget) strokePoints(ctx, [{ x: f.hip.x, y: f.hip.y }, { x: f.wallBreakTarget.head.x, y: f.wallBreakTarget.head.y }], '#fff7cc', 1.5 * fade, fade * 0.65);
    } else if (e.type === 'iceAge') {
      const n = quality() >= 3 ? 24 : (quality() >= 2 ? 14 : 7);
      const spanX = typeof WALL_L === 'number' && typeof WALL_R === 'number' ? WALL_R - WALL_L : W;
      for (let i = 0; i < n; i++) {
        const x = WALL_L + ((i * 97 + Math.sin(t * 1.7 + i) * 24 + spanX) % spanX);
        const y = CEIL + ((i * 53 + t * (70 + (i % 5) * 15)) % (FLOOR - CEIL));
        const r = (1.5 + (i % 2) * 0.6) * (quality() >= 3 ? 1 : 0.8);
        ctx.save(); ctx.globalAlpha *= fade * 0.42; ctx.strokeStyle = i % 2 ? '#e0f2fe' : '#67e8f9'; ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.moveTo(x - r, y); ctx.lineTo(x + r, y); ctx.moveTo(x, y - r); ctx.lineTo(x, y + r);
        if (quality() >= 2) { ctx.moveTo(x - r * 0.7, y - r * 0.7); ctx.lineTo(x + r * 0.7, y + r * 0.7); }
        ctx.stroke(); ctx.restore();
      }
    }
  }

  function drawWorld(ctx) {
    if (quality() === 0) return;
    const t = now();
    effects = effects.filter(e => t - e.born < e.life);
    for (const e of effects) drawEffect(ctx, e, t);

    if (typeof timeStopTimer === 'number' && timeStopTimer > 0) {
      const x = W / 2, y = (CEIL + FLOOR) * 0.5, r = 26;
      ctx.save(); ctx.globalAlpha *= Math.min(0.34, 0.14 + timeStopTimer * 0.06);
      ctx.translate(x, y); ctx.strokeStyle = '#c4b5fd'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6;
        ctx.beginPath(); ctx.moveTo(Math.cos(a) * (r - 8), Math.sin(a) * (r - 8));
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); ctx.stroke();
      }
      ctx.rotate(-t * 4);
      ctx.strokeStyle = '#e9d5ff'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -r * 0.62); ctx.moveTo(0, 0); ctx.lineTo(r * 0.46, 0); ctx.stroke();
      ctx.restore();
    }
    if (typeof focusCam !== 'undefined' && focusCam && focusCam.type === 'assassin50' && focusCam.target) {
      const f = focusCam.target, progress = 1 - focusCam.timer / focusCam.maxTimer;
      const x = f.hip.x, y = f.chest.y;
      strokePoints(ctx, [{ x: x - 28, y: y + 18 }, { x, y }, { x: x + 28, y: y - 18 }], '#c084fc', 2, 0.6);
      strokePoints(ctx, [{ x: x - 26, y: y + 16 }, { x: x + 26, y: y - 16 }], '#ffffff', 1.2, 0.68);
      if (progress > 0.5) drawStar(ctx, x, y, 16, '#e9d5ff', t * 4, 0.68);
    }
  }

  function stateFor(f) {
    let st = fighterStates.get(f);
    if (!st) {
      st = { trail: [], sampleTime: 0, hp: f.hp, healTime: -1 };
      fighterStates.set(f, st);
    }
    return st;
  }

  const hooks = {
    id: 'core-vfx',
    onStartMatch() { effects.length = 0; fighterStates = new WeakMap(); iceAgeUntil = 0; },
    onDrawFighter(ctx, f) {
      if (!f || !f.head || !f.chest || quality() === 0) return;
      const t = now(), st = stateFor(f);
      if (typeof f.hp === 'number' && typeof st.hp === 'number' && f.hp - st.hp > 0.5 && t - st.healTime > 0.34 && !f.dead) {
        skill('heal', { x: f.hip.x, y: f.hip.y, scale: f.scale });
        st.healTime = t;
      }
      st.hp = f.hp;
      ctx.save();
      drawSlashTrail(ctx, f, st, t);
      drawBrokenAndShock(ctx, f, t);
      drawStates(ctx, f, t);
      ctx.restore();
    },
    onDrawWorld(ctx) { drawWorld(ctx); },
    onHit(attacker, target, dmg, info) {
      if (!target || !info || dmg <= 0) return;
      const special = !!(info.crit || info.ignoreArmor || info.pierceAll || (attacker && attacker.attackType === 'divinePierce'));
      if (special) add('impact', {
        x: info.ix, y: info.iy, color: info.crit ? '#fde047' : '#f8fafc',
        special: true, heavy: !!info.heavy || (attacker && attacker.attackType === 'divinePierce')
      }, 0.15);
    },
    onBlock(defender, attacker, kind) {
      if (!defender || !defender.chest) return;
      if (kind === 'defy') add('defy', { x: defender.rHand.x, y: defender.rHand.y, scale: defender.scale }, 0.15);
      else add('block', { x: defender.rHand.x, y: defender.rHand.y, scale: defender.scale, facing: defender.facing, color: kind === 'holySword' || kind === 'divineShield' ? '#fde047' : '#38bdf8' }, 0.16);
    },
    onDodge(defender) {
      if (defender && defender.hip) add('dodge', { x: defender.hip.x, y: defender.hip.y, scale: defender.scale, dir: defender.dodgeDir || -defender.facing }, 0.16);
    }
  };

  if (typeof Registry !== 'undefined') Registry.registerModule(hooks);
  return { skill, impact(x, y, color) { return add('impact', { x, y, color: color || '#fde047', special: true }, 0.15); } };
})();
