'use strict';

(() => {
  const clouds = [];
  let shockLock = false;

  // Module Ma Trận Phản Ứng Nguyên Tố toàn sân
  Registry.registerModule({
    id: 'elementalReactionsModule',
    onStartMatch() { clouds.length = 0; },
    onIncomingDamage(atk, def, ctx) {
      if (shockLock || ctx.phase !== 'pre' || !def || def.dead || ctx.isDot) return false;
      const isElec = ctx.sfx === 'lightning' || ctx.sfx === 'stun'
        || ctx.popup === 'GIẬT!' || ctx.popup === 'SÉT!' || ctx.popup === 'SÉT!'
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
      if (koTimer > 0 || winnerText !== '') return;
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

  // 1. Mây Độc (Đốt nổ khi gặp Lửa · Trôi theo Gió)
  Registry.registerSkill({
    id: 'poisonCloud',
    name: 'Mây Độc (Nổ Gặp Lửa · Trôi Gió)',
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
        clouds.push({ x: opp.chest.x, y: opp.chest.y - 12, vx: f.facing * 0.9, r: 78, life: 7.5, tick: 0.3, owner: f });
        playSFX('spit');
        spawnPopup(f.head.x, f.head.y - 28, '☠️ MÂY ĐỘC!', '#4ade80', 15);
      }
    },
    onUpdateWorld(dt) {
      for (let i = clouds.length - 1; i >= 0; i--) {
        const c = clouds[i];
        c.life -= dt;
        c.tick -= dt;
        // Bị thổi dạt theo Quạt gió & Lốc gió
        for (const fn of fans) {
          if (Math.abs(c.x - (fn.x + fn.w * 0.5)) < 160) c.vx += fn.fx * 0.4;
        }
        for (const tn of tornadoes) {
          if (Math.abs(c.x - tn.x) < 120) c.vx += tn.vx * 0.35;
        }
        c.vx = clamp(c.vx, -6, 6);
        c.x = clamp(c.x + c.vx, WALL_L + 40, WALL_R - 40);

        // Kiểm tra gặp Lửa -> NỔ KHÍ ĐỘC!
        const hitFire = projectiles.some(p => ['flame', 'fireball', 'meteor'].includes(p.kind) && dist(p.x, p.y, c.x, c.y) < c.r + 24)
          || fighters.some(f => !f.dead && f.burnTimer > 0 && dist(f.chest.x, f.chest.y, c.x, c.y) < c.r + 16)
          || tornadoes.some(tn => tn.fire && Math.abs(tn.x - c.x) < c.r + 50);
        if (hitFire) {
          explodeAt(c.x, c.y, c.owner, 155, 38, 18, '#84cc16', true);
          spawnPopup(c.x, c.y - 36, '💥 NỔ KHÍ ĐỘC!', '#a3e635', 18);
          clouds.splice(i, 1);
          continue;
        }

        if (c.tick <= 0 && koTimer <= 0 && !winnerText) {
          c.tick = 0.42;
          for (const f of fighters) {
            if (f === c.owner || f.dead || isGodLike(f) || Registry.isFriendly(c.owner, f)) continue;
            if (f.skills.has('ironBody')) continue; // Người sắt không thở độc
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
        ctx.save();
        ctx.globalAlpha = clamp(c.life * 0.6, 0, 0.55);
        const g = ctx.createRadialGradient(c.x, c.y, 10, c.x, c.y, c.r);
        g.addColorStop(0, '#4ade80'); g.addColorStop(0.6, '#15803d'); g.addColorStop(1, 'rgba(21,128,61,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(c.x, c.y, c.r, 0, 6.283); ctx.fill();
        ctx.restore();
      }
    },
  });

  // 2. Địa Chấn (Hất tung mặt đất · Phá Giáp/Băng)
  Registry.registerSkill({
    id: 'earthQuake',
    name: 'Địa Chấn (Hất Tung Mặt Đất)',
    cat: 'advanced',
    group: 'elemental',
    mp: 26,
    cd: 11.0,
    getPowerScore(cfg) { return cfg.skills.includes('earthQuake') ? 320 : 0; },
    onUpdatePassive(f, all) {
      if (!f.skills.has('earthQuake') || f.dead || koTimer > 0 || winnerText !== '') return;
      if (f.stun > 0 || f.absoluteStunTimer > 0 || !f.isGrounded() || isGravityRoom) return;
      if (f.isSkillReady('earthQuake') && Math.random() < 0.025) {
        const hasGroundEnemy = all.some(o => o !== f && !o.dead && !Registry.isFriendly(f, o) && o.isGrounded());
        if (!hasGroundEnemy) return;
        f.useSkillCost('earthQuake');
        shake = Math.max(shake, 22);
        playSFX('explode');
        addDecal(f.hip.x, FLOOR - 1, 'crack', 80);
        damageTilesAt(f.hip.x, FLOOR, 260, 1200);
        spawnRing(f.hip.x, FLOOR - 6, '#d97706', 340, 10);
        spawnPopup(f.head.x, f.head.y - 34, '🪨 ĐỊA CHẤN!!', '#fbbf24', 19);
        for (const o of all) {
          if (o === f || o.dead || Registry.isFriendly(f, o)) continue;
          if (o.isGrounded() && dist(f.hip.x, f.hip.y, o.hip.x, o.hip.y) < 380) {
            dealDamage(f, o, Math.max(18, f.stat('damage') * 1.45), o.hip.x, FLOOR - 10, Math.sign(o.hip.x - f.hip.x) * 10, -16, true, 'explode', 'HẤT TUNG!', 'lLeg', true);
          }
        }
      }
    },
  });
})();