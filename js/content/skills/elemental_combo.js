'use strict';

(() => {
  const clouds = [];
  const quakes = [];
  let shockLock = false;

  // Module Ma Trận Phản Ứng Nguyên Tố toàn sân
  Registry.registerModule({
    id: 'elementalReactionsModule',
    onStartMatch() { clouds.length = 0; },
    onIncomingDamage(atk, def, ctx) {
      if (shockLock || ctx.phase !== 'pre' || !def || def.dead || ctx.isDot) return false;
      const isElec = ctx.sfx === 'lightning' || ctx.sfx === 'stun'
        || ctx.popup === 'GIẬT!' || ctx.popup === 'SÉT!'
        || (atk && ['stunBaton', 'thorHammer'].includes(atk.weaponId));

      // Phản ứng: Ướt Sũng + Điện -> Điện Giật Lan (×1.8 dame + tê liệt + phóng tia sét sang người gần)
      if (isElec && def.wetTimer > 0) {
        def.wetTimer = 0;
        ctx.rawDmg *= 1.8;
        ctx.popup = '⚡ ĐIỆN DẪN NƯỚC ×1.8!';
        if (!isGodLike(def) && !Registry.isMinorStunImmune(def)) def.stun = Math.max(def.stun, 1.4);
        def.shockTimer = Math.max(def.shockTimer, 1.4);
        spawnRing(def.chest.x, def.chest.y, '#38bdf8', 135, 8);
        playSFX('lightning');
        shockLock = true;
        try {
          for (const o of fighters) {
            if (o === def || o === atk || o.dead || (atk && Registry.isFriendly(atk, o))) continue;
            if (dist(def.chest.x, def.chest.y, o.chest.x, o.chest.y) < 220) {
              dealDamage(atk, o, Math.max(10, ctx.rawDmg * 0.45), o.chest.x, o.chest.y, 0, -4, false, 'lightning', '⚡ GIẬT LAN!', 'torso', false);
            }
          }
        } finally { shockLock = false; }
      }
      return false;
    },
    onUpdatePassive(f, all, dt) {
      if ((f.pluginData._poisonAntiHeal || 0) > 0) {
        f.pluginData._poisonAntiHeal = Math.max(0, f.pluginData._poisonAntiHeal - dt);
      }
      // Phản ứng: Lốc Gió + Băng -> Bão Tuyết đóng băng kẻ bị cuốn!
      if (!f.dead && !isGodLike(f) && (f.freezeTimer > 0 || (f.armor && Object.values(f.armor).some(a => a.id === 'frostArmor' && a.dur > 0)))) {
        for (const tn of tornadoes) {
          if (!tn.fire && !tn.ice && Math.abs(f.hip.x - tn.x) < 90) {
            tn.ice = true;
            spawnPopup(tn.x, tn.y - 95, '❄️ BÃO TUYẾT!!', '#bae6fd', 17);
          }
        }
      }
    },
    onUpdateWorld(dt) {
      for (const tn of tornadoes) {
        if (!tn.ice) continue;
        for (const f of fighters) {
          if (f !== tn.owner && !f.dead && !isGodLike(f) && !Registry.isFriendly(tn.owner, f) && Math.abs(f.hip.x - tn.x) < 85 && Math.random() < 0.08) {
            f.freezeTimer = Math.max(f.freezeTimer, 1.1);
          }
        }
      }
    },
  });

  // 1. Mây Độc
  Registry.registerSkill({
    id: 'poisonCloud',
    name: 'Mây Độc',
    cat: 'advanced',
    group: 'elemental',
    mp: 24,
    cd: 12.0,
    getPowerScore(cfg) { return cfg.skills.includes('poisonCloud') ? 280 : 0; },
    onUpdatePassive(f, all) {
      if (!f.skills.has('poisonCloud') || f.dead || koTimer > 0 || winnerText !== '') return;
      if (f.stun > 0 || f.absoluteStunTimer > 0) return;
      if (f.isSkillReady('poisonCloud') && Math.random() < 0.025) {
        const opp = f.pickTarget(all);
        if (!opp || opp.dead || dist(f.hip.x, f.hip.y, opp.hip.x, opp.hip.y) > 480) return;
        f.useSkillCost('poisonCloud');
        clouds.push({ x: opp.chest.x, y: opp.chest.y - 12, vx: f.facing * 0.9, r: 82, life: 7.5, tick: 0.3, owner: f, seed: rand(0, 10) });
        playSFX('spit');
        spawnPopup(f.head.x, f.head.y - 28, '☠️ MÂY ĐỘC!', '#4ade80', 15);
      }
    },
    onUpdateWorld(dt) {
      for (let i = clouds.length - 1; i >= 0; i--) {
        const c = clouds[i];
        c.life -= dt; c.tick -= dt;
        for (const fn of fans) if (Math.abs(c.x - (fn.x + fn.w * 0.5)) < 160) c.vx += fn.fx * 0.4;
        for (const tn of tornadoes) if (Math.abs(c.x - tn.x) < 120) c.vx += tn.vx * 0.35;
        c.vx = clamp(c.vx, -6, 6);
        c.x = clamp(c.x + c.vx, WALL_L + 40, WALL_R - 40);

        const hitFire = projectiles.some(p => ['flame', 'fireball', 'meteor'].includes(p.kind) && dist(p.x, p.y, c.x, c.y) < c.r + 24)
          || fighters.some(f => !f.dead && f.burnTimer > 0 && dist(f.chest.x, f.chest.y, c.x, c.y) < c.r + 16)
          || tornadoes.some(tn => tn.fire && Math.abs(tn.x - c.x) < c.r + 50);
        if (hitFire) {
          explodeAt(c.x, c.y, c.owner, 155, 38, 18, '#84cc16', true);
          clouds.splice(i, 1); continue;
        }

        if (c.tick <= 0 && koTimer <= 0 && !winnerText) {
          c.tick = 0.42;
          for (const f of fighters) {
            if (f === c.owner || f.dead || isGodLike(f) || Registry.isFriendly(c.owner, f) || f.skills.has('ironBody')) continue;
            if (dist(f.chest.x, f.chest.y, c.x, c.y) < c.r + 18 * f.scale) {
              const dmg = Math.max(3, f.totalMaxHp() * 0.015);
              dealDamage(c.owner, f, dmg, f.chest.x, f.chest.y, 0, 0, false, 'hit', null, 'torso', false, false, true, false, false, true);
              f.pluginData._poisonAntiHeal = 2.0;
            }
          }
        }
        if (c.life <= 0) clouds.splice(i, 1);
      }
    },
    onDrawWorld(ctx) {
      for (const c of clouds) {
        const a = clamp(c.life * 0.75, 0, 0.85);
        ctx.save();
        ctx.translate(c.x, c.y);
        for (let k = 0; k < 7; k++) {
          const ang = k * 0.9 + simTime * (k % 2 ? 0.8 : -0.6) + c.seed;
          const distR = k === 0 ? 0 : c.r * 0.42;
          const lx = Math.cos(ang) * distR, ly = Math.sin(ang) * distR * 0.65;
          const lr = c.r * (k === 0 ? 0.56 : 0.42) + Math.sin(simTime * 4 + k) * 5;
          ctx.globalAlpha = a * 0.55;
          ctx.fillStyle = k % 3 === 0 ? '#3b0764' : '#14532d';
          ctx.beginPath(); ctx.arc(lx, ly, lr, 0, 6.283); ctx.fill();
          ctx.globalAlpha = a * 0.42;
          ctx.fillStyle = k % 2 === 0 ? '#22c55e' : '#84cc16';
          ctx.beginPath(); ctx.arc(lx - 4, ly - 5, lr * 0.72, 0, 6.283); ctx.fill();
        }
        for (let b = 0; b < 5; b++) {
          const pr = (simTime * 0.9 + b * 0.21 + c.seed) % 1;
          const bx = Math.sin(b * 3.1 + c.seed) * c.r * 0.55;
          const by = c.r * 0.35 - pr * c.r * 0.9;
          ctx.globalAlpha = a * (1 - pr);
          ctx.strokeStyle = '#bef264'; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.arc(bx, by, 3.5 + (b % 3) * 1.5, 0, 6.283); ctx.stroke();
        }
        ctx.restore();
      }
    },
  });

  // 2. Địa Chấn
  Registry.registerSkill({
    id: 'earthQuake',
    name: 'Địa Chấn',
    cat: 'advanced',
    group: 'elemental',
    mp: 26,
    cd: 11.0,
    getPowerScore(cfg) { return cfg.skills.includes('earthQuake') ? 320 : 0; },
    onStartMatch() { quakes.length = 0; },
    onUpdatePassive(f, all) {
      if (!f.skills.has('earthQuake') || f.dead || koTimer > 0 || winnerText !== '') return;
      if (f.stun > 0 || f.absoluteStunTimer > 0 || !f.isGrounded() || isGravityRoom) return;
      if (f.isSkillReady('earthQuake') && Math.random() < 0.025) {
        const hasGroundEnemy = all.some(o => o !== f && !o.dead && !Registry.isFriendly(f, o) && o.isGrounded());
        if (!hasGroundEnemy) return;
        f.useSkillCost('earthQuake');
        shake = Math.max(shake, 22);
        playSFX('explode');
        addDecal(f.hip.x, FLOOR - 1, 'crack', 95);
        damageTilesAt(f.hip.x, FLOOR, 260, 1200);
        const rocks = Array.from({ length: 10 }, (_, k) => ({
          x: f.hip.x + (k - 4.5) * 32 + rand(-10, 10),
          y: FLOOR - 4,
          vx: (k - 4.5) * 1.8 + rand(-2, 2),
          vy: -rand(9, 17),
          rot: rand(0, 6), vr: rand(-0.25, 0.25),
          sz: rand(8, 16),
        }));
        quakes.push({ x: f.hip.x, y: FLOOR, life: 0.75, maxLife: 0.75, rocks });
        for (const o of all) {
          if (o === f || o.dead || Registry.isFriendly(f, o)) continue;
          if (o.isGrounded() && dist(f.hip.x, f.hip.y, o.hip.x, o.hip.y) < 380) {
            dealDamage(f, o, Math.max(18, f.stat('damage') * 1.45), o.hip.x, FLOOR - 10, Math.sign(o.hip.x - f.hip.x) * 11, -17, true, 'explode', null, 'lLeg', true);
          }
        }
      }
    },
    onUpdateWorld(dt, grav) {
      for (let i = quakes.length - 1; i >= 0; i--) {
        const q = quakes[i];
        q.life -= dt;
        for (const rk of q.rocks) {
          rk.vy += (isGravityRoom ? 0.1 : grav * 0.85);
          rk.x += rk.vx; rk.y += rk.vy; rk.rot += rk.vr;
          if (rk.y > FLOOR - 3) { rk.y = FLOOR - 3; rk.vy = -rk.vy * 0.3; rk.vx *= 0.65; }
        }
        if (q.life <= 0) quakes.splice(i, 1);
      }
    },
    onDrawWorld(ctx) {
      for (const q of quakes) {
        const p = 1 - q.life / q.maxLife;
        const a = clamp(q.life / q.maxLife, 0, 1);
        const span = p * 340;
        ctx.save();
        ctx.globalAlpha = a;
        for (const dir of [-1, 1]) {
          ctx.fillStyle = '#78350f'; ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(q.x, q.y);
          for (let k = 1; k <= 6; k++) {
            const sx = q.x + dir * (span * (k / 6));
            const sh = (k % 2 === 1 ? 26 : 10) * (1 - k / 7.5) * a;
            ctx.lineTo(sx, q.y - sh);
          }
          ctx.lineTo(q.x + dir * span, q.y);
          ctx.closePath(); ctx.fill(); ctx.stroke();
        }
        for (const rk of q.rocks) {
          ctx.save();
          ctx.translate(rk.x, rk.y); ctx.rotate(rk.rot);
          ctx.fillStyle = '#57534e'; ctx.strokeStyle = '#d97706'; ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(-rk.sz, -rk.sz * 0.4); ctx.lineTo(0, -rk.sz); ctx.lineTo(rk.sz * 0.9, -rk.sz * 0.2);
          ctx.lineTo(rk.sz * 0.6, rk.sz * 0.8); ctx.lineTo(-rk.sz * 0.7, rk.sz * 0.7);
          ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
      }
    },
  });
})();