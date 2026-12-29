'use strict';

// ================================================================
// SKILL: TÍN ĐỒ / TÔNG ĐỒ (Thần trên sân ×2 Chỉ số · Thần không đánh · Chỉ còn Thần & Tín Đồ -> Thần thắng)
// ================================================================
(() => {
  const BOOST = ['damage', 'speed', 'attackSpeed', 'defense', 'critRate', 'critDamage', 'kbResist', 'tenacity'];

  Registry.registerSkill({
    id: 'apostle',
    name: 'Tín Đồ',
    cat: 'evolution',
    mp: 0,
    cd: 999,
    passive: true,
    deathExcl: true,
    globalStat: true,
    getPowerScore(cfg) {
      return cfg.skills.includes('apostle') ? 35 : 0;
    },
    isFriendly(a, b) {
      if (typeof TabsMode !== 'undefined' && TabsMode.active) return false;
      if (!a || !b) return false;
      if (typeof TowerMode !== 'undefined' && TowerMode.active && TowerMode.inTowerFight) {
        const aTow = !!(a.pluginData && a.pluginData._towerEnemy);
        const bTow = !!(b.pluginData && b.pluginData._towerEnemy);
        if ((a.id === 1 && bTow) || (b.id === 1 && aTow)) return false;
      }
      const GOD_IDS = ['godForm', 'trueGod', 'evilGod', 'bloodGod', 'portalGod', 'destroyGod'];
      const isPureApostle = f => !!(f.skills && f.skills.has('apostle') && !isGodLike(f) && !f.demonKingActive && !GOD_IDS.some(id => f.skills.has(id)));
      if ((isGodLike(a) && isPureApostle(b)) || (isGodLike(b) && isPureApostle(a))) return true;
      return false;
    },
    onCalcStat(fighter, key, val) {
      if (!isGodLike(fighter) || !BOOST.includes(key)) return val;
      return fighters.some(f => !f.dead && f.skills && f.skills.has('apostle') && Registry.isFriendly(fighter, f)) ? val * 2 : val;
    },
    onIncomingDamage(atk, def, ctx) {
      if (ctx.phase === 'pre' && def && def.skills && def.skills.has('apostle') && isGodLike(atk) && Registry.isFriendly(atk, def)) {
        ctx.cancel = true;
        return true;
      }
      return false;
    },
    onUpdatePassive(fighter) {
      const godIds = ['godForm', 'trueGod', 'evilGod', 'bloodGod', 'portalGod', 'destroyGod'];
      const isPureApostle = f => !!(f.skills && f.skills.has('apostle') && !isGodLike(f) && !f.demonKingActive && !godIds.some(id => f.skills.has(id)));
      if (!isPureApostle(fighter) || fighter.dead || koTimer > 0 || winnerText !== '') return;
      const alive = fighters.filter(f => !f.dead);
      if (alive.length >= 2 && alive.some(f => isGodLike(f)) &&
          alive.every(f => isGodLike(f) || isPureApostle(f))) {
        let anyHostile = false;
        for (let i = 0; i < alive.length && !anyHostile; i++) {
          for (let j = i + 1; j < alive.length; j++) {
            if (!Registry.isFriendly(alive[i], alive[j])) { anyHostile = true; break; }
          }
        }
        const ownerOk = owner => owner && (isGodLike(owner) || isPureApostle(owner));
        if (!anyHostile && Registry.getActivePets().every(p => p.dead || ownerOk(p.owner)) &&
            dragons.every(d => d.dead || ownerOk(d.owner))) checkWinner();
      }
    },
    onDrawWorld(ctx) {
      const apostles = fighters.filter(f => !f.dead && f.skills && f.skills.has('apostle'));
      const gods = fighters.filter(f => !f.dead && isGodLike(f));
      if (!apostles.length || !gods.length) return;
      ctx.save();
      ctx.strokeStyle = 'rgba(254,240,138,.42)';
      ctx.lineWidth = 2.4;
      ctx.setLineDash([8, 6]);
      for (const ap of apostles) {
        for (const g of gods) {
          ctx.beginPath();
          ctx.moveTo(ap.chest.x, ap.chest.y);
          ctx.lineTo(g.chest.x, g.chest.y);
          ctx.stroke();
        }
      }
      ctx.setLineDash([]);
      ctx.restore();
    },
    onDrawFighter(ctx, f) {
      if (!f.skills.has('apostle') || f.dead || f.voidDead) return;
      ctx.save();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(f.head.x, f.head.y - f.head.r - 8 * f.scale, 11 * f.scale, 3.2 * f.scale, 0, 0, 6.283);
      ctx.stroke();
      ctx.restore();
    },
    getHUDTags(f) {
      return f.skills.has('apostle') ? ' 🙏' : '';
    },
  });
})();
