'use strict';

// ==========================================================
// BOSS: TRỨNG VỰC THẲM v3 (Đại tu ngoại hình Eldritch + 3 Phase hồi đầy HP)
// ==========================================================
const TentacleBoss = (() => {
  let boss = null;
  let matchHadBoss = false;

  function makeCracks(seed, count) {
    const out = [];
    for (let i = 0; i < count; i++) {
      const a0 = ((i * 2.39996 + seed) % 6.283);
      const pts = [{ x: Math.cos(a0) * 16, y: Math.sin(a0) * 22 }];
      let cx = pts[0].x, cy = pts[0].y, ang = a0;
      for (let s = 0; s < 5; s++) {
        ang += Math.sin(seed * 3.1 + i * 7.3 + s * 5.1) * 0.62;
        cx += Math.cos(ang) * 25;
        cy += Math.sin(ang) * 30;
        pts.push({ x: cx, y: cy });
      }
      out.push(pts);
    }
    return out;
  }

  // Xúc tu chữ S hữu cơ: viền tối, cơ sáng, hàng giác hút đôi & gai chitin
  function drawEldritchTentacle(ctx, x0, y0, c1x, c1y, c2x, c2y, x1, y1, wBase, wTip, colOuter, colInner, suckerCol, spikeCol, seed = 0) {
    const segs = 16;
    const pts = [];
    for (let i = 0; i <= segs; i++) {
      const t = i / segs, it = 1 - t;
      const px = it * it * it * x0 + 3 * it * it * t * c1x + 3 * it * t * t * c2x + t * t * t * x1;
      const py = it * it * it * y0 + 3 * it * it * t * c1y + 3 * it * t * t * c2y + t * t * t * y1;
      pts.push({ x: px, y: py, t });
    }
    const left = [], right = [], norms = [];
    for (let i = 0; i <= segs; i++) {
      const prev = pts[Math.max(0, i - 1)], next = pts[Math.min(segs, i + 1)];
      const dx = next.x - prev.x, dy = next.y - prev.y, l = Math.hypot(dx, dy) || 1;
      const nx = -dy / l, ny = dx / l;
      norms.push({ nx, ny, tx: dx / l, ty: dy / l });
      const r = (wBase * Math.pow(1 - pts[i].t, 0.85) + wTip * pts[i].t) * 0.5;
      left.push({ x: pts[i].x + nx * r, y: pts[i].y + ny * r, r });
      right.push({ x: pts[i].x - nx * r, y: pts[i].y - ny * r, r });
    }
    const poly = left.concat(right.reverse());

    ctx.save();
    ctx.lineJoin = 'round';
    // Thân chính
    ctx.fillStyle = colOuter;
    ctx.strokeStyle = '#07030e';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(poly[0].x, poly[0].y);
    for (let i = 1; i < poly.length; i++) ctx.lineTo(poly[i].x, poly[i].y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Gai chitin mọc dọc sống lưng trên
    if (spikeCol) {
      ctx.fillStyle = spikeCol;
      for (let i = 2; i < segs - 2; i += 3) {
        const p = pts[i], n = norms[i], lft = left[i];
        const sh = Math.max(4, lft.r * 0.9);
        ctx.beginPath();
        ctx.moveTo(lft.x - n.tx * 4, lft.y - n.ty * 4);
        ctx.lineTo(lft.x + n.nx * sh - n.tx * 2, lft.y + n.ny * sh - n.ty * 2);
        ctx.lineTo(lft.x + n.tx * 4, lft.y + n.ty * 4);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Dải cơ phát sáng bên trong
    ctx.strokeStyle = colInner;
    ctx.globalAlpha = 0.72;
    ctx.lineCap = 'round';
    for (let i = 0; i < segs - 1; i++) {
      ctx.lineWidth = Math.max(1.5, left[i].r * 0.72);
      ctx.beginPath();
      ctx.moveTo(pts[i].x, pts[i].y);
      ctx.lineTo(pts[i + 1].x, pts[i + 1].y);
      ctx.stroke();
    }

    // Giác hút đôi dọc mặt bụng
    if (suckerCol) {
      ctx.globalAlpha = 0.92;
      ctx.fillStyle = suckerCol;
      for (let i = 2; i < segs - 1; i += 2) {
        const n = norms[i], sr = Math.max(1.8, left[i].r * 0.25);
        const sx = pts[i].x - n.nx * left[i].r * 0.35;
        const sy = pts[i].y - n.ny * left[i].r * 0.35;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, 6.283);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function eggPath(ctx, rx, ry) {
    ctx.beginPath();
    ctx.moveTo(0, -ry);
    ctx.bezierCurveTo(rx * 0.78, -ry * 0.88, rx * 1.12, ry * 0.14, rx * 0.88, ry * 0.72);
    ctx.bezierCurveTo(rx * 0.62, ry * 1.05, -rx * 0.62, ry * 1.05, -rx * 0.88, ry * 0.72);
    ctx.bezierCurveTo(-rx * 1.12, ry * 0.14, -rx * 0.78, -ry * 0.88, 0, -ry);
    ctx.closePath();
  }

  function drawHorn(ctx, x, y, len, curve, wBase, colDark, colRim) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = colDark;
    ctx.strokeStyle = colRim;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-wBase * 0.5, 0);
    ctx.quadraticCurveTo(curve * 0.7, -len * 0.55, curve, -len);
    ctx.quadraticCurveTo(curve * 0.45 + wBase * 0.35, -len * 0.45, wBase * 0.5, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Khấc đốt sừng
    ctx.strokeStyle = 'rgba(255,255,255,.16)';
    ctx.lineWidth = 1.4;
    for (let t = 0.25; t <= 0.7; t += 0.22) {
      const px = curve * t * 0.58, py = -len * t;
      ctx.beginPath();
      ctx.moveTo(px - wBase * (1 - t) * 0.35, py);
      ctx.lineTo(px + wBase * (1 - t) * 0.35, py - 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawEye(ctx, x, y, rx, ry, tilt, glowCol) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.fillStyle = '#07030e';
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, 0, rx + 2, ry + 2, 0, 0, 6.283); ctx.fill(); ctx.stroke();
    setGlow(ctx, glowCol, 16);
    ctx.fillStyle = glowCol;
    ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, 6.283); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#05020a';
    ctx.beginPath(); ctx.ellipse(0, 0, Math.max(1.5, rx * 0.22), ry * 0.88, 0, 0, 6.283); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(-rx * 0.28, -ry * 0.25, Math.max(1.2, ry * 0.24), 0, 6.283); ctx.fill();
    ctx.restore();
  }

  function createBoss() {
    const sumHp = fighters.reduce((a, f) => a + f.totalMaxHp(), 0);
    const maxF = Math.max(...fighters.map(f => f.totalMaxHp()), 300);
    const avgDmg = fighters.reduce((a, f) => a + f.baseStats.damage, 0) / Math.max(1, fighters.length);
    const baseMaxHp = Math.max(2200, Math.round(sumHp * 1.65));
    const cx = (WALL_L + WALL_R) * 0.5;
    const cy = FLOOR - 122;

    return {
      id: 9001,
      isBoss: true,
      owner: null,
      name: 'Trứng Vực Thẳm',
      icon: '🥚',
      barColor: '#a855f7',
      barStroke: '#f0abfc',
      baseMaxHp,
      maxHp: baseMaxHp,
      hp: baseMaxHp,
      displayHp: baseMaxHp,
      baseDmg: Math.max(22, avgDmg * 1.15, maxF * 0.045),
      x: cx,
      y: cy,
      headX: cx,
      headY: cy - 48,
      facing: 1,
      scale: 2.8,
      hitR: 132,
      bodyR: 108,
      dead: false,
      hurtFlash: 0,
      shakeAmt: 0,
      phase: 1,
      invulnTimer: 0,
      atkCd: 1.2,
      sweepCd: 3.0,
      sporeCd: 3.6,
      grabCd: 4.8,
      beamCd: 6.5,
      minionCd: 5.5,
      vortexCd: 8.5,
      beamCharge: null,
      beamFire: null,
      vortexTimer: 0,
      cracksP1: makeCracks(1.7, 16),
      cracksP2: makeCracks(4.3, 14),
      tentacles: [],
      grabs: [],
      minions: [],
      takeDamage(rawDmg, atk, ix, iy) {
        if (this.dead) return;
        // Bất tử tuyệt đối trong lúc đang chuyển phase / zoom cutscene!
        if (this.invulnTimer > 0 || (focusCam && focusCam.type === 'bossPhase')) {
          spawnSparks(ix || this.x, iy || this.y - 20, 0, -1, '#fde047', 6, 7);
          return;
        }

        const dmg = Math.max(1, Number(rawDmg) || 0);
        if (atk && atk.matchStats) atk.matchStats.dmgDealt += dmg;
        this.hurtFlash = 1;
        this.shakeAmt = Math.min(11, this.shakeAmt + 4);
        spawnDmg(ix || this.x + rand(-40, 40), iy || this.y - 60, dmg, '#e879f9', dmg > 60);
        spawnParts(ix || this.x, iy || this.y, this.phase < 3 ? '#9333ea' : '#ef4444', 6, 6, 18, 3.2);

        // Phase 1 & Phase 2: tụt xuống 1% HP -> Bất tử + Zoom Cam + Biến hình + Hồi đầy HP!
        if (this.phase === 1 || this.phase === 2) {
          const floorHp = Math.max(1, Math.round(this.maxHp * 0.01));
          if (this.hp - dmg <= floorHp) {
            this.hp = floorHp;
            this.invulnTimer = 3.2;
            this.beamCharge = null;
            this.beamFire = null;
            this.vortexTimer = 0;
            for (const g of this.grabs) if (g.target && !g.target.dead) g.target.stun = 0;
            this.grabs.length = 0;
            this.tentacles.length = 0;
            const nextP = this.phase + 1;
            playSFX('timestop');
            queueCam({ type: 'bossPhase', boss: this, fromPhase: this.phase, toPhase: nextP, timer: nextP === 2 ? 2.35 : 2.55, maxTimer: nextP === 2 ? 2.35 : 2.55, burstDone: false });
            return;
          }
          this.hp -= dmg;
          return;
        }

        // Phase 3 (Phase cuối): chết hẳn khi về 0
        this.hp = Math.max(0, this.hp - dmg);
        if (this.hp <= 0) {
          this.dead = true;
          for (const g of this.grabs) if (g.target && !g.target.dead) g.target.stun = 0;
          this.grabs.length = 0;
          this.tentacles.length = 0;
          this.minions.length = 0;
          this.beamCharge = null;
          this.beamFire = null;
          shake = Math.max(shake, 36);
          flashAlpha = 0.78;
          playSFX('nuke');
          spawnRing(this.x, this.y, '#e879f9', 540, 22);
          spawnParts(this.x, this.y, '#a855f7', 70, 24, 48, 6.5);
          checkWinner();
        }
      },
    };
  }

  function spawnFloorSpike(tx, dmg, delay = 0.55) {
    const x = clamp(tx, WALL_L + 45, WALL_R - 45);
    boss.tentacles.push({
      kind: 'spike', x, y: FLOOR, ty: FLOOR - rand(240, 340),
      warn: delay, maxWarn: delay, life: 0.85, maxLife: 0.85, dmg, hitSet: new Set(),
    });
  }

  function spawnGroundSweep(dir, dmg) {
    boss.tentacles.push({
      kind: 'sweep', x: boss.x + dir * 75, y: FLOOR - 18, dir, reach: 620, curReach: 20,
      warn: 0.44, maxWarn: 0.44, life: 0.68, maxLife: 0.68, dmg, hitSet: new Set(),
    });
  }

  function spawnMinion(dir) {
    if (boss.minions.length >= 4) return;
    boss.minions.push({
      x: clamp(boss.x + dir * 115, WALL_L + 50, WALL_R - 50), y: FLOOR - 16,
      vx: dir * 6, vy: -8, dir, hp: Math.max(60, boss.baseDmg * 3.5), maxHp: Math.max(60, boss.baseDmg * 3.5),
      atkCd: 0.5, phase: rand(0, 6),
    });
  }

  function tickCutscene(dt) {
    if (!boss || !focusCam || focusCam.type !== 'bossPhase') return;
    const fc = focusCam;
    const p = clamp(1 - fc.timer / fc.maxTimer, 0, 1);
    boss.displayHp += (boss.hp - boss.displayHp) * 0.16;
    boss.hurtFlash = Math.max(0, boss.hurtFlash - dt * 4);
    boss.shakeAmt = p < 0.58 ? (4 + p * 12) : boss.shakeAmt * 0.86;

    if (p < 0.58 && Math.random() < 0.7) {
      spawnParts(boss.x + rand(-85, 85), boss.y + rand(-110, 60), fc.toPhase === 3 ? '#ef4444' : '#e879f9', 2, 7, 18, 3.8);
    }

    if (p >= 0.58 && !fc.burstDone) {
      fc.burstDone = true;
      boss.phase = fc.toPhase;
      boss.maxHp = Math.round(boss.baseMaxHp * (fc.toPhase === 2 ? 1.25 : 1.50));
      boss.hp = boss.maxHp;
      boss.atkCd = 0.7;
      boss.beamCd = fc.toPhase === 2 ? 2.4 : 2.8;
      if (fc.toPhase === 3) boss.vortexCd = 1.4;
      flashAlpha = fc.toPhase === 3 ? 0.65 : 0.42;
      shake = Math.max(shake, fc.toPhase === 3 ? 32 : 24);
      playSFX(fc.toPhase === 3 ? 'explode' : 'armorBreak');
      playSFX('roar');
      spawnRing(boss.x, boss.y - 20, fc.toPhase === 3 ? '#ef4444' : '#e879f9', fc.toPhase === 3 ? 440 : 320, 16);
      spawnArmorShards(boss.x, boss.y - 20, fc.toPhase === 3 ? '#581c87' : '#3b0764', fc.toPhase === 3 ? 42 : 28);
      for (const f of fighters) {
        if (!f.dead && dist(f.hip.x, f.hip.y, boss.x, boss.y) < 340) {
          const dir = f.hip.x >= boss.x ? 1 : -1;
          for (const n of f.nodes) addV(n, dir * 18, -10);
        }
      }
    }

    for (let i = rings.length - 1; i >= 0; i--) { rings[i].life -= 0.06; rings[i].r = rings[i].maxR * (1 - rings[i].life * rings[i].life); if (rings[i].life <= 0) rings.splice(i, 1); }
    for (let i = particles.length - 1; i >= 0; i--) { const pt = particles[i]; pt.x += pt.vx; pt.y += pt.vy; pt.vx *= pt.drag; pt.vy *= pt.drag; pt.vy += pt.grav; pt.life--; if (pt.life <= 0) { freeParticle(pt); particles[i] = particles[particles.length - 1]; particles.pop(); } }
    for (let i = armorShards.length - 1; i >= 0; i--) {
      const sh = armorShards[i]; sh.life -= dt * 1.1; sh.vy += 0.35; sh.x += sh.vx; sh.y += sh.vy; sh.rot += sh.vr;
      if (sh.y > FLOOR - 3) { sh.y = FLOOR - 3; sh.vy = -sh.vy * 0.35; sh.vx *= 0.72; }
      if (sh.life <= 0) armorShards.splice(i, 1);
    }
  }

  function updateBoss(dt, grav) {
    if (!boss || boss.dead) return;
    boss.displayHp += (boss.hp - boss.displayHp) * 0.12;
    boss.hurtFlash = Math.max(0, boss.hurtFlash - dt * 4);
    boss.invulnTimer = Math.max(0, boss.invulnTimer - dt);
    boss.shakeAmt *= 0.84;

    if (koTimer > 0 || winnerText !== '') return;
    const living = fighters.filter(f => !f.dead);
    if (!living.length) return;

    for (const f of living) {
      const dx = f.hip.x - boss.x, dy = f.hip.y - boss.y;
      if (Math.abs(dx) < boss.bodyR * 0.78 && Math.abs(dy) < boss.bodyR * 1.05) {
        const dir = dx >= 0 ? 1 : -1;
        f.hip.x += dir * 4.5; f.chest.x += dir * 3.5;
      }
    }

    for (let pi = projectiles.length - 1; pi >= 0; pi--) {
      const pr = projectiles[pi];
      if (!pr.owner || pr.owner === boss) continue;
      if (dist(pr.x, pr.y, boss.x, boss.y - 10) < boss.hitR + pr.r) {
        if (['rocket', 'fireball', 'meteor', 'dragonMeteor'].includes(pr.kind)) {
          explodeAt(pr.x, pr.y, pr.owner, 130, pr.dmg, 10, pr.color || '#f97316', true);
        } else {
          boss.takeDamage(pr.dmg || 10, pr.owner, pr.x, pr.y);
        }
        projectiles.splice(pi, 1);
        if (boss.dead) return;
      }
    }
    for (const br of dragonBreaths) {
      if (!br.hitSet.has('boss') && dist(br.x, br.y, boss.x, boss.y) < boss.hitR + br.r) {
        br.hitSet.add('boss');
        boss.takeDamage(14, br.owner, br.x, br.y);
        if (boss.dead) return;
      }
    }

    if (boss.phase === 3) {
      const nearest = [...living].sort((a, b) => dist(boss.x, boss.y, a.hip.x, a.hip.y) - dist(boss.x, boss.y, b.hip.x, b.hip.y))[0];
      if (nearest) {
        const dx = nearest.hip.x - boss.x;
        boss.facing = dx >= 0 ? 1 : -1;
        if (Math.abs(dx) > 190) boss.x = clamp(boss.x + boss.facing * 2.4, WALL_L + 160, WALL_R - 160);
      }
      boss.y = FLOOR - 165 + Math.sin(simTime * 2.8) * 18;
    } else {
      boss.y = FLOOR - 122;
    }
    boss.headX = boss.x;
    boss.headY = boss.y - (boss.phase === 3 ? 64 : 44);

    for (let i = boss.grabs.length - 1; i >= 0; i--) {
      const g = boss.grabs[i];
      g.timer -= dt; g.phase += dt; g.tick -= dt;
      const t = g.target;
      if (!t || t.dead) { boss.grabs.splice(i, 1); continue; }
      const gy = boss.y - 165 + Math.sin(g.phase * 9) * 42;
      const gx = clamp(boss.x + g.ox + Math.cos(g.phase * 6) * 55, WALL_L + 60, WALL_R - 60);
      pullW(t.hip, gx, gy, 0.4, 0.2);
      if (!isGodLike(t)) t.stun = Math.max(t.stun, 0.25);
      if (g.tick <= 0) {
        g.tick = 0.28;
        dealDamage(null, t, boss.baseDmg * 0.5, t.chest.x, t.chest.y, 0, -2, false, 'hit', 'SIẾT!', 'torso', true);
      }
      if (g.timer <= 0) {
        const td = t.hip.x >= boss.x ? 1 : -1;
        for (const n of t.nodes) addV(n, td * 24, 16);
        dealDamage(null, t, boss.baseDmg * 1.25, t.chest.x, t.chest.y, td * 16, -9, true, 'explode', 'QUĂNG!', 'torso', true);
        boss.grabs.splice(i, 1);
      }
    }

    if (boss.vortexTimer > 0) {
      boss.vortexTimer -= dt;
      for (const f of living) {
        const dx = boss.x - f.hip.x, dy = boss.y - f.hip.y, d = Math.hypot(dx, dy) || 1;
        if (d > 140) for (const n of f.nodes) addV(n, (dx / d) * 1.8, (dy / d) * 0.8);
      }
      if (boss.vortexTimer <= 0) {
        playSFX('roar'); shake = Math.max(shake, 26);
        spawnRing(boss.x, boss.y, '#ef4444', 520, 14);
        for (const f of living) {
          if (dist(f.hip.x, f.hip.y, boss.x, boss.y) < 460) {
            const dir = f.hip.x >= boss.x ? 1 : -1;
            dealDamage(null, f, boss.baseDmg * 1.55, f.chest.x, f.chest.y, dir * 24, -13, true, 'explode', 'GẦM VỰC THẲM!', 'torso', false);
          }
        }
      }
    }

    if (boss.beamCharge) {
      boss.beamCharge.timer -= dt;
      if (boss.beamCharge.tgt && !boss.beamCharge.tgt.dead) {
        const ta = Math.atan2(boss.beamCharge.tgt.chest.y - boss.headY, boss.beamCharge.tgt.chest.x - boss.headX);
        boss.beamCharge.ang += (ta - boss.beamCharge.ang) * 0.08;
      }
      if (boss.beamCharge.timer <= 0) {
        const a = boss.beamCharge.ang, x1 = boss.headX, y1 = boss.headY;
        const x2 = x1 + Math.cos(a) * 1800, y2 = y1 + Math.sin(a) * 1800;
        boss.beamFire = { x1, y1, x2, y2, life: 0.42, maxLife: 0.42 };
        boss.beamCharge = null;
        playSFX('laser'); shake = Math.max(shake, 18);
        for (const f of living) {
          if (distToSeg(f.chest.x, f.chest.y, x1, y1, x2, y2) < 46 * f.scale) {
            dealDamage(null, f, boss.baseDmg * 1.8, f.chest.x, f.chest.y, Math.cos(a) * 20, -8, true, 'laser', 'TIA VỰC THẲM!', 'torso', false);
          }
        }
      }
    }
    if (boss.beamFire) { boss.beamFire.life -= dt; if (boss.beamFire.life <= 0) boss.beamFire = null; }

    boss.atkCd -= dt; boss.sweepCd -= dt; boss.sporeCd -= dt;
    boss.grabCd -= dt; boss.beamCd -= dt; boss.minionCd -= dt; boss.vortexCd -= dt;

    if (boss.atkCd <= 0) {
      boss.atkCd = boss.phase === 1 ? 1.8 : (boss.phase === 2 ? 1.45 : 1.25);
      const count = boss.phase === 1 ? 3 : (boss.phase === 2 ? 4 : 6);
      const shuffled = [...living].sort(() => Math.random() - 0.5);
      for (let k = 0; k < count; k++) {
        const tgt = shuffled[k % shuffled.length];
        spawnFloorSpike(tgt.hip.x + rand(-36, 36), boss.baseDmg * (1.1 + boss.phase * 0.2), boss.phase === 3 ? 0.42 : 0.56);
      }
    }
    if (boss.sweepCd <= 0) {
      boss.sweepCd = boss.phase === 1 ? 3.8 : 3.1;
      spawnGroundSweep(-1, boss.baseDmg * 1.25);
      spawnGroundSweep(1, boss.baseDmg * 1.25);
    }
    if (boss.phase >= 2 && boss.sporeCd <= 0) {
      boss.sporeCd = boss.phase === 2 ? 3.5 : 2.6;
      const n = boss.phase === 2 ? 4 : 7;
      for (let k = 0; k < n; k++) {
        const tgt = living[k % living.length];
        const a = Math.atan2(tgt.chest.y - (boss.y - 60) - 90, tgt.chest.x - boss.x) + rand(-0.22, 0.22);
        projectiles.push({
          kind: 'fireball', x: boss.x, y: boss.y - 60,
          vx: Math.cos(a) * rand(14, 21), vy: Math.sin(a) * rand(14, 21) - 3,
          owner: boss, life: 3.0, color: '#c084fc', r: 14, dmg: boss.baseDmg * 1.2, trail: [],
        });
      }
      playSFX('darkOrb');
    }
    if (boss.phase >= 2 && boss.beamCd <= 0 && !boss.beamCharge) {
      boss.beamCd = boss.phase === 2 ? 6.5 : 5.0;
      const tgt = living[Math.floor(Math.random() * living.length)];
      boss.beamCharge = { tgt, ang: Math.atan2(tgt.chest.y - boss.headY, tgt.chest.x - boss.headX), timer: 0.85 };
    }
    if (boss.phase >= 2 && boss.grabCd <= 0 && boss.grabs.length < (boss.phase === 3 ? 2 : 1)) {
      boss.grabCd = boss.phase === 3 ? 3.8 : 5.2;
      const cand = living.find(f => !boss.grabs.some(g => g.target === f) && !isGodLike(f) && dist(f.hip.x, f.hip.y, boss.x, boss.y) < 520);
      if (cand) {
        boss.grabs.push({ target: cand, timer: 1.4, phase: 0, tick: 0.24, ox: rand(-180, 180) });
        playSFX('web');
      }
    }
    if (boss.phase >= 2 && boss.minionCd <= 0) {
      boss.minionCd = boss.phase === 2 ? 7.0 : 5.2;
      spawnMinion(-1); spawnMinion(1);
    }
    if (boss.phase === 3 && boss.vortexCd <= 0) {
      boss.vortexCd = 9.0; boss.vortexTimer = 0.9; playSFX('portal');
    }

    for (let i = boss.minions.length - 1; i >= 0; i--) {
      const m = boss.minions[i];
      m.atkCd = Math.max(0, m.atkCd - dt); m.phase += dt * 16;
      m.vy += grav * 0.8; m.x += m.vx; m.y += m.vy; m.vx *= 0.9;
      if (m.y >= FLOOR - 16) { m.y = FLOOR - 16; m.vy = 0; }
      for (const f of living) {
        if (f.isAttackActive() && dist(f.rHand.x, f.rHand.y, m.x, m.y) < 42 * f.scale) {
          m.hp -= f.stat('damage') * 1.4;
          m.vx = (m.x >= f.hip.x ? 1 : -1) * 10; m.vy = -5;
        }
      }
      for (let pi = projectiles.length - 1; pi >= 0; pi--) {
        const pr = projectiles[pi];
        if (pr.owner && pr.owner !== boss && dist(pr.x, pr.y, m.x, m.y) < 24 + pr.r) {
          m.hp -= (pr.dmg || 20);
          projectiles.splice(pi, 1);
        }
      }
      if (m.hp <= 0) { spawnParts(m.x, m.y, '#c084fc', 10, 6, 16, 3); boss.minions.splice(i, 1); continue; }
      const tgt = [...living].sort((a, b) => dist(m.x, m.y, a.hip.x, a.hip.y) - dist(m.x, m.y, b.hip.x, b.hip.y))[0];
      if (tgt) {
        const dx = tgt.hip.x - m.x;
        m.dir = dx >= 0 ? 1 : -1;
        m.x = clamp(m.x + m.dir * 4.6, WALL_L + 30, WALL_R - 30);
        if (dist(m.x, m.y, tgt.hip.x, tgt.hip.y) < 46 * tgt.scale && m.atkCd <= 0) {
          m.atkCd = 0.85;
          dealDamage(null, tgt, boss.baseDmg * 0.45, tgt.hip.x, tgt.hip.y, m.dir * 7, -4, false, 'hit', null, 'lLeg', true);
        }
      }
    }

    for (let i = boss.tentacles.length - 1; i >= 0; i--) {
      const tn = boss.tentacles[i];
      if (tn.warn > 0) { tn.warn -= dt; continue; }
      tn.life -= dt;
      if (tn.kind === 'spike') {
        const p = 1 - tn.life / tn.maxLife;
        const hMul = p < 0.28 ? (p / 0.28) : (p > 0.72 ? (1 - p) / 0.28 : 1);
        const curY = tn.y + (tn.ty - tn.y) * hMul;
        if (p < 0.65) {
          for (const f of living) {
            if (!tn.hitSet.has(f.id) && Math.abs(f.hip.x - tn.x) < 40 * f.scale && f.hip.y >= curY - 26 && f.hip.y <= tn.y + 12) {
              tn.hitSet.add(f.id);
              dealDamage(null, f, tn.dmg, tn.x, curY, rand(-8, 8), -18, true, 'hit', 'XÚC TU!', 'torso', true);
            }
          }
        }
      } else if (tn.kind === 'sweep') {
        const p = 1 - tn.life / tn.maxLife;
        tn.curReach = tn.reach * Math.sin(p * Math.PI);
        const tipX = tn.x + tn.dir * tn.curReach;
        for (const f of living) {
          if (!tn.hitSet.has(f.id) && distToSeg(f.hip.x, f.hip.y, tn.x, tn.y, tipX, tn.y) < 38 * f.scale) {
            tn.hitSet.add(f.id);
            dealDamage(null, f, tn.dmg, f.hip.x, f.hip.y, tn.dir * 22, -11, true, 'hit', 'QUÉT!', 'lLeg', true);
          }
        }
      }
      if (tn.life <= 0) boss.tentacles.splice(i, 1);
    }
  }

  function drawBoss(ctx) {
    if (!boss || boss.dead) return;

    // 1. Xúc tu trồi đất & quét sàn
    for (const tn of boss.tentacles) {
      if (tn.warn > 0) {
        const p = 1 - tn.warn / tn.maxWarn;
        ctx.save();
        ctx.strokeStyle = `rgba(232,121,249,${0.4 + p * 0.55})`;
        ctx.lineWidth = 3.5;
        if (tn.kind === 'spike') {
          ctx.beginPath(); ctx.ellipse(tn.x, FLOOR - 3, 36 * (1.25 - p * 0.4), 9, 0, 0, 6.283); ctx.stroke();
        } else {
          ctx.setLineDash([12, 8]);
          ctx.beginPath(); ctx.moveTo(tn.x, tn.y); ctx.lineTo(tn.x + tn.dir * tn.reach, tn.y); ctx.stroke();
        }
        ctx.restore();
        continue;
      }
      const p = 1 - tn.life / tn.maxLife;
      if (tn.kind === 'spike') {
        const hMul = p < 0.28 ? (p / 0.28) : (p > 0.72 ? (1 - p) / 0.28 : 1);
        const curY = tn.y + (tn.ty - tn.y) * hMul;
        const w1 = Math.sin(simTime * 14 + tn.x) * 34;
        drawEldritchTentacle(ctx, tn.x, tn.y + 8, tn.x + w1, tn.y - (tn.y - curY) * 0.35, tn.x - w1 * 0.8, tn.y - (tn.y - curY) * 0.72, tn.x, curY, 36, 3, '#1e0b36', '#a855f7', '#f5d0fe', '#4c1d95', tn.x);
      } else {
        const tipX = tn.x + tn.dir * tn.curReach;
        const mx = (tn.x + tipX) * 0.5;
        drawEldritchTentacle(ctx, tn.x, tn.y + 8, tn.x + tn.dir * tn.curReach * 0.3, tn.y - 38, mx + tn.dir * tn.curReach * 0.2, tn.y + 10, tipX, tn.y - 10, 34, 4, '#1e0b36', '#c084fc', '#f5d0fe', '#581c87', tn.dir);
      }
    }

    // 2. Xúc tu trói người que
    for (const g of boss.grabs) {
      if (!g.target || g.target.dead) continue;
      drawEldritchTentacle(ctx, boss.x, boss.y - 24, boss.x + (g.target.hip.x - boss.x) * 0.35, boss.y - 210, g.target.hip.x, boss.y - 140, g.target.hip.x, g.target.hip.y, 26, 5, '#2e1065', '#e879f9', '#f5d0fe', '#7e22ce', g.target.id);
    }

    // 3. Bọ vực thẳm có càng & mắt phát sáng
    for (const m of boss.minions) {
      ctx.save();
      ctx.translate(m.x, m.y);
      if (m.dir === -1) ctx.scale(-1, 1);
      ctx.strokeStyle = '#7e22ce'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      const st = Math.sin(m.phase) * 7;
      ctx.beginPath(); ctx.moveTo(-12, 4); ctx.lineTo(-18 - st, 16); ctx.moveTo(-2, 6); ctx.lineTo(-2 + st, 16); ctx.moveTo(8, 4); ctx.lineTo(14 - st, 16); ctx.stroke();
      ctx.fillStyle = '#1e0b36'; ctx.strokeStyle = '#e879f9'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(0, 0, 20, 12, 0, 0, 6.283); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f43f5e'; ctx.beginPath(); ctx.arc(10, -4, 3.5, 0, 6.283); ctx.fill();
      ctx.restore();
    }

    // 4. Tia Laser Mắt Vực Thẳm
    if (boss.beamCharge) {
      ctx.save();
      ctx.strokeStyle = 'rgba(244,63,94,.8)';
      ctx.lineWidth = 2.6;
      ctx.setLineDash([14, 8]);
      ctx.beginPath(); ctx.moveTo(boss.headX, boss.headY); ctx.lineTo(boss.headX + Math.cos(boss.beamCharge.ang) * 1800, boss.headY + Math.sin(boss.beamCharge.ang) * 1800); ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(boss.headX, boss.headY, 22 + Math.sin(simTime * 28) * 5, 0, 6.283); ctx.stroke();
      ctx.restore();
    }
    if (boss.beamFire) {
      const a = clamp(boss.beamFire.life / boss.beamFire.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = a; ctx.lineCap = 'round';
      ctx.strokeStyle = '#a855f7'; ctx.lineWidth = 68 * a;
      ctx.beginPath(); ctx.moveTo(boss.beamFire.x1, boss.beamFire.y1); ctx.lineTo(boss.beamFire.x2, boss.beamFire.y2); ctx.stroke();
      ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 36 * a; ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 14 * a; ctx.stroke();
      ctx.restore();
    }

    // 5. Thân Boss
    const sx = boss.x + (Math.random() - 0.5) * boss.shakeAmt;
    const sy = boss.y + (Math.random() - 0.5) * boss.shakeAmt;
    const flash = boss.hurtFlash > 0.25;
    const ratio = boss.hp / boss.maxHp;
    const rx = 114, ry = 148;
    const pulse = 1 + Math.sin(simTime * (boss.invulnTimer > 0 ? 18 : 3.5)) * 0.015;

    ctx.save();
    ctx.translate(sx, sy);

    // Xoáy hút Phase 3
    if (boss.vortexTimer > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(244,63,94,.65)'; ctx.lineWidth = 5;
      ctx.rotate(simTime * 11); ctx.setLineDash([30, 16]);
      ctx.beginPath(); ctx.arc(0, -16, 195 + Math.sin(simTime * 22) * 18, 0, 6.283); ctx.stroke();
      ctx.restore();
    }

    // Tổ rễ sau (chiều sâu 3D)
    for (const r of [-3, -2, 2, 3]) {
      drawEldritchTentacle(ctx, r * 24, 92, r * 48, 102, r * 72, 118, r * 115, FLOOR - sy + 4, 28, 4, '#11061e', '#581c87', null, '#2e1065', r);
    }

    if (boss.phase === 1) {
      // PHASE 1: QUẢ TRỨNG GIÁP CỔ XƯA + VẢY GIÁP + CỔ NGỮ + RỄ ÔM MẶT TRƯỚC
      ctx.save();
      ctx.scale(pulse, 2 - pulse);
      const g = ctx.createRadialGradient(-30, -48, 16, 0, 0, 170);
      g.addColorStop(0, flash ? '#ffffff' : '#6b21a8');
      g.addColorStop(0.45, flash ? '#e9d5ff' : '#240b46');
      g.addColorStop(1, '#080312');
      ctx.fillStyle = g;
      ctx.strokeStyle = boss.invulnTimer > 0 ? '#fef08a' : '#a855f7';
      ctx.lineWidth = 4.5;
      eggPath(ctx, rx, ry);
      ctx.fill();
      ctx.stroke();

      // Vảy giáp, ấn ký cổ ngữ & vết nứt nóng rực (clip chuẩn trong vỏ!)
      ctx.save();
      eggPath(ctx, rx - 3, ry - 3);
      ctx.clip();
      ctx.strokeStyle = 'rgba(192,132,252,.22)'; ctx.lineWidth = 2.5;
      for (let y = -110; y <= 95; y += 34) {
        ctx.beginPath(); ctx.moveTo(-rx, y); ctx.quadraticCurveTo(0, y + 26, rx, y); ctx.stroke();
      }
      // Lõi tim cổ ngữ phát sáng nhịp nhàng ở giữa trứng
      const rGlow = 0.25 + Math.abs(Math.sin(simTime * 3.2)) * 0.45;
      ctx.strokeStyle = `rgba(232,121,249,${rGlow})`; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(0, -18, 28, 0, 6.283); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -54); ctx.lineTo(0, 18); ctx.moveTo(-34, -18); ctx.lineTo(34, -18); ctx.stroke();

      // Vết nứt tăng dần theo HP đã mất (100% -> 1%)
      const dmgProg = clamp(1 - ratio, 0, 1);
      const crackCount = Math.floor(dmgProg * boss.cracksP1.length);
      if (crackCount > 0) {
        setGlow(ctx, '#f43f5e', 18);
        for (let i = 0; i < crackCount; i++) {
          const pts = boss.cracksP1[i];
          ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 5.5;
          ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
          for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k].x, pts[k].y);
          ctx.stroke();
          ctx.strokeStyle = '#fff1f2'; ctx.lineWidth = 1.8; ctx.stroke();
        }
      }
      ctx.restore();
      ctx.restore();

      // Rễ bám ôm trước mặt đáy trứng (tạo chiều sâu)
      for (const r of [-1.4, 0, 1.4]) {
        drawEldritchTentacle(ctx, r * 28, 108, r * 36, 76, r * 52, 92, r * 72, FLOOR - sy + 4, 22, 4, '#18082b', '#7e22ce', '#d8b4fe', null, r + 9);
      }
    } else if (boss.phase === 2) {
      // PHASE 2: ĐẠI KÉN NỨT TOÁC — ÁC QUỶ CÓ SỪNG LÓ ĐẦU RA + XÚC TU HỮU CƠ
      for (const sd of [-1, 1]) {
        for (let k = 0; k < 2; k++) {
          const wv = Math.sin(simTime * 5.2 + k * 1.8 + sd) * 32;
          drawEldritchTentacle(
            ctx, sd * 44, -18 + k * 24,
            sd * 115, -110 + k * 42 + wv,
            sd * 185, -30 + k * 55 - wv,
            sd * (235 + k * 35), -58 + k * 78 + wv * 0.6,
            30, 3.5, '#1e0b36', '#d946ef', '#f5d0fe', '#7e22ce', k + sd
          );
        }
      }

      // Đầu quái vật có sừng & giáp xương ló ra
      const bob = Math.sin(simTime * 4) * 5;
      ctx.save();
      ctx.translate(0, -56 + bob);
      for (const sd of [-1, 1]) drawHorn(ctx, sd * 34, -36, 86, sd * 48, 22, '#090312', '#f43f5e');

      // Hộp sọ giáp nhiều mảng
      const hg = ctx.createRadialGradient(0, -18, 12, 0, -4, 76);
      hg.addColorStop(0, flash ? '#ffffff' : '#581c87');
      hg.addColorStop(0.6, flash ? '#fecdd3' : '#1b0830');
      hg.addColorStop(1, '#07020e');
      ctx.fillStyle = hg; ctx.strokeStyle = '#e879f9'; ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(0, -68); ctx.bezierCurveTo(64, -56, 74, 18, 42, 46);
      ctx.lineTo(0, 56); ctx.lineTo(-42, 46); ctx.bezierCurveTo(-74, 18, -64, -56, 0, -68);
      ctx.closePath(); ctx.fill(); ctx.stroke();

      // Mắt xếch 6 mắt
      drawEye(ctx, 0, -26, 15, 11, 0, '#ef4444');
      drawEye(ctx, -28, -10, 10, 7, 0.28, '#f43f5e');
      drawEye(ctx, 28, -10, 10, 7, -0.28, '#f43f5e');
      drawEye(ctx, -40, -26, 6, 4.5, 0.35, '#fb7185');
      drawEye(ctx, 40, -26, 6, 4.5, -0.35, '#fb7185');

      // Hàm nanh sắc
      ctx.fillStyle = '#05020a'; ctx.beginPath(); ctx.ellipse(0, 22, 30, 12, 0, 0, 6.283); ctx.fill();
      ctx.fillStyle = '#f8fafc';
      for (let fx = -22; fx <= 22; fx += 8) {
        ctx.beginPath(); ctx.moveTo(fx - 2.5, 12); ctx.lineTo(fx, 22); ctx.lineTo(fx + 2.5, 12); ctx.fill();
      }
      ctx.restore();

      // Nửa vỏ dưới có độ dày thành vỏ 3D + vết nứt clip bên trong
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(-rx * 0.96, -16);
      ctx.lineTo(-56, 20); ctx.lineTo(-14, -14); ctx.lineTo(22, 22); ctx.lineTo(62, -10); ctx.lineTo(rx * 0.96, -14);
      ctx.bezierCurveTo(rx * 1.06, ry * 0.56, rx * 0.62, ry * 1.04, 0, ry * 0.98);
      ctx.bezierCurveTo(-rx * 0.62, ry * 1.04, -rx * 1.06, ry * 0.56, -rx * 0.96, -16);
      ctx.closePath();
      ctx.fillStyle = flash ? '#e9d5ff' : '#1b0830';
      ctx.strokeStyle = boss.invulnTimer > 0 ? '#fef08a' : '#c084fc';
      ctx.lineWidth = 4;
      ctx.fill(); ctx.stroke();
      ctx.clip();
      const dmgProg2 = clamp(1 - ratio, 0, 1);
      const crackCount2 = Math.floor(dmgProg2 * boss.cracksP2.length);
      if (crackCount2 > 0) {
        setGlow(ctx, '#f43f5e', 14);
        for (let i = 0; i < crackCount2; i++) {
          const pts = boss.cracksP2[i];
          ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 4.8;
          ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y + 42);
          for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k].x, pts[k].y + 42);
          ctx.stroke();
          ctx.strokeStyle = '#fff1f2'; ctx.lineWidth = 1.6; ctx.stroke();
        }
      }
      ctx.restore();

      // Mảnh vỏ trên bật nghiêng nối bằng gân thịt
      drawEldritchTentacle(ctx, -40, -24, -55, -52, -62, -72, -52, -88, 12, 6, '#4c0519', '#f43f5e', null, null, 2);
      ctx.save();
      ctx.translate(-68, -98);
      ctx.rotate(-0.62);
      ctx.fillStyle = '#1b0830'; ctx.strokeStyle = '#c084fc'; ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(-82, 10); ctx.quadraticCurveTo(0, -124, 82, 14);
      ctx.lineTo(32, -10); ctx.lineTo(-14, 16); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.restore();
    } else {
      // PHASE 3 (PHASE CUỐI): CHÚA TỂ VỰC THẲM THOÁT XÁC HOÀN TOÀN
      // Vòng luân hồi hắc ám + mảnh giáp vỡ xoay sau lưng
      ctx.save();
      ctx.translate(0, -32);
      ctx.rotate(simTime * 0.6);
      ctx.strokeStyle = 'rgba(244,63,94,.42)'; ctx.lineWidth = 3.5;
      ctx.setLineDash([22, 14]);
      ctx.beginPath(); ctx.arc(0, 0, 146, 0, 6.283); ctx.stroke();
      ctx.setLineDash([]);
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        ctx.fillStyle = '#2e1065'; ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 2;
        ctx.save(); ctx.translate(Math.cos(a) * 146, Math.sin(a) * 146); ctx.rotate(a);
        ctx.beginPath(); ctx.moveTo(-10, -14); ctx.lineTo(14, 0); ctx.lineTo(-10, 14); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.restore();
      }
      ctx.restore();

      // 8 xúc tu khổng lồ uốn chữ S mượt như bạch tuộc thật
      for (let k = 0; k < 8; k++) {
        const sd = k < 4 ? -1 : 1;
        const idx = k % 4;
        const ph = simTime * (5.2 + idx * 0.4) + k * 1.3;
        const w1 = Math.sin(ph) * 45, w2 = Math.cos(ph * 0.85) * 42;
        const tx = sd * (205 + idx * 52);
        const ty = -145 + idx * 82 + w1 * 0.6;
        drawEldritchTentacle(
          ctx, sd * 28, -24 + idx * 18,
          sd * 105, -80 + idx * 35 + w1,
          tx * 0.72, ty - 45 - w2,
          tx, ty,
          34 - idx * 2, 3,
          idx === 1 ? '#3b071e' : '#1b0830',
          idx === 1 ? '#f43f5e' : '#a855f7',
          '#fecdd3', '#7e22ce', k
        );
      }

      // Đuôi giáp đốt phía dưới lơ lửng
      for (let sIdx = 0; sIdx < 4; sIdx++) {
        const sw = Math.sin(simTime * 4 - sIdx * 0.7) * (8 + sIdx * 4);
        ctx.fillStyle = '#140624'; ctx.strokeStyle = '#9333ea'; ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(sw, 68 + sIdx * 24, 52 - sIdx * 10, 18 - sIdx * 2, 0, 0, 6.283);
        ctx.fill(); ctx.stroke();
      }

      // 4 sừng đại quỷ phân đốt trên đỉnh đầu
      drawHorn(ctx, -44, -84, 138, -68, 28, '#090312', '#ef4444');
      drawHorn(ctx, 44, -84, 138, 68, 28, '#090312', '#ef4444');
      drawHorn(ctx, -20, -96, 86, -24, 18, '#140624', '#e879f9');
      drawHorn(ctx, 20, -96, 86, 24, 18, '#140624', '#e879f9');

      // Thân giáp ngực + Vai gai xương
      const bg = ctx.createRadialGradient(0, -34, 16, 0, -14, 128);
      bg.addColorStop(0, flash ? '#ffffff' : '#6b21a8');
      bg.addColorStop(0.5, flash ? '#fecdd3' : '#1e0836');
      bg.addColorStop(1, '#07020e');
      ctx.fillStyle = bg; ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(0, -112);
      ctx.bezierCurveTo(92, -96, 118, 12, 62, 74);
      ctx.lineTo(0, 96);
      ctx.lineTo(-62, 74);
      ctx.bezierCurveTo(-118, 12, -92, -96, 0, -112);
      ctx.closePath(); ctx.fill(); ctx.stroke();

      // Tim vực thẳm đập rực qua khe lồng ngực
      const hBeat = 16 + Math.sin(simTime * 10) * 3;
      setGlow(ctx, '#ef4444', 22);
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath(); ctx.arc(0, 50, hBeat, 0, 6.283); ctx.fill();
      ctx.shadowBlur = 0;

      // 5 mắt quỷ dữ dằn (mắt thứ 3 to giữa trán)
      drawEye(ctx, 0, -64, 18, 12, 0, '#fef08a');
      drawEye(ctx, -36, -34, 13, 8.5, 0.28, '#ef4444');
      drawEye(ctx, 36, -34, 13, 8.5, -0.28, '#ef4444');
      drawEye(ctx, -58, -50, 7, 5, 0.35, '#fb7185');
      drawEye(ctx, 58, -50, 7, 5, -0.35, '#fb7185');

      // Hàm nanh rộng gầm thét
      ctx.fillStyle = '#05020a'; ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.ellipse(0, 8, 46, 20 + Math.sin(simTime * 10) * 4, 0, 0, 6.283); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      for (let fx = -34; fx <= 34; fx += 10) {
        ctx.beginPath(); ctx.moveTo(fx - 3.5, -8); ctx.lineTo(fx, 5); ctx.lineTo(fx + 3.5, -8); ctx.fill();
        ctx.beginPath(); ctx.moveTo(fx - 3.5, 24); ctx.lineTo(fx, 13); ctx.lineTo(fx + 3.5, 24); ctx.fill();
      }
    }

    ctx.restore();
  }

  const mod = {
    id: 'tentacleEggBoss',
    tickCutscene,
    isActive() { return !!(boss && !boss.dead); },
    get boss() { return boss; },
    get matchHadBoss() { return matchHadBoss; },
    onStartMatch() {
      boss = null;
      matchHadBoss = false;
      if (isBossMap && matchConfig.spawnBoss !== false && (typeof TabsMode === 'undefined' || !TabsMode.active) && (typeof TowerMode === 'undefined' || !TowerMode.active)) {
        boss = createBoss();
        matchHadBoss = true;
      }
    },
    isFriendly(a, b) {
      if (!matchHadBoss || !a || !b) return false;
      if (typeof TabsMode !== 'undefined' && TabsMode.active) return false;
      if (typeof TowerMode !== 'undefined' && TowerMode.active) return false;
      if (a.isBoss || b.isBoss) return false;
      const aOk = fighters.includes(a) || (a.owner && fighters.includes(a.owner));
      const bOk = fighters.includes(b) || (b.owner && fighters.includes(b.owner));
      return !!(aOk && bOk);
    },
    getActivePets() {
      return (boss && !boss.dead) ? [boss] : [];
    },
    onUpdateWorld(dt, grav) {
      updateBoss(dt, grav);
    },
    onDrawWorld(ctx) {
      drawBoss(ctx);
    },
    onDrawCutscene(ctx, fc, t) {
      if (fc.type !== 'bossPhase') return false;
      ctx.save();
      ctx.fillStyle = fc.toPhase === 3 ? `rgba(42,6,22,${0.32 + Math.sin(t * Math.PI) * 0.2})` : `rgba(18,6,34,${0.3 + Math.sin(t * Math.PI) * 0.16})`;
      ctx.fillRect(-1000, 0, W + 2000, H);
      // Viền điện ảnh trên/dưới
      ctx.fillStyle = 'rgba(4,7,14,.92)';
      ctx.fillRect(-1000, 0, W + 2000, 52);
      ctx.fillRect(-1000, H - 52, W + 2000, 52);
      ctx.font = '900 22px system-ui,sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = fc.toPhase === 3 ? '#fda4af' : '#f5d0fe';
      ctx.fillText(fc.toPhase === 3 ? '⚠️ PHASE CUỐI — CHÚA TỂ VỰC THẲM THOÁT XÁC!!' : '⚠️ PHASE 2 — ĐẠI KÉN VỰC THẲM NỨT ĐÔI!!', W / 2, H - 19);
      ctx.restore();
      return true;
    },
    onFocusCamDone(done) {
      if (done.type === 'bossPhase' && boss && !boss.dead) {
        boss.invulnTimer = 0.35;
        boss.hurtFlash = 0;
      }
    },
  };

  Registry.registerModule(mod);
  return mod;
})();