'use strict';

(() => {
  const skeletons = [];
  let skSeq = 1;

  function spawnSkeleton(owner, x, y, hpBase) {
    const hp = Math.max(85, Math.round(hpBase));
    skeletons.push({
      id: skSeq++, owner, x: clamp(x, WALL_L + 30, WALL_R - 30),
      y: isGravityRoom ? y : FLOOR - 28,
      hp, maxHp: hp, facing: owner.facing || 1,
      atkCd: 0.4, phase: rand(0, 6), swing: 0, rise: 1.0,
    });
    spawnRing(x, isGravityRoom ? y : FLOOR - 4, '#4ade80', 62, 5);
    spawnParts(x, isGravityRoom ? y : FLOOR - 6, '#4ade80', 10, 5, 18, 3);
    playSFX('demon');
  }

  Registry.registerSkill({
    id: 'necromancer',
    name: 'Chiêu Hồn Sư',
    cat: 'advanced',
    group: 'summon',
    mp: 0,
    cd: 999,
    passive: true,
    getPowerScore(cfg) { return cfg.skills.includes('necromancer') ? 3200 : 0; },
    onStartMatch() { skeletons.length = 0; skSeq = 1; },
    onInitFighter(f) {
      f.pluginData._necroCd = 3.0;
    },
    onUpdatePassive(f, all, dt) {
      if (!f.skills.has('necromancer') || f.dead || koTimer > 0 || winnerText !== '') return;
      if (f.stun > 0 || f.absoluteStunTimer > 0) return;
      const myCount = skeletons.filter(s => s.owner === f).length;
      if (myCount >= 6 || skeletons.length >= 18) return;

      const d = f.pluginData;
      d._necroCd -= dt;
      if (d._necroCd > 0) return;

      // Ưu tiên 1: Dựng xác chết trên chiến trường thành Bộ Xương!
      const corpse = all.find(o => o !== f && o.dead && !o.voidDead && !o.corpseEaten
        && !o.pluginData._necroRaised
        && !o.godWaiting && !o.trueGodWaiting && !o.evilWaiting && !o.bloodGodWaiting && !o.portalGodWaiting
        && !Registry.isWaitingRevive(o));
      if (corpse) {
        corpse.pluginData._necroRaised = true;
        d._necroCd = 4.2;
        spawnSkeleton(f, corpse.hip.x, corpse.hip.y, Math.max(110, corpse.totalMaxHp() * 0.35));
        spawnPopup(corpse.hip.x, corpse.hip.y - 34, '💀 HỒI SINH BỘ XƯƠNG!', '#4ade80', 14);
        return;
      }

      // Ưu tiên 2: Nếu chưa có xác, tự gọi 1 Bộ Xương trồi lên từ đất (để kèo 1v1 vẫn ngon)
      d._necroCd = 7.2;
      spawnSkeleton(f, f.hip.x + f.facing * 65, f.hip.y, f.totalMaxHp() * 0.32);
      spawnPopup(f.head.x, f.head.y - 28, '💀 TRIỆU HỒI XƯƠNG!', '#86efac', 14);
    },
    onUpdateWorld(dt) {
      for (let i = skeletons.length - 1; i >= 0; i--) {
        const s = skeletons[i];
        s.rise = Math.max(0, s.rise - dt * 2.5);
        s.swing = Math.max(0, s.swing - dt * 4);
        s.atkCd = Math.max(0, s.atkCd - dt);
        if (s.hp <= 0 || !s.owner || s.owner.dead || koTimer > 0 || winnerText !== '') {
          if (s.hp <= 0) spawnParts(s.x, s.y - 10, '#e7e5e4', 10, 6, 16, 3);
          skeletons.splice(i, 1); continue;
        }
        // Dính sát thương từ đòn/đạn địch
        for (let pi = projectiles.length - 1; pi >= 0; pi--) {
          const pr = projectiles[pi];
          if (pr.owner === s.owner || Registry.isFriendly(s.owner, pr.owner)) continue;
          if (dist(pr.x, pr.y, s.x, s.y - 12) < 22 + pr.r) {
            const mult = (pr.kind === 'divineArrow' || pr.kind === 'godWeapon') ? 2.5 : 1.0;
            s.hp -= (pr.dmg || 8) * mult;
            if (['rocket', 'fireball', 'meteor', 'dragonMeteor'].includes(pr.kind)) {
              explodeAt(pr.x, pr.y, pr.owner, 115, pr.dmg, 14, pr.color || '#f97316', true);
            }
            projectiles.splice(pi, 1);
            break;
          }
        }
        if (s.hp <= 0) continue;

        const opp = fighters.filter(f => f !== s.owner && !f.dead && !Registry.isFriendly(s.owner, f))
          .sort((a, b) => dist(s.x, s.y, a.hip.x, a.hip.y) - dist(s.x, s.y, b.hip.x, b.hip.y))[0];
        if (opp) {
          const dx = opp.hip.x - s.x;
          s.facing = dx >= 0 ? 1 : -1;
          if (Math.abs(dx) > 40) {
            s.x = clamp(s.x + s.facing * 4.2, WALL_L + 24, WALL_R - 24);
            s.phase += dt * 14;
          } else if (s.atkCd <= 0) {
            s.atkCd = 0.78; s.swing = 1.0;
            const dmg = Math.max(7, s.owner.stat('damage') * 0.45);
            dealDamage(s.owner, opp, dmg, opp.chest.x, opp.chest.y, s.facing * 5, -2, false, 'hit', null, 'torso', true);
            // Bị đối thủ cầm Vũ khí Bạc / Thánh Kiếm đánh trả
            if (opp.weaponId && ['silverSword', 'holySword', 'hammer'].includes(opp.weaponId) && opp.isAttackActive()) {
              s.hp -= s.maxHp * 0.55;
            }
          }
        }
      }
    },
    onDrawWorld(ctx) {
      for (const s of skeletons) {
        const yOff = s.rise * 26;
        const st = Math.sin(s.phase) * 6;
        ctx.save(); ctx.translate(s.x, s.y + yOff);
        // Chân xương
        ctx.strokeStyle = '#e7e5e4'; ctx.lineWidth = 3; ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-3, 2); ctx.lineTo(-4 - st, 22);
        ctx.moveTo(3, 2); ctx.lineTo(4 + st, 22);
        // Xương sống & xương sườn
        ctx.moveTo(0, -14); ctx.lineTo(0, 3);
        for (const ry of [-10, -5, 0]) { ctx.moveTo(-6, ry); ctx.lineTo(6, ry); }
        ctx.stroke();
        // Đầu lâu
        ctx.fillStyle = '#f5f5f4'; ctx.strokeStyle = '#1c1917'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(0, -22, 8.5, 0, 6.283); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#0f172a';
        ctx.beginPath(); ctx.arc(s.facing * 2.5 - 2.8, -22, 1.9, 0, 6.283); ctx.arc(s.facing * 2.5 + 2.8, -22, 1.9, 0, 6.283); ctx.fill();
        ctx.fillStyle = '#4ade80';
        ctx.beginPath(); ctx.arc(s.facing * 2.5 - 2.8, -22, 0.9, 0, 6.283); ctx.arc(s.facing * 2.5 + 2.8, -22, 0.9, 0, 6.283); ctx.fill();
        // Kiếm xương gỉ
        ctx.save(); ctx.translate(s.facing * 6, -8); ctx.rotate(s.facing * (-0.3 + s.swing * 1.4));
        ctx.fillStyle = '#94a3b8'; ctx.fillRect(0, -2, 20, 4);
        ctx.fillStyle = '#4ade80'; ctx.fillRect(-1, -5, 3, 10);
        ctx.restore();
        // Thanh máu mini trên đầu Bộ Xương
        ctx.fillStyle = 'rgba(0,0,0,.65)'; ctx.fillRect(-12, -36, 24, 3.5);
        ctx.fillStyle = (s.owner && s.owner.color) || '#4ade80';
        ctx.fillRect(-12, -36, 24 * clamp(s.hp / s.maxHp, 0, 1), 3.5);
        ctx.restore();
      }
    },
    onDrawFighter(ctx, f) {
      if (!f.skills.has('necromancer') || f.voidDead || f.pixelTimer > 0) return;
      const s = f.scale, eaten = f.eatenParts || {};
      ctx.save();
      if (!eaten.torso) {
        const mx = (f.hip.x + f.chest.x) * 0.5, my = (f.hip.y + f.chest.y) * 0.5;
        ctx.save(); ctx.translate(mx, my);
        ctx.rotate(Math.atan2(f.chest.y - f.hip.y, f.chest.x - f.hip.x) + Math.PI / 2);
        ctx.fillStyle = '#1e1b4b'; ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 1.5 * s;
        ctx.beginPath();
        ctx.moveTo(-8 * s, -15 * s); ctx.lineTo(8 * s, -15 * s);
        ctx.lineTo(14 * s, 26 * s); ctx.lineTo(4 * s, 22 * s); ctx.lineTo(0, 27 * s); ctx.lineTo(-5 * s, 22 * s); ctx.lineTo(-14 * s, 26 * s);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.restore();
      }
      if (!eaten.head) {
        const ha = Math.atan2(f.head.y - f.chest.y, f.head.x - f.chest.x) + Math.PI / 2;
        const r = f.head.r;
        ctx.save(); ctx.translate(f.head.x, f.head.y); ctx.rotate(ha);
        // Mũ trùm lớn ôm kín đầu + chóp rủ ra sau lưng
        ctx.fillStyle = '#0f172a'; ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 1.5 * s;
        ctx.beginPath();
        ctx.moveTo(-f.facing * r * 1.4, r * 0.95);
        ctx.quadraticCurveTo(-f.facing * r * 1.8, -r * 0.9, 0, -r * 1.45);
        ctx.quadraticCurveTo(f.facing * r * 1.35, -r * 1.05, f.facing * r * 1.1, r * 0.78);
        ctx.lineTo(f.facing * r * 0.2, r * 0.95);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        if (!f.dead) {
          ctx.fillStyle = '#4ade80'; setGlow(ctx, '#4ade80', 10);
          ctx.beginPath(); ctx.arc(f.facing * 4.5 * s, 0.5 * s, 2.5 * s, 0, 6.283); ctx.fill();
        }
        ctx.restore();
      }
      ctx.restore();
    },
    getHUDTags(f) { return f.skills.has('necromancer') ? ' 💀' : ''; },
  });
})();
