'use strict';

(() => {
  function hasSkates(f) {
    if (!f || !f.armor || f.pixelTimer > 0) return false;
    return ['lLeg', 'rLeg'].some(pk => f.armor[pk].id === 'rollerSkates' && f.armor[pk].dur > 0 && f.armor[pk].assembled);
  }

  Registry.registerArmor({
    id: 'rollerSkates',
    name: 'Giày Patin (2 Chân · Tông)',
    parts: ['lLeg', 'rLeg'],
    dur: 10,
    dmgRed: 0.15,
    spdPen: -0.65,
    atkSpdPen: 0,
    color: '#ec4899',
    acc: '#fde047',
    getPowerScore(cfg) {
      let c = 0;
      for (const pk of ['lLeg', 'rLeg']) if (cfg.armors && cfg.armors[pk] === 'rollerSkates') c++;
      return c * 5;
    },
    onUpdatePassive(fighter, all, dt) {
      if (fighter.dead || !hasSkates(fighter)) return;
      const d = fighter.pluginData;
      d._skateCd = Math.max(0, (d._skateCd || 0) - dt);
      const vx = fighter.hip.x - fighter.hip.ox;
      if (fighter.isGrounded() && Math.abs(vx) > 1.2 && fighter.stun <= 0) {
        addV(fighter.hip, vx * 0.14, 0);
      }
      if (Math.abs(vx) > 4.2 && d._skateCd <= 0 && fighter.stun <= 0) {
        for (const o of all) {
          if (o === fighter || o.dead || Registry.isFriendly(fighter, o)) continue;
          if (dist(fighter.hip.x, fighter.hip.y, o.hip.x, o.hip.y) < 42 * Math.max(fighter.scale, o.scale)) {
            d._skateCd = 0.75;
            const dmg = Math.max(8, Math.abs(vx) * 2.4);
            dealDamage(fighter, o, dmg, o.chest.x, o.chest.y, Math.sign(vx) * 16, -7, true, 'hit', '🛼 TÔNG PATIN!', 'torso', true);
            break;
          }
        }
      }
    },
    onDrawFighter(ctx, f) {
      if (f.voidDead || !hasSkates(f)) return;
      const s = f.scale, eaten = f.eatenParts || {};
      ctx.save();
      for (const [pk, ft] of [['lLeg', f.lFoot], ['rLeg', f.rFoot]]) {
        if (eaten[pk] || f.armor[pk].id !== 'rollerSkates' || f.armor[pk].dur <= 0) continue;
        ctx.fillStyle = '#ec4899';
        ctx.fillRect(ft.x - 9 * s, ft.y - 2 * s, 18 * s, 6 * s);
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(ft.x - 5 * s, ft.y + 6 * s, 3.2 * s, 0, 6.283);
        ctx.arc(ft.x + 5 * s, ft.y + 6 * s, 3.2 * s, 0, 6.283);
        ctx.fill();
      }
      ctx.restore();
    },
  });
})();