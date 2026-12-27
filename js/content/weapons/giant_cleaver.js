'use strict';

// ================================================================
// WEAPON: PHÓNG LỢN (Siêu dài · Dame vừa · Gây chảy máu)
// ================================================================
(() => {
  Registry.registerWeapon({
    id: 'giantCleaver',
    name: 'Phóng Lợn (Chảy máu)',
    type: 'melee',
    range: 112,
    dmg: 0.92,
    kb: 0.95,
    cd: 0.36,
    color: '#cbd5e1',
    getPowerScore(cfg) {
      return cfg.weapon === 'giantCleaver' ? 26 : 0;
    },
    onHit(attacker, target, dmg, info) {
      if (!attacker || attacker.weaponId !== 'giantCleaver' || !target || target.dead || info.isDot || !info.isMeleeBody) return;
      if (!isGodLike(target)) {
        target.bleedTimer = Math.max(target.bleedTimer, 4.0);
        target.bleedOwner = attacker;
        spawnPopup(target.head.x, target.head.y - 24, 'CHẢY MÁU!', '#ef4444', 12);
      }
    },
    onDrawWeapon(ctx, fighter, w, s) {
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 4.2 * s;
      ctx.beginPath();
      ctx.moveTo(-22 * s, 0);
      ctx.lineTo(74 * s, 0);
      ctx.stroke();

      ctx.fillStyle = fighter.weaponUpgraded ? '#fef08a' : '#e2e8f0';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1.6 * s;
      ctx.beginPath();
      ctx.moveTo(74 * s, -3 * s);
      ctx.lineTo(112 * s, -2 * s);
      ctx.lineTo(100 * s, 10 * s);
      ctx.lineTo(74 * s, 7 * s);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#dc2626';
      ctx.fillRect(96 * s, -1.5 * s, 10 * s, 3 * s);
    },
  });
})();