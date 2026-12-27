'use strict';

// ================================================================
// SKILL: TÍN ĐỒ / TÔNG ĐỒ (Thần trên sân ×2 Chỉ số · Thần không đánh · Chỉ còn Thần & Tín Đồ -> Thần thắng)
// ================================================================
(() => {
  const BOOST = ['damage', 'speed', 'attackSpeed', 'defense', 'critRate', 'critDamage', 'kbResist', 'tenacity'];

  Registry.registerSkill({
    id: 'apostle',
    name: 'Tín Đồ (Thần ×2 · Không Chung Thần)',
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
      if (!a || !b) return false;
      const aAp = a.skills && a.skills.has('apostle');
      const bAp = b.skills && b.skills.has('apostle');
      if ((isGodLike(a) && bAp) || (isGodLike(b) && aAp)) return true;
      return false;
    },
    onCalcStat(fighter, key, val) {
      if (!isGodLike(fighter) || !BOOST.includes(key)) return val;
      const hasApostle = fighters.some(f => !f.dead && f.skills && f.skills.has('apostle'));
      return hasApostle ? val * 2 : val;
    },
    onIncomingDamage(atk, def, ctx) {
      if (ctx.phase === 'pre' && def && def.skills && def.skills.has('apostle') && isGodLike(atk)) {
        ctx.cancel = true;
        return true;
      }
      return false;
    },
    onUpdatePassive(fighter) {
      if (!fighter.skills.has('apostle') || fighter.dead || koTimer > 0) return;
      const alive = fighters.filter(f => !f.dead);
      if (alive.length >= 2 && alive.some(f => isGodLike(f)) && alive.every(f => isGodLike(f) || f.skills.has('apostle'))) {
        if (dragons.every(d => d.dead || (d.owner && (isGodLike(d.owner) || d.owner.skills.has('apostle'))))) {
          checkWinner();
        }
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