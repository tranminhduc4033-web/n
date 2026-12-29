'use strict';

(() => {
  Registry.registerSkill({
    id: 'blacksmith',
    name: 'Thợ Rèn',
    cat: 'advanced',
    mp: 0,
    cd: 999,
    passive: true,
    getPowerScore(cfg) { return cfg.skills.includes('blacksmith') ? 34 : 0; },
    onInitFighter(f) {
      f.pluginData._bsStacks = 0;
      f.pluginData._bsForgeTimer = 2.5;
    },
    onCalcStat(fighter, key, val) {
      const st = fighter.pluginData && fighter.pluginData._bsStacks;
      if (st > 0 && key === 'damage') return val * (1 + st * 0.20);
      return val;
    },
    onUpdatePassive(fighter, all, dt) {
      if (!fighter.skills.has('blacksmith') || fighter.dead || !fighter.canUse('rArm')) return;
      const d = fighter.pluginData;
      if (fighter.weaponId === 'none') {
        if (!Registry.canPickupWeapon(fighter)) return;
        d._bsForgeTimer -= dt;
        if (d._bsForgeTimer <= 0) {
          d._bsForgeTimer = 2.5;
          fighter.weaponId = 'shortSword';
          spawnSparks(fighter.rHand.x, fighter.rHand.y, 0, -1, '#fb923c', 12, 8);
          spawnPopup(fighter.head.x, fighter.head.y - 26, '🔨 RÈN KIẾM NGẮN!', '#fb923c', 14);
          playSFX('clash');
        }
        return;
      }
      if ((d._bsStacks || 0) >= 5) return;
      for (let i = droppedWeapons.length - 1; i >= 0; i--) {
        const dw = droppedWeapons[i];
        if (dw.pickupCd <= 0 && dist(fighter.hip.x, fighter.hip.y, dw.x, dw.y) < 58 * fighter.scale) {
          droppedWeapons.splice(i, 1);
          d._bsStacks = (d._bsStacks || 0) + 1;
          spawnSparks(fighter.rHand.x, fighter.rHand.y, 0, -1, '#fde047', 14, 10);
          spawnPopup(fighter.head.x, fighter.head.y - 28, `🔨 RÈN CƯỜNG HÓA (${d._bsStacks}/5)!`, '#fb923c', 15);
          playSFX('clash');
          break;
        }
      }
    },
    onHit(atk, tgt, dmg, info) {
      if (atk && atk.skills && atk.skills.has('blacksmith') && (atk.pluginData._bsStacks || 0) > 0 && info.isMeleeBody && !info.isDot) {
        spawnSparks(info.ix, info.iy, atk.facing, -0.4, '#f97316', 6, 8);
      }
    },
    getHUDTags(f) {
      const st = f.pluginData && f.pluginData._bsStacks;
      return f.skills.has('blacksmith') && st > 0 ? ` 🔨(${st})` : '';
    },
  });
})();
