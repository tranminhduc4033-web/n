'use strict';

(() => {
  function hasSkates(f) {
    if (!f || !f.armor || f.pixelTimer > 0) return false;
    return ['lLeg', 'rLeg'].some(pk => f.armor[pk].id === 'rollerSkates' && f.armor[pk].dur > 0 && f.armor[pk].assembled);
  }

  Registry.registerArmor({
    id: 'rollerSkates',
    name: 'Giày Patin',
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
      if (Math.abs(f.hip.x - f.hip.ox) <= 3.2) return;
      const s = f.scale;
      ctx.save();
      ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2 * s; ctx.lineCap = 'round';
      for (const [pk, ft] of [['lLeg', f.lFoot], ['rLeg', f.rFoot]]) {
        if (f.eatenParts && f.eatenParts[pk] || f.armor[pk].id !== 'rollerSkates' || f.armor[pk].dur <= 0) continue;
        const dir = Math.sign(f.hip.x - f.hip.ox);
        for (let k = 0; k < 3; k++) {
          const sx = ft.x - dir * (4 + k * 3) * s;
          const sy = ft.y + 3 * s + k * 2 * s;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx - dir * (5 + Math.random() * 5) * s, sy + (Math.random() - 0.5) * 8 * s);
          ctx.stroke();
        }
      }
      ctx.restore();
    },
  });
})();