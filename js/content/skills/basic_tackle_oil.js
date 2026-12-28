'use strict';

(() => {
  const oilBottles = [];

  // Module xử lý hiệu ứng Dính Dầu trên nạn nhân
  Registry.registerModule({
    id: 'oilDebuffModule',
    onCalcStat(f, key, val) {
      if (f && f.pluginData && (f.pluginData._oiledTimer || 0) > 0 && key === 'speed') {
        return Math.max(0.2, val * 0.75);
      }
      return val;
    },
    onUpdatePassive(f, all, dt) {
      const d = f.pluginData;
      if ((d._oiledTimer || 0) <= 0) return;
      d._oiledTimer = Math.max(0, d._oiledTimer - dt);

      // Sóng Thần (Ướt Sũng) rửa trôi dầu
      if (f.wetTimer > 0) {
        d._oiledTimer = 0;
        spawnPopup(f.head.x, f.head.y - 24, 'RỬA TRÔI DẦU!', '#7dd3fc', 12);
        return;
      }
      // Dầu + Lửa -> BÙNG NỔ HỎA HOẠN!
      if (f.burnTimer > 0 && !f.dead) {
        d._oiledTimer = 0;
        f.burnTimer = Math.max(f.burnTimer, 5.0);
        explodeAt(f.chest.x, f.chest.y, f.burnOwner || null, 115, 28, 15, '#f97316', true);
        spawnPopup(f.head.x, f.head.y - 34, '💥 BÙNG CHÁY DẦU!', '#fb923c', 17);
      } else if (!f.dead && Math.random() < 0.14) {
        spawnParts(f.chest.x + rand(-10, 10), f.chest.y + rand(-10, 10), '#1e293b', 1, 1.5, 14, 2.8);
      }
    },
    onDrawFighter(ctx, f) {
      if (f.dead || f.voidDead || (f.pluginData._oiledTimer || 0) <= 0) return;
      const s = f.scale;
      const mx = (f.hip.x + f.chest.x) * 0.5, my = (f.hip.y + f.chest.y) * 0.5;
      const pts = [
        [f.chest.x + f.facing * 2 * s, f.chest.y + 3 * s, 3.2],
        [mx - 4 * s, my - 2 * s, 2.8],
        [mx + 3 * s, my + 5 * s, 3.5],
        [f.hip.x - f.facing * 2 * s, f.hip.y - 2 * s, 2.6],
        [f.rElbow.x, f.rElbow.y + 2 * s, 2.2],
        [f.head.x + f.facing * 3 * s, f.head.y + 4 * s, 2.0],
      ];
      ctx.save();
      for (let i = 0; i < pts.length; i++) {
        const [ox, oy, r] = pts[i];
        const drip = ((simTime * 18 + i * 3) % 6) * s * 0.5;
        ctx.fillStyle = 'rgba(15,23,42,.88)';
        ctx.beginPath();
        ctx.ellipse(ox, oy + drip, r * s, r * 1.35 * s, 0, 0, 6.283);
        ctx.fill();
        ctx.fillStyle = 'rgba(148,163,184,.55)';
        ctx.beginPath();
        ctx.arc(ox - r * 0.3 * s, oy + drip - r * 0.4 * s, r * 0.3 * s, 0, 6.283);
        ctx.fill();
      }
      ctx.restore();
    },
  });

  // 1. Ném Dầu (-25% tốc chạy · Cháy nổ khi gặp Lửa)
  Registry.registerSkill({
    id: 'oilThrow',
    name: 'Ném Dầu (Chậm · Nổ Gặp Lửa)',
    cat: 'basic',
    group: 'basic',
    mp: 14,
    cd: 8.5,
    getPowerScore(cfg) { return cfg.skills.includes('oilThrow') ? 110 : 0; },
    onStartMatch() { oilBottles.length = 0; },
    onUpdatePassive(f, all) {
      if (!f.skills.has('oilThrow') || f.dead || koTimer > 0 || winnerText !== '') return;
      if (f.stun > 0 || f.absoluteStunTimer > 0) return;
      if (f.isSkillReady('oilThrow') && Math.random() < 0.028) {
        const opp = f.pickTarget(all);
        if (!opp || opp.dead || dist(f.hip.x, f.hip.y, opp.hip.x, opp.hip.y) > 460) return;
        f.useSkillCost('oilThrow');
        const a = Math.atan2(opp.chest.y - f.rHand.y - 28, opp.chest.x - f.rHand.x);
        oilBottles.push({ owner: f, x: f.rHand.x, y: f.rHand.y, vx: Math.cos(a) * 15, vy: Math.sin(a) * 15 - 3, rot: 0, life: 2.2 });
        playSFX('slipper');
        spawnPopup(f.head.x, f.head.y - 24, '🛢️ NÉM DẦU!', '#94a3b8', 13);
      }
    },
    onUpdateWorld(dt, grav) {
      for (let i = oilBottles.length - 1; i >= 0; i--) {
        const b = oilBottles[i];
        b.life -= dt;
        b.vy += (isGravityRoom ? 0.04 : grav * 0.4);
        b.x += b.vx; b.y += b.vy; b.rot += 0.25;
        let hit = false;
        for (const f of fighters) {
          if (f === b.owner || f.dead || Registry.isFriendly(b.owner, f)) continue;
          if (dist(b.x, b.y, f.chest.x, f.chest.y) < 32 * f.scale) {
            hit = true;
            if (!isGodLike(f)) {
              f.pluginData._oiledTimer = 8.0;
              spawnPopup(f.head.x, f.head.y - 28, '🛢️ DÍNH DẦU (-25% TỐC)!', '#cbd5e1', 14);
            }
            spawnParts(b.x, b.y, '#0f172a', 14, 7, 18, 3.5);
            playSFX('shatter');
            break;
          }
        }
        const sy = getSurf(b.x, b.y);
        if (hit || b.life <= 0 || b.y > sy - 6) {
          if (!hit) { spawnParts(b.x, b.y, '#0f172a', 10, 5, 16, 3); playSFX('shatter'); }
          oilBottles.splice(i, 1);
        }
      }
    },
    onDrawWorld(ctx) {
      for (const b of oilBottles) {
        ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.rot);
        ctx.fillStyle = '#0f172a'; ctx.strokeStyle = '#fb923c'; ctx.lineWidth = 1.6;
        ctx.fillRect(-9, -6, 18, 12); ctx.strokeRect(-9, -6, 18, 12);
        ctx.restore();
      }
    },
  });

  // 2. Húc Vai (Tăng dame theo độ trâu giáp đang mặc)
  Registry.registerSkill({
    id: 'tackle',
    name: 'Húc Vai (Cộng Dame Theo Giáp)',
    cat: 'basic',
    group: 'basic',
    mp: 0,
    cd: 6.5,
    getPowerScore(cfg) { return cfg.skills.includes('tackle') ? 95 : 0; },
    onUpdatePassive(f, all, dt) {
      if (!f.skills.has('tackle') || f.dead || koTimer > 0 || winnerText !== '') return;
      const d = f.pluginData;
      if ((d._tackleTimer || 0) > 0) {
        d._tackleTimer -= dt;
        addV(f.hip, f.facing * 2.4, 0);
        f.pushAfterimage(0.25);
        for (const o of all) {
          if (o === f || o.dead || Registry.isFriendly(f, o) || d._tackleHit.has(o.id)) continue;
          if (dist(f.chest.x, f.chest.y, o.chest.x, o.chest.y) < 42 * Math.max(f.scale, o.scale)) {
            d._tackleHit.add(o.id);
            const armorPieces = PART_KEYS.filter(pk => f.armor[pk].id !== 'none' && f.armor[pk].dur > 0).length;
            const bonus = 1 + armorPieces * 0.18;
            dealDamage(f, o, f.stat('damage') * 1.35 * bonus, o.chest.x, o.chest.y, f.facing * 20, -9, true, 'hit', '💥 HÚC VAI!', 'torso', true, true);
            d._tackleTimer = 0;
            break;
          }
        }
        return;
      }
      if (f.stun > 0 || f.absoluteStunTimer > 0 || f.ridingDragon || !f.isGrounded()) return;
      if (f.isSkillReady('tackle') && Math.random() < 0.03) {
        const opp = f.pickTarget(all);
        if (!opp || opp.dead) return;
        const dd = dist(f.hip.x, f.hip.y, opp.hip.x, opp.hip.y);
        if (dd > 65 && dd < 230) {
          f.useSkillCost('tackle');
          f.facing = opp.hip.x >= f.hip.x ? 1 : -1;
          d._tackleTimer = 0.35;
          d._tackleHit = new Set();
          spawnPopup(f.head.x, f.head.y - 26, 'HÚC VAI!', '#bae6fd', 14);
        }
      }
    },
  });
})();