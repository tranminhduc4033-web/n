'use strict';

// ================================================================
// WEAPON: MÁY HÚT BỤI (Hút địch lại gần 1 đoạn ngắn, 0 sát thương)
// ================================================================
(() => {
  Registry.registerWeapon({
    id: 'vacuum',
    name: 'Máy Hút Bụi (0 Dame)',
    type: 'ranged',
    range: 270,
    dmg: 0,
    kb: 0,
    cd: 0.12,
    color: '#64748b',
    onFireRanged(fighter, opp) {
      if (!opp || opp.dead || opp.isDragonProxy || isGodLike(opp)) {
        fighter.weaponCd = 0.15;
        return true;
      }
      const d = dist(fighter.hip.x, fighter.hip.y, opp.hip.x, opp.hip.y);
      if (d < 275 && d > 52 * fighter.scale) {
        const dx = fighter.rHand.x - opp.chest.x;
        const dy = fighter.rHand.y - opp.chest.y;
        const l = Math.hypot(dx, dy) || 1;
        for (const n of opp.nodes) addV(n, (dx / l) * 1.15, (dy / l) * 0.45);
        if (Math.random() < 0.45) {
          spawnParts(opp.chest.x + rand(-18, 18), opp.chest.y + rand(-18, 18), '#cbd5e1', 1, 3, 10, 2.2);
        }
      }
      fighter.weaponCd = 0.12;
      return true;
    },
    onDrawWeapon(ctx, fighter, w, s) {
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.6 * s;
      ctx.beginPath();
      ctx.roundRect(-8 * s, -6 * s, 18 * s, 12 * s, 4 * s);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 3.2 * s;
      ctx.beginPath();
      ctx.moveTo(10 * s, 0);
      ctx.lineTo(28 * s, 0);
      ctx.stroke();

      ctx.fillStyle = '#0ea5e9';
      ctx.beginPath();
      ctx.moveTo(28 * s, -3 * s);
      ctx.lineTo(36 * s, -9 * s);
      ctx.lineTo(36 * s, 9 * s);
      ctx.lineTo(28 * s, 3 * s);
      ctx.closePath();
      ctx.fill();
    },
  });
})();