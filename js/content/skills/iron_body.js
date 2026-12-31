'use strict';

// ================================================================
// SKILL: NGƯỜI SẮT (×4 Phòng thủ · Miễn khống chế nhẹ · Giảm tốc / 1.5)
// ================================================================
(() => {
  Registry.registerSkill({
    id: 'ironBody',
    name: 'Người Sắt',
    cat: 'advanced',
    mp: 0,
    cd: 999,
    passive: true,
    getPowerScore(cfg) {
      return cfg.skills.includes('ironBody') ? 45 : 0;
    },
    isMinorStunImmune(fighter) {
      return !!(fighter && fighter.skills && fighter.skills.has('ironBody'));
    },
    onCalcStat(fighter, key, val) {
      if (key === 'defense') return val * 4;
      if (key === 'speed') return Math.max(0.25, val / 1.5);
      return val;
    },
    onUpdatePassive(fighter) {
      if (!fighter.skills.has('ironBody') || fighter.dead) return;
      fighter.cryTimer = 0;
      fighter.sleepTimer = 0;
      fighter.confuseTimer = 0;
      fighter.tiltTimer = 0;
      fighter.spitBlindTimer = 0;
      fighter.shockTimer = 0;
    },
    onIncomingDamage(atk, def, ctx) {
      if (ctx.phase === 'pre' && def && def.skills && def.skills.has('ironBody') && !ctx.isDot && ctx.isPhysical) {
        spawnSparks(ctx.ix, ctx.iy, 0, -1, '#e2e8f0', 5, 6);
      }
      return false;
    },
    onDrawFighter(ctx, f) {
      if (!f.dead && f.isInvisible && f.isInvisible()) ctx.globalAlpha *= 0.14;
      if (!f.skills.has('ironBody') || f.voidDead || f.pixelTimer > 0) return;
      const s = f.scale, eaten = f.eatenParts || {};
      const seg = (a, b, w) => {
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = Math.max(2, w * s);
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = Math.max(1, (w * 0.42) * s);
        ctx.stroke();
      };
      ctx.save();
      ctx.lineCap = 'round';
      if (!eaten.lLeg) { seg(f.hip, f.lKnee, 10); seg(f.lKnee, f.lFoot, 9); }
      if (!eaten.lArm) { seg(f.chest, f.lElbow, 9); seg(f.lElbow, f.lHand, 8.5); }
      if (!eaten.torso) seg(f.hip, f.chest, 14);
      if (!eaten.head) {
        seg(f.chest, f.head, 9);
        ctx.fillStyle = '#94a3b8';
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 1.8 * s;
        ctx.beginPath(); ctx.arc(f.head.x, f.head.y, f.head.r, 0, 6.283); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath(); ctx.arc(f.head.x - f.head.r * 0.3, f.head.y - f.head.r * 0.3, f.head.r * 0.25, 0, 6.283); ctx.fill();
      }
      if (!eaten.rLeg) { seg(f.hip, f.rKnee, 10); seg(f.rKnee, f.rFoot, 9); }
      if (!eaten.rArm) { seg(f.chest, f.rElbow, 9); seg(f.rElbow, f.rHand, 8.5); }
      ctx.restore();
      f.drawArmor(ctx);
      if (!f.bloodGodActive && f.weaponId !== 'none' && f.canUse('rArm') && !eaten.rArm) f.drawWeapon(ctx);
    },
    getHUDTags(fighter) {
      return fighter.skills.has('ironBody') ? ' ⚙️' : '';
    },
  });
})();