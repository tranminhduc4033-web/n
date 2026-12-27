'use strict';

// ================================================================
// WEAPON: DAO CHẶT THỊT (Chuyên dùng của Đồ Tể, +50% Crit)
// ================================================================
(() => {
  Registry.registerWeapon({
    id: 'butcherCleaver',
    name: 'Dao Chặt Thịt (+50% Crit)',
    type: 'melee',
    range: 56,
    dmg: 1.60,
    kb: 1.30,
    cd: 0.34,
    critBonus: 50,
    color: '#cbd5e1',
    getPowerScore(cfg) {
      return cfg.weapon === 'butcherCleaver' ? 34 : 0;
    },
    onDrawWeapon(ctx, fighter, w, s) {
      ctx.fillStyle = '#451a03';
      ctx.fillRect(-10 * s, -3.5 * s, 16 * s, 7 * s);

      ctx.fillStyle = fighter.weaponUpgraded ? '#fef08a' : '#e2e8f0';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.8 * s;
      ctx.beginPath();
      ctx.roundRect(6 * s, -16 * s, 44 * s, 22 * s, [2 * s, 6 * s, 4 * s, 2 * s]);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#991b1b';
      ctx.beginPath();
      ctx.moveTo(22 * s, 5 * s);
      ctx.lineTo(48 * s, 5 * s);
      ctx.lineTo(46 * s, -4 * s);
      ctx.lineTo(30 * s, 0);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(43 * s, -10 * s, 3 * s, 0, 6.283);
      ctx.fill();
    },
  });
})();