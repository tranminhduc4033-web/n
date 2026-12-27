'use strict';

// ================================================================
// SKILL: ANH HÙNG (Mất 20% = ×2, 40% = ×3; miễn choáng nhẹ; Vinh Quang)
// ================================================================
(() => {
  const GOD_OR_DEMON_SKILLS = ['godForm', 'trueGod', 'evilGod', 'bloodGod', 'portalGod', 'destroyGod', 'demonForm', 'demonKing'];

  Registry.registerSkill({
    id: 'hero',
    name: 'Anh Hùng (Vinh Quang)',
    cat: 'evolution',
    mp: 0,
    cd: 999,
    passive: true,
    getPowerScore(cfg) {
      return cfg.skills.includes('hero') ? 60 : 0;
    },
    isMinorStunImmune(fighter) {
      return !!(fighter && fighter.skills && fighter.skills.has('hero'));
    },
    onCalcStat(fighter, key, val) {
      if (!['damage', 'speed', 'attackSpeed', 'defense', 'critRate', 'critDamage', 'kbResist', 'tenacity'].includes(key)) return val;
      const ratio = fighter.hp / Math.max(1, fighter.totalMaxHp());
      const lost = 1 - ratio;
      let m = 1;
      if (lost >= 0.40) m = 3;
      else if (lost >= 0.20) m = 2;
      if (fighter.pluginData._heroGlory) m *= 3;
      return val * m;
    },
    onUpdatePassive(fighter) {
      if (!fighter.skills.has('hero') || fighter.dead) return;
      // Miễn các hiệu ứng bất lợi nhẹ
      fighter.cryTimer = 0;
      fighter.sleepTimer = 0;
      fighter.confuseTimer = 0;
      fighter.tiltTimer = 0;
      fighter.spitBlindTimer = 0;
      fighter.shockTimer = 0;
    },
    onKill(killer, victim, isFinalDeath) {
      if (!isFinalDeath || !killer || killer.dead || !killer.skills.has('hero') || killer.pluginData._heroGlory) return;
      const isBoss = isGodLike(victim)
        || victim.demonActive
        || victim.demonKingActive
        || GOD_OR_DEMON_SKILLS.some(id => victim.skills && victim.skills.has(id));
      if (isBoss) {
        killer.pluginData._heroGlory = true;
        killer.invulnTimer = Math.max(killer.invulnTimer, 10.0);
        spawnRing(killer.hip.x, killer.hip.y, '#fef08a', 260, 14);
        spawnPopup(killer.head.x, killer.head.y - 38, '✨ VINH QUANG (BẤT TỬ 10s · ×3)!', '#fef08a', 20);
        playSFX('anime');
      }
    },
    onDrawFighter(ctx, f) {
      if (!f.skills.has('hero') || f.dead) return;
      if (f.pluginData._heroGlory) {
        ctx.save();
        ctx.strokeStyle = 'rgba(254,240,138,.78)';
        setGlow(ctx, '#fde047', 16);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(f.chest.x, f.chest.y + 8 * f.scale, 50 * f.scale, 0, 6.283);
        ctx.stroke();
        ctx.restore();
      }
    },
    getHUDTags(fighter) {
      if (!fighter.skills.has('hero')) return '';
      return fighter.pluginData._heroGlory ? ' 🦸‍♂️★' : ' 🦸‍♂️';
    },
  });
})();