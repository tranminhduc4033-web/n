'use strict';

(() => {
  function isWolf(f) {
    return !!(f && (f.werewolfActive || (f.pluginData && f.pluginData._msTransformed)));
  }

  Registry.registerWeapon({
    id: 'silverSword',
    name: 'Kiếm Bạc',
    type: 'melee',
    range: 68,
    dmg: 1.48,
    kb: 1.38,
    cd: 0.42,
    critBonus: 12,
    color: '#f8fafc',
    onIncomingDamage(atk, def, ctx) {
      if (ctx.phase === 'pre' && atk && atk.weaponId === 'silverSword' && ctx.isMeleeBody && !ctx.isDot && isWolf(def)) {
        ctx.rawDmg *= 3.2;
        ctx.forceCrit = true;
        ctx.ignoreArmor = true;
        ctx.popup = '⚔️ TRẢM SÓI ×3.2!';
        ctx.sfx = 'slashCrit';
      }
      return false;
    },
    onHit(atk, def, dmg, info) {
      if (!atk || atk.weaponId !== 'silverSword' || !def || def.dead || info.isDot || !info.isMeleeBody) return;
      if (isWolf(def)) {
        def.pluginData._silverBurnTimer = Math.max(def.pluginData._silverBurnTimer || 0, 5.0);
        // Cắt thêm 7% MaxHP chuẩn lên Sói & 35% tỉ lệ chặt gãy 1 chi
        const burn = Math.max(8, def.totalMaxHp() * 0.07);
        const pk = info.partKey || 'torso';
        if (def.pixelTimer > 0) {
          def.pixelHp = Math.max(0, def.pixelHp - burn);
          def.hp = Math.max(0, Math.round(def.pixelHp));
        } else if (['lArm', 'rArm', 'lLeg', 'rLeg'].includes(pk) && !def.parts[pk].broken && Math.random() < 0.35) {
          def.parts[pk].hp = 0; def.parts[pk].broken = true;
          def.hp = Math.max(0, Math.round(def.totalHp()));
          spawnPopup(def.head.x, def.head.y - 34, `CHÉM ĐỨT ${PART_LABELS[pk].toUpperCase()}!`, '#f8fafc', 15);
        } else {
          def.parts[pk].hp = Math.max(0, def.parts[pk].hp - burn);
          def.hp = Math.max(0, Math.round(def.totalHp()));
        }
        if (!def.dead) def.stun = Math.max(def.stun, 0.45);
        spawnParts(info.ix, info.iy, '#f8fafc', 12, 7, 20, 3.5);
        checkDeathOrAnime(def);
      }
    },
    onDrawWeapon(ctx, fighter, w, s) {
      setGlow(ctx, '#e2e8f0', 14);
      ctx.fillStyle = '#334155';
      ctx.fillRect(-10 * s, -3 * s, 14 * s, 6 * s);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(3 * s, -10 * s, 4.5 * s, 20 * s);

      const g = ctx.createLinearGradient(7 * s, -3 * s, w.range * s, 3 * s);
      g.addColorStop(0, '#cbd5e1');
      g.addColorStop(0.5, '#ffffff');
      g.addColorStop(1, '#e2e8f0');
      ctx.fillStyle = fighter.weaponUpgraded ? '#fef08a' : g;
      ctx.beginPath();
      ctx.moveTo(7 * s, -5 * s);
      ctx.lineTo((w.range - 8) * s, -3.5 * s);
      ctx.lineTo(w.range * s, 0);
      ctx.lineTo((w.range - 8) * s, 3.5 * s);
      ctx.lineTo(7 * s, 5 * s);
      ctx.closePath();
      ctx.fill();
    },
  });
})();