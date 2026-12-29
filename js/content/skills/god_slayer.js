'use strict';

// ================================================================
// SKILL: SÁT THẦN (Miễn 33/66/100% theo số Thần, ×4 chuẩn lên Thần, hồi 50/s)
// ================================================================
(() => {
  function enemyGods(self) {
    return fighters.filter(o => o !== self && !o.dead && isGodLike(o) && !Registry.isFriendly(self, o));
  }

  Registry.registerSkill({
    id: 'godSlayer',
    onInitFighter(fighter) {
      if (!fighter.skills.has('godSlayer')) return;
      fighter.skills.delete('apostle');
      for (const g of GOD_SKILLS) fighter.skills.delete(g);
    },
    name: 'Sát Thần',
    cat: 'evolution',
    mp: 0,
    cd: 999,
    passive: true,
    getPowerScore(cfg) {
      return cfg.skills.includes('godSlayer') ? 85 : 0;
    },
    onUpdatePassive(fighter, all, dt) {
      if (!fighter.skills.has('godSlayer') || fighter.dead) return;
      const gods = enemyGods(fighter);
      if (!gods.length) return;
      const maxGodHp = Math.max(...gods.map(g => g.hp));
      if (maxGodHp > fighter.hp) {
        fighter.healHp(50 * dt, false);
      }
    },
    onIncomingDamage(atk, def, ctx) {
      // Sát Thần tấn công Thần -> x4 dame + 100% Crit + Sát thương chuẩn xuyên bất tử
      if (ctx.phase === 'pre' && atk && atk.skills && atk.skills.has('godSlayer') && isGodLike(def) && !ctx.isDot) {
        ctx.rawDmg *= 4;
        ctx.forceCrit = true;
        ctx.pierceAll = true;
        ctx.ignoreArmor = true;
        ctx.popup = ctx.popup || 'TRẢM THẦN ×4!';
      }
      // Sát Thần phòng thủ -> 1 Thần: 33%, 2 Thần: 66%, 3+ Thần: 100% miễn sát thương
      if (ctx.phase === 'scale' && def && def.skills && def.skills.has('godSlayer')) {
        const cnt = enemyGods(def).length;
        if (cnt > 0) {
          const red = cnt >= 3 ? 1.0 : (cnt === 2 ? 0.66 : 0.33);
          ctx.dmg = ctx.dmg * (1 - red);
          if (red >= 1.0) {
            if (!ctx.isDot) spawnPopup(def.head.x, def.head.y - 24, 'MIỄN 100% (3 THẦN)!', '#fde047', 12);
            ctx.cancel = true;
            return true;
          }
        }
      }
      return false;
    },
    getHUDTags(fighter) {
      if (!fighter.skills.has('godSlayer')) return '';
      const cnt = enemyGods(fighter).length;
      return cnt > 0 ? ` ⚔️(${cnt})` : ' ⚔️';
    },
  });
})();